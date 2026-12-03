import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';

const ip = '198.51.100.60';

/**
 * H-10 / H-1 — unknown API routes return the JSON envelope, and security
 * headers are present without leaking the Express fingerprint.
 */
describe('API contract and security headers', () => {
  it('returns a JSON 404 for an unknown API route', async () => {
    const response = await request(app)
      .get('/api/definitely-not-a-route')
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({ success: false, message: 'Not found' });
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('answers the root favicon probe with an empty 204', async () => {
    const response = await request(app)
      .get('/favicon.ico')
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('sets baseline security headers and hides X-Powered-By', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['x-powered-by']).toBeUndefined();

    // CSP is intentionally left to the Vercel edge; HSTS is production-only.
    expect(response.headers['content-security-policy']).toBeUndefined();
    expect(response.headers['strict-transport-security']).toBeUndefined();
  });
});
