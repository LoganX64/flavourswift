import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { User } from '../../src/models/User.js';
import {
  requestPasswordReset,
  resetUserPassword,
} from '../../src/services/auth.service.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

/**
 * M-9 — the reset token claim and the password write are one atomic update, so
 * a token can be used exactly once even under concurrent requests.
 */
describe('M-9 atomic password-reset token claim', () => {
  it('lets exactly one concurrent reset with the same token succeed', async () => {
    const user = await createTestUser();
    const token = await requestPasswordReset(user.email);
    if (!token) throw new Error('Expected a reset token for an existing account');

    const firstPassword = 'NewPassword1!';
    const secondPassword = 'NewPassword2!';

    const attempts = [
      { password: firstPassword, promise: resetUserPassword(token, firstPassword) },
      { password: secondPassword, promise: resetUserPassword(token, secondPassword) },
    ];

    const results = await Promise.allSettled(attempts.map((attempt) => attempt.promise));

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      statusCode: 400,
      message: 'Token is invalid or has expired',
    });

    const stored = await User.findById(user._id)
      .select('+password +resetPasswordToken +resetPasswordExpires +tokenVersion')
      .lean();

    expect(stored?.resetPasswordToken).toBeUndefined();
    expect(stored?.resetPasswordExpires).toBeUndefined();
    expect(stored?.tokenVersion).toBe(1);

    const winner = attempts[results.findIndex((result) => result.status === 'fulfilled')]
      .password;
    expect(await bcrypt.compare(winner, stored?.password as string)).toBe(true);
    expect(await bcrypt.compare(TEST_PASSWORD, stored?.password as string)).toBe(false);
  });

  it('rejects reuse of a consumed token', async () => {
    const user = await createTestUser();
    const token = await requestPasswordReset(user.email);
    if (!token) throw new Error('Expected a reset token for an existing account');

    await resetUserPassword(token, 'NewPassword1!');

    await expect(resetUserPassword(token, 'AnotherPass1!')).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});
