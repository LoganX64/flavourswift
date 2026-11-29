import { describe, expect, it } from 'vitest';
import { Notification } from '../../src/models/Notification.js';
import { LoginAttempt } from '../../src/models/LoginAttempt.js';
import { User } from '../../src/models/User.js';
import {
  computeLockDurationMs,
  FAILED_LOGIN_THRESHOLD,
  LOGIN_LOCKED_MESSAGE,
} from '../../src/services/auth.service.js';
import { login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

const WRONG_PASSWORD = 'WrongPass1!';
const MINUTE = 60_000;

/**
 * M-7 — per-account lockout/backoff. C-2 limits a single IP, but distributed
 * credential stuffing uses many IPs against one account. Failures are counted
 * per normalised email (including unregistered addresses, so the lockout is not
 * an enumeration oracle), lock with exponential backoff after the threshold,
 * clear on success, and notify the real account owner.
 */
describe('M-7 per-account login lockout', () => {
  const failTimes = async (email: string, ip: string, times: number) => {
    for (let attempt = 0; attempt < times; attempt += 1) {
      const response = await login(email, WRONG_PASSWORD, ip);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid email or password',
      });
    }
  };

  it('locks a known account after the threshold and rejects the correct password', async () => {
    const user = await createTestUser();
    const ip = '203.0.113.220';

    await failTimes(user.email, ip, FAILED_LOGIN_THRESHOLD);

    const blocked = await login(user.email, TEST_PASSWORD, ip);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: LOGIN_LOCKED_MESSAGE,
    });

    const record = await LoginAttempt.findOne({ email: user.email }).lean();
    expect(record?.failedAttempts).toBe(FAILED_LOGIN_THRESHOLD);
    expect(record?.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('locks unregistered addresses identically so it cannot enumerate accounts', async () => {
    const email = 'never-registered-lockout@example.com';
    const ip = '203.0.113.221';

    await failTimes(email, ip, FAILED_LOGIN_THRESHOLD);

    const blocked = await login(email, WRONG_PASSWORD, ip);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: LOGIN_LOCKED_MESSAGE,
    });

    // No account is created and no owner notification is attempted.
    expect(await User.findOne({ email })).toBeNull();
    expect(await Notification.countDocuments({})).toBe(0);
  });

  it('clears the counter on a successful sign-in', async () => {
    const user = await createTestUser();
    const ip = '203.0.113.222';

    // Four failures, then a success, then four more failures. Without the
    // reset the second batch would cross the threshold and lock the account.
    await failTimes(user.email, ip, FAILED_LOGIN_THRESHOLD - 1);

    const success = await login(user.email, TEST_PASSWORD, ip);
    expect(success.status).toBe(200);
    expect(await LoginAttempt.findOne({ email: user.email })).toBeNull();

    // Another full batch stays under the threshold because the counter reset.
    // Without the reset this batch would lock the account after the first try.
    await failTimes(user.email, ip, FAILED_LOGIN_THRESHOLD - 1);
  });

  it('allows sign-in once the lock has expired and clears the counter', async () => {
    const user = await createTestUser();
    const ip = '203.0.113.223';

    await failTimes(user.email, ip, FAILED_LOGIN_THRESHOLD);
    expect((await login(user.email, TEST_PASSWORD, ip)).status).toBe(429);

    // Simulate the passage of the lock window instead of waiting 15 minutes.
    await LoginAttempt.updateOne(
      { email: user.email },
      { $set: { lockedUntil: new Date(Date.now() - MINUTE) } }
    );

    const success = await login(user.email, TEST_PASSWORD, ip);
    expect(success.status).toBe(200);
    expect(await LoginAttempt.findOne({ email: user.email })).toBeNull();
  });

  it('notifies the account owner once when the lock first engages', async () => {
    const user = await createTestUser();
    const ip = '203.0.113.224';

    await failTimes(user.email, ip, FAILED_LOGIN_THRESHOLD);

    const notifications = await Notification.find({ userId: user._id }).lean();
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      title: 'Sign-in temporarily blocked',
      type: 'warning',
      isRead: false,
    });

    // Attempts during an active lock do not stack more notifications.
    expect((await login(user.email, WRONG_PASSWORD, ip)).status).toBe(429);
    expect(await Notification.countDocuments({ userId: user._id })).toBe(1);
  });

  it('forgets failures that fall outside the failure window', async () => {
    const user = await createTestUser();
    const ip = '203.0.113.225';
    const now = Date.now();

    await LoginAttempt.create({
      email: user.email,
      failedAttempts: FAILED_LOGIN_THRESHOLD - 1,
      firstFailedAt: new Date(now - 30 * MINUTE),
      lastFailedAt: new Date(now - 20 * MINUTE),
      expiresAt: new Date(now + 24 * 60 * MINUTE),
    });

    const response = await login(user.email, WRONG_PASSWORD, ip);
    expect(response.status).toBe(401);

    const record = await LoginAttempt.findOne({ email: user.email }).lean();
    expect(record?.failedAttempts).toBe(1);
    expect(record?.lockedUntil ?? null).toBeNull();
  });

  it('escalates the lock duration with repeated failures up to a cap', () => {
    expect(computeLockDurationMs(FAILED_LOGIN_THRESHOLD - 1)).toBe(0);
    expect(computeLockDurationMs(FAILED_LOGIN_THRESHOLD)).toBe(15 * MINUTE);
    expect(computeLockDurationMs(9)).toBe(15 * MINUTE);
    expect(computeLockDurationMs(10)).toBe(30 * MINUTE);
    expect(computeLockDurationMs(15)).toBe(60 * MINUTE);
    expect(computeLockDurationMs(20)).toBe(2 * 60 * MINUTE);
    expect(computeLockDurationMs(1000)).toBe(24 * 60 * MINUTE);
  });
});
