import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { User } from '../../src/models/User.js';
import {
  PASSWORD_RESET_UNAVAILABLE_MESSAGE,
  requestPasswordReset,
} from '../../src/services/auth.service.js';
import { app } from '../helpers/http.js';
import { createTestUser } from '../helpers/factories.js';

/**
 * M-3 — password reset is a development capability guarded by an explicit
 * `ENABLE_DEV_PASSWORD_RESET` flag, not by `NODE_ENV` alone. It is always
 * disabled in production, and disabling it must not merely hide the endpoints:
 * no token may be generated or consumed.
 */
const originalFlag = process.env.ENABLE_DEV_PASSWORD_RESET;
const originalNodeEnv = process.env.NODE_ENV;

const post = (path: string, ip: string) =>
  request(app).post(path).set('X-Forwarded-For', ip);

afterEach(() => {
  if (originalFlag === undefined) {
    delete process.env.ENABLE_DEV_PASSWORD_RESET;
  } else {
    process.env.ENABLE_DEV_PASSWORD_RESET = originalFlag;
  }
  process.env.NODE_ENV = originalNodeEnv;
});

describe('M-3 development password-reset capability', () => {
  it('is disabled by default and never stores a reset token', async () => {
    delete process.env.ENABLE_DEV_PASSWORD_RESET;
    const user = await createTestUser();

    const forgot = await post('/api/auth/forgot-password', '192.0.2.10').send({
      email: user.email,
    });

    expect(forgot.status).toBe(503);
    expect(forgot.body).toEqual({
      success: false,
      message: PASSWORD_RESET_UNAVAILABLE_MESSAGE,
    });

    const stored = await User.findById(user._id)
      .select('+resetPasswordToken +resetPasswordExpires')
      .lean();
    expect(stored?.resetPasswordToken).toBeUndefined();
    expect(stored?.resetPasswordExpires).toBeUndefined();

    const reset = await post(
      '/api/auth/reset-password/any-token',
      '192.0.2.11'
    ).send({ password: 'NewPassword1!' });

    expect(reset.status).toBe(503);
    expect(reset.body).toEqual({
      success: false,
      message: PASSWORD_RESET_UNAVAILABLE_MESSAGE,
    });
  });

  it('stays disabled in production even when the flag is set', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ENABLE_DEV_PASSWORD_RESET = 'true';
    const user = await createTestUser();

    const forgot = await post('/api/auth/forgot-password', '192.0.2.12').send({
      email: user.email,
    });

    expect(forgot.status).toBe(503);
    expect(forgot.body).toEqual({
      success: false,
      message: PASSWORD_RESET_UNAVAILABLE_MESSAGE,
    });

    const stored = await User.findById(user._id)
      .select('+resetPasswordToken +resetPasswordExpires')
      .lean();
    expect(stored?.resetPasswordToken).toBeUndefined();
    expect(stored?.resetPasswordExpires).toBeUndefined();

    const reset = await post(
      '/api/auth/reset-password/any-token',
      '192.0.2.13'
    ).send({ password: 'NewPassword1!' });

    expect(reset.status).toBe(503);
    expect(reset.body).toEqual({
      success: false,
      message: PASSWORD_RESET_UNAVAILABLE_MESSAGE,
    });
  });

  it('issues and accepts a token only when explicitly enabled outside production', async () => {
    process.env.ENABLE_DEV_PASSWORD_RESET = 'true';
    const user = await createTestUser();

    const token = await requestPasswordReset(user.email);
    if (!token) throw new Error('Expected a reset token for an existing account');
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const reset = await post(
      `/api/auth/reset-password/${token}`,
      '192.0.2.14'
    ).send({ password: 'NewPassword1!' });

    expect(reset.status).toBe(200);
    expect(reset.body).toEqual({
      success: true,
      data: { message: 'Password has been reset successfully' },
    });
  });
});
