import { describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { app, cookieHeader, login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';
import { User } from '../../src/models/User.js';
import { DEMO_EMAILS } from '../../src/utils/demo-accounts.js';
import {
  requestPasswordReset,
  resetUserPassword,
} from '../../src/services/auth.service.js';

const ip = '198.51.100.61';

const withDevPasswordReset = async (work: () => Promise<void>) => {
  const previous = process.env.ENABLE_DEV_PASSWORD_RESET;
  process.env.ENABLE_DEV_PASSWORD_RESET = 'true';
  try {
    await work();
  } finally {
    if (previous === undefined) delete process.env.ENABLE_DEV_PASSWORD_RESET;
    else process.env.ENABLE_DEV_PASSWORD_RESET = previous;
  }
};

/**
 * Demo accounts are shared for the evaluator walkthrough. No password-update
 * path (change password, forgot-password token, reset) may rotate their
 * credentials, or one visitor could lock out every later visitor.
 */
describe('demo account password protection', () => {
  it('rejects a password change and keeps the seeded password valid', async () => {
    const user = await createTestUser({ email: DEMO_EMAILS.customer });
    const signIn = await login(user.email, TEST_PASSWORD, ip);
    expect(signIn.status).toBe(200);
    const cookie = cookieHeader(signIn);

    const change = await request(app)
      .put('/api/auth/update-password')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', ip)
      .send({ currentPassword: TEST_PASSWORD, newPassword: 'Changed1!' });

    expect(change.status).toBe(403);
    expect(change.body.message).toBe(
      'Password changes are disabled for demo accounts.'
    );

    // The old password still works and the rejected one does not.
    expect((await login(user.email, TEST_PASSWORD, ip)).status).toBe(200);
    const reloaded = await User.findById(user._id).select('+password');
    expect(await bcrypt.compare(TEST_PASSWORD, reloaded!.password as string)).toBe(
      true
    );
    expect(await bcrypt.compare('Changed1!', reloaded!.password as string)).toBe(
      false
    );
  });

  it('does not issue a reset token for a demo account', async () => {
    const user = await createTestUser({ email: DEMO_EMAILS.owner });

    await withDevPasswordReset(async () => {
      expect(await requestPasswordReset(user.email)).toBeNull();
    });

    const reloaded = await User.findById(user._id).select(
      '+resetPasswordToken +resetPasswordExpires'
    );
    expect(reloaded?.resetPasswordToken).toBeUndefined();
    expect(reloaded?.resetPasswordExpires).toBeUndefined();
  });

  it('refuses an existing reset token for a demo account', async () => {
    const user = await createTestUser({ email: DEMO_EMAILS.admin });
    const token = 'demo-reset-token';
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    await withDevPasswordReset(async () => {
      await expect(resetUserPassword(token, 'Changed1!')).rejects.toThrow(
        'Token is invalid or has expired'
      );
    });

    const reloaded = await User.findById(user._id).select('+password');
    expect(await bcrypt.compare(TEST_PASSWORD, reloaded!.password as string)).toBe(
      true
    );
  });
});
