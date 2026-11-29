import request from 'supertest';
import { createApp } from '../../src/app.js';
import { TEST_PASSWORD } from './factories.js';

/** One app instance per test file; the rate-limit stores are process-wide. */
export const app = createApp();

/**
 * Extract the `token=...` pair from a login response so it can be replayed as a
 * `Cookie` header. Every request in the suite uses a distinct
 * `X-Forwarded-For` so rate limits do not leak between tests.
 */
export const cookieHeader = (response: { headers: Record<string, unknown> }): string => {
  const setCookie = response.headers['set-cookie'];
  const first = Array.isArray(setCookie) ? setCookie[0] : setCookie;

  if (typeof first !== 'string') {
    throw new Error('Response did not set an auth cookie');
  }

  return first.split(';')[0];
};

export const login = (
  email: string,
  password: string = TEST_PASSWORD,
  ip = '198.51.100.1'
) =>
  request(app)
    .post('/api/auth/login')
    .send({ email, password })
    .set('X-Forwarded-For', ip);
