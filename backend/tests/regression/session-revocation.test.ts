import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, cookieHeader, login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

const ip = '198.51.100.50';

const me = (cookie: string) =>
  request(app).get('/api/users/me').set('Cookie', cookie).set('X-Forwarded-For', ip);

/**
 * M-4 / M-10 / M-2 — a password change and a logout revoke existing sessions,
 * and a bearer token is not accepted as an alternative to the cookie.
 */
describe('session revocation', () => {
  it('revokes the old cookie on password change and reissues one for this device', async () => {
    const user = await createTestUser();
    const signIn = await login(user.email, TEST_PASSWORD, ip);
    expect(signIn.status).toBe(200);
    const oldCookie = cookieHeader(signIn);

    expect((await me(oldCookie)).status).toBe(200);

    const change = await request(app)
      .put('/api/auth/update-password')
      .set('Cookie', oldCookie)
      .set('X-Forwarded-For', ip)
      .send({ currentPassword: TEST_PASSWORD, newPassword: 'Changed1!' });

    expect(change.status).toBe(200);
    const newCookie = cookieHeader(change);
    expect(newCookie).not.toBe(oldCookie);

    // The pre-change session is rejected; the reissued one still works.
    expect((await me(oldCookie)).status).toBe(401);
    expect((await me(newCookie)).status).toBe(200);
  });

  it('revokes the session on logout and ignores a bearer-only token', async () => {
    const user = await createTestUser();
    const signIn = await login(user.email, TEST_PASSWORD, ip);
    const cookie = cookieHeader(signIn);
    const rawToken = cookie.replace(/^token=/, '');

    // M-2: the same JWT in an Authorization header is not accepted.
    const bearerOnly = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${rawToken}`)
      .set('X-Forwarded-For', ip);
    expect(bearerOnly.status).toBe(401);

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', ip);
    expect(logout.status).toBe(200);

    expect((await me(cookie)).status).toBe(401);

    // A revoked token is also treated as a guest by the session probe.
    const probe = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', ip);
    expect(probe.status).toBe(200);
    expect(probe.body.data).toBeNull();
  });
});
