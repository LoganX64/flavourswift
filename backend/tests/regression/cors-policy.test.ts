import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';
import {
  buildCorsPolicy,
  normalizeOrigin,
} from '../../src/utils/cors.js';

const ORIGINAL_ENV = {
  NODE_ENV: process.env.NODE_ENV,
  FRONTEND_URL: process.env.FRONTEND_URL,
  CORS_ORIGIN_PATTERNS: process.env.CORS_ORIGIN_PATTERNS,
};

const restoreEnv = () => {
  for (const [key, value] of Object.entries(ORIGINAL_ENV)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
};

afterEach(restoreEnv);

/**
 * L-2 — CORS is an exact, normalised, fail-closed allowlist. The shared app is
 * built with FRONTEND_URL from `tests/setup/env.ts` (`http://localhost:5173`).
 */
describe('CORS policy', () => {
  it('allows the configured origin on a credentialed preflight', async () => {
    const response = await request(app)
      .options('/api/health')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBeLessThan(300);
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-max-age']).toBe('600');
    expect(response.headers['access-control-allow-methods']).toContain('DELETE');
  });

  it('does not reflect an origin outside the allowlist', async () => {
    const response = await request(app)
      .options('/api/health')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('normalises origins and rejects values that could widen the allowlist', () => {
    expect(normalizeOrigin('  https://app.example.com/  ')).toBe(
      'https://app.example.com'
    );
    expect(normalizeOrigin('https://app.example.com:8443/')).toBe(
      'https://app.example.com:8443'
    );

    expect(normalizeOrigin('https://app.example.com/path')).toBeNull();
    expect(normalizeOrigin('https://user:pass@app.example.com')).toBeNull();
    expect(normalizeOrigin('https://app.example.com/?q=1')).toBeNull();
    expect(normalizeOrigin('ftp://app.example.com')).toBeNull();
    expect(normalizeOrigin('not a url')).toBeNull();
  });

  it('drops invalid entries, removes duplicates, and keeps a development fallback', () => {
    process.env.NODE_ENV = 'development';
    process.env.FRONTEND_URL = [
      'https://app.example.com/',
      'not-a-url',
      'https://app.example.com',
    ].join(',');

    const policy = buildCorsPolicy();
    expect(policy.origins).toEqual(['https://app.example.com']);

    process.env.FRONTEND_URL = '';
    expect(buildCorsPolicy().origins).toEqual(['http://localhost:5173']);
  });

  it('fails closed in production and honours anchored preview patterns', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = '';

    expect(buildCorsPolicy().origins).toEqual([]);

    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.CORS_ORIGIN_PATTERNS =
      'https://preview-[a-z0-9-]+\\.vercel\\.app';

    const policy = buildCorsPolicy();
    expect(policy.origins).toEqual(['https://app.example.com']);
    expect(policy.patterns).toHaveLength(1);
    expect(policy.patterns[0].test('https://preview-feature-x.vercel.app')).toBe(
      true
    );
    expect(policy.patterns[0].test('https://preview-feature-x.vercel.app.evil.com')).toBe(
      false
    );
  });
});
