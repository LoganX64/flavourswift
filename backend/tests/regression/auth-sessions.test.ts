import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Order } from '../../src/models/Order.js';
import { User } from '../../src/models/User.js';
import { PASSWORD_RESET_REQUEST_MESSAGE } from '../../src/controllers/auth.controller.js';
import { requestPasswordReset } from '../../src/services/auth.service.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestOrder,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

/** Password that satisfies the registration policy. */
const VALID_PASSWORD = 'Password1!';

let sequence = 0;
const nextEmail = () => {
  sequence += 1;
  return `auth-${Date.now()}-${sequence}@example.com`;
};

const register = (ip: string, overrides: Record<string, unknown> = {}) =>
  request(app)
    .post('/api/auth/register')
    .set('X-Forwarded-For', ip)
    .send({
      name: 'New Account',
      email: nextEmail(),
      password: VALID_PASSWORD,
      ...overrides,
    });

const getAs = (path: string, ip: string, cookie?: string) => {
  const req = request(app).get(path).set('X-Forwarded-For', ip);
  return cookie ? req.set('Cookie', cookie) : req;
};

const postAs = (path: string, ip: string, cookie?: string) => {
  const req = request(app).post(path).set('X-Forwarded-For', ip);
  return cookie ? req.set('Cookie', cookie) : req;
};

/**
 * Auth and session matrix:
 * - registration rules (roles, duplicate email, password policy)
 * - login success/failure, deactivated accounts, non-enumerating errors
 * - the `/auth/me` session probe for guests and signed-in users
 * - role guards and owner scoping
 * - password reset over HTTP, including non-enumerating forgot-password (M-8)
 */
describe('registration', () => {
  it('creates a customer without exposing credentials', async () => {
    const response = await register('198.51.100.70');

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      name: 'New Account',
      role: 'customer',
      isActive: true,
    });
    expect(response.body.data.email).toBe(response.body.data.email.toLowerCase());
    expect(response.body.data).not.toHaveProperty('password');
    expect(response.body.data).not.toHaveProperty('tokenVersion');
    expect(response.body.data).not.toHaveProperty('resetPasswordToken');
    // Registration does not sign the user in.
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('creates a restaurant owner', async () => {
    const response = await register('198.51.100.71', { role: 'restaurantOwner' });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe('restaurantOwner');
  });

  it('rejects a duplicate email with 409', async () => {
    const email = nextEmail();

    const first = await register('198.51.100.72', { email });
    expect(first.status).toBe(201);

    const duplicate = await register('198.51.100.73', { email });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      success: false,
      message: 'User with this email already exists',
    });
  });

  it('rejects a weak password with a field-level 400', async () => {
    const response = await register('198.51.100.74', { password: 'weak' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })])
    );
  });

  it('rejects self-registration as an admin', async () => {
    const response = await register('198.51.100.75', { role: 'admin' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'role' })])
    );
  });
});

describe('login', () => {
  it('signs in and issues an HTTP-only cookie without credentials in the body', async () => {
    const user = await createTestUser();

    const response = await login(user.email, TEST_PASSWORD, '198.51.100.76');

    expect(response.status).toBe(200);
    expect(response.body.data.user).toMatchObject({
      email: user.email,
      role: 'customer',
    });
    expect(response.body.data.user).not.toHaveProperty('password');
    expect(response.body.data.user).not.toHaveProperty('tokenVersion');

    const setCookie = response.headers['set-cookie'] as unknown as string[];
    expect(setCookie[0]).toContain('HttpOnly');
    expect(setCookie[0]).toContain('SameSite=Strict');
    expect(cookieHeader(response)).toMatch(/^token=/);
  });

  it('returns the same generic error for an unknown email and a wrong password', async () => {
    const user = await createTestUser();

    const unknownEmail = await login(
      'nobody-here@example.com',
      'WrongPass1!',
      '198.51.100.77'
    );
    const wrongPassword = await login(
      user.email,
      'WrongPass1!',
      '198.51.100.78'
    );

    for (const response of [unknownEmail, wrongPassword]) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid email or password',
      });
    }
  });

  it('rejects a deactivated account with 403', async () => {
    const user = await createTestUser({ isActive: false });

    const response = await login(user.email, TEST_PASSWORD, '198.51.100.79');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      success: false,
      message: 'Account is deactivated. Please contact support.',
    });
  });

  it('requires the current password to change it', async () => {
    const user = await createTestUser();
    const signIn = await login(user.email, TEST_PASSWORD, '198.51.100.80');
    const cookie = cookieHeader(signIn);

    const response = await request(app)
      .put('/api/auth/update-password')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', '198.51.100.80')
      .send({ currentPassword: 'WrongPass1!', newPassword: 'Changed1!' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Current password is incorrect',
    });
  });
});

describe('/auth/me session probe', () => {
  it('returns null for a guest', async () => {
    const response = await getAs('/api/auth/me', '198.51.100.81');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, data: null });
  });

  it('returns the signed-in user without credentials', async () => {
    const user = await createTestUser();
    const signIn = await login(user.email, TEST_PASSWORD, '198.51.100.82');

    const response = await getAs('/api/auth/me', '198.51.100.82', cookieHeader(signIn));

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      _id: String(user._id),
      email: user.email,
      role: 'customer',
    });
    expect(response.body.data).not.toHaveProperty('password');
    expect(response.body.data).not.toHaveProperty('tokenVersion');
  });
});

describe('role guards', () => {
  it('requires authentication on protected routes', async () => {
    const ownerRoute = await getAs('/api/restaurant/me', '198.51.100.83');
    const adminRoute = await getAs('/api/admin/stats', '198.51.100.83');

    for (const response of [ownerRoute, adminRoute]) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Authentication required',
      });
    }
  });

  it('blocks a customer from owner and admin routes', async () => {
    const customer = await createTestUser();
    const signIn = await login(customer.email, TEST_PASSWORD, '198.51.100.84');
    const cookie = cookieHeader(signIn);

    const ownerRoute = await getAs('/api/restaurant/me', '198.51.100.84', cookie);
    const adminRoute = await getAs('/api/admin/stats', '198.51.100.84', cookie);

    for (const response of [ownerRoute, adminRoute]) {
      expect(response.status).toBe(403);
      expect(response.body).toEqual({
        success: false,
        message: 'Forbidden: insufficient permissions',
      });
    }
  });

  it('blocks an owner from admin routes and an admin from owner routes', async () => {
    const [owner, admin] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'admin' }),
    ]);

    const ownerSignIn = await login(owner.email, TEST_PASSWORD, '198.51.100.85');
    const adminSignIn = await login(admin.email, TEST_PASSWORD, '198.51.100.86');

    const ownerOnAdmin = await getAs(
      '/api/admin/stats',
      '198.51.100.85',
      cookieHeader(ownerSignIn)
    );
    const adminOnOwner = await getAs(
      '/api/restaurant/me',
      '198.51.100.86',
      cookieHeader(adminSignIn)
    );

    expect(ownerOnAdmin.status).toBe(403);
    expect(adminOnOwner.status).toBe(403);
  });

  it("does not let an owner act on another restaurant's order", async () => {
    const [ownerA, ownerB, customer] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'customer' }),
    ]);
    await createTestRestaurant(ownerA._id, { name: 'Owner A Kitchen' });
    const restaurantB = await createTestRestaurant(ownerB._id, {
      name: 'Owner B Kitchen',
    });
    const orderB = await createTestOrder(customer._id, restaurantB._id, {
      status: 'placed',
    });

    const signIn = await login(ownerA.email, TEST_PASSWORD, '198.51.100.87');

    const response = await request(app)
      .put(`/api/restaurant/orders/${orderB._id}/accept`)
      .set('Cookie', cookieHeader(signIn))
      .set('X-Forwarded-For', '198.51.100.87');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);

    const stored = await Order.findById(orderB._id).lean();
    expect(stored?.status).toBe('placed');
  });
});

describe('password reset over HTTP', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 503 in production until email delivery is configured', async () => {
    // The controller reads NODE_ENV at request time.
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const response = await postAs('/api/auth/forgot-password', '198.51.100.88')
        .send({ email: 'someone@example.com' });

      expect(response.status).toBe(503);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/email delivery is configured/);
    } finally {
      process.env.NODE_ENV = original;
    }
  });

  it('resets the password once with a token issued out of band', async () => {
    const user = await createTestUser();

    // M-8: the token is never returned over HTTP. A developer reads it from the
    // server log; the test calls the service directly.
    const token = await requestPasswordReset(user.email);
    if (!token) throw new Error('Expected a reset token for an existing account');

    // The flow stores a one-hour expiry.
    const stored = await User.findById(user._id)
      .select('+resetPasswordExpires')
      .lean();
    const minutesLeft =
      ((stored?.resetPasswordExpires as Date).getTime() - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(58);
    expect(minutesLeft).toBeLessThanOrEqual(61);

    const newPassword = 'ResetPass1!';
    const reset = await postAs(
      `/api/auth/reset-password/${token}`,
      '198.51.100.89'
    ).send({ password: newPassword });

    expect(reset.status).toBe(200);
    expect(reset.body.data).toEqual({
      message: 'Password has been reset successfully',
    });

    const signIn = await login(user.email, newPassword, '198.51.100.90');
    expect(signIn.status).toBe(200);

    // The same token cannot be replayed.
    const replay = await postAs(
      `/api/auth/reset-password/${token}`,
      '198.51.100.89'
    ).send({ password: 'AnotherPass1!' });

    expect(replay.status).toBe(400);
    expect(replay.body).toEqual({
      success: false,
      message: 'Token is invalid or has expired',
    });
  });

  it('returns the same generic 200 response for known and unknown emails (M-8)', async () => {
    const user = await createTestUser();

    const known = await postAs(
      '/api/auth/forgot-password',
      '198.51.100.100'
    ).send({ email: user.email });
    const unknown = await postAs(
      '/api/auth/forgot-password',
      '198.51.100.101'
    ).send({ email: 'no-such-account@example.com' });

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual({
      success: true,
      message: PASSWORD_RESET_REQUEST_MESSAGE,
    });
    // Byte-for-byte identical: no token, no extra fields, no different wording.
    expect(unknown.body).toEqual(known.body);
  });

  it('issues a reset token only for an existing account (M-8)', async () => {
    const user = await createTestUser();

    const known = await postAs(
      '/api/auth/forgot-password',
      '198.51.100.102'
    ).send({ email: user.email });
    expect(known.status).toBe(200);

    const stored = await User.findById(user._id)
      .select('+resetPasswordToken +resetPasswordExpires')
      .lean();
    expect(stored?.resetPasswordToken).toMatch(/^[a-f0-9]{64}$/);
    expect(stored?.resetPasswordExpires).toBeInstanceOf(Date);

    const unknownEmail = 'never-registered@example.com';
    const unknown = await postAs(
      '/api/auth/forgot-password',
      '198.51.100.103'
    ).send({ email: unknownEmail });
    expect(unknown.status).toBe(200);
    expect(await User.findOne({ email: unknownEmail })).toBeNull();
  });

  it('rate limits repeated requests for the same email across different IPs (M-8)', async () => {
    const email = 'reset-flood-target@example.com';

    // Distinct source IPs so only the per-email limiter can trigger.
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await postAs(
        '/api/auth/forgot-password',
        `203.0.113.${201 + attempt}`
      ).send({ email });

      expect(response.status).toBe(200);
    }

    const blocked = await postAs(
      '/api/auth/forgot-password',
      '203.0.113.211'
    ).send({ email });

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: 'Too many authentication attempts. Please try again later.',
    });
  });
});
