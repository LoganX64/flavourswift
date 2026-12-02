import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { LoginAttempt } from '../models/LoginAttempt.js';
import { createNotification } from './notification.service.js';
import { AppError } from '../utils/AppError.js';
import { DEMO_USER_EMAILS, isDemoAccountEmail } from '../utils/demo-accounts.js';
import { logger } from '../utils/logger.js';
import mongoose from 'mongoose';

interface TokenSubject {
  _id: mongoose.Types.ObjectId | string;
  role: 'customer' | 'restaurantOwner' | 'admin';
  tokenVersion?: number;
}

/**
 * Sign a session JWT and return its absolute expiry. The cookie layer uses the
 * same `exp` claim, so the cookie and token can never drift apart when
 * `JWT_EXPIRES_IN` is changed.
 */
export const issueAuthToken = (user: TokenSubject) => {
  const secret = process.env.JWT_KEY;
  if (!secret) {
    throw new AppError('JWT_KEY is not defined in environment variables', 500);
  }

  const configuredExpiry = process.env.JWT_EXPIRES_IN || '7d';
  // jsonwebtoken treats a numeric string as milliseconds, but environment
  // variables are always strings. Treat a bare number as seconds so
  // `JWT_EXPIRES_IN=3600` means one hour, as the docs state.
  const expiresIn = /^\d+$/.test(configuredExpiry)
    ? Number(configuredExpiry)
    : (configuredExpiry as jwt.SignOptions['expiresIn']);
  const tokenVersion = user.tokenVersion ?? 0;

  const token = jwt.sign(
    {
      userId: String(user._id),
      role: user.role,
      tokenVersion,
    },
    secret,
    { expiresIn }
  );

  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string' || typeof decoded.exp !== 'number') {
    throw new AppError('Failed to determine session expiry', 500);
  }

  return { token, expiresAt: new Date(decoded.exp * 1000) };
};

/**
 * Revoke every session for an account by advancing its token version. Any JWT
 * issued before this call is rejected by the auth middleware.
 */
export const revokeUserSessions = async (userId: string) => {
  if (!mongoose.isValidObjectId(userId)) {
    return;
  }

  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
};

// ─── Per-account failed-login lockout (M-7) ──────────────────

/** Consecutive failures allowed before an address is temporarily locked. */
export const FAILED_LOGIN_THRESHOLD = 5;

const BASE_LOCK_MS = 15 * 60 * 1000;
const MAX_LOCK_MS = 24 * 60 * 60 * 1000;
/** Failures older than this are forgotten, so occasional typos never accumulate. */
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
/** How long an idle counter row is retained before the TTL index removes it. */
const ATTEMPT_RECORD_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Generic message for a locked address. It is intentionally separate from the
 * rate-limiter message but identical for registered and unregistered emails,
 * because unknown addresses are tracked and locked exactly the same way.
 */
export const LOGIN_LOCKED_MESSAGE =
  'Too many failed login attempts. Please try again later.';

/**
 * Exponential backoff: the lock starts at 15 minutes and doubles every
 * `FAILED_LOGIN_THRESHOLD` further failures, capped at 24 hours.
 */
export const computeLockDurationMs = (failedAttempts: number): number => {
  if (failedAttempts < FAILED_LOGIN_THRESHOLD) {
    return 0;
  }

  const escalations = Math.floor(
    (failedAttempts - FAILED_LOGIN_THRESHOLD) / FAILED_LOGIN_THRESHOLD
  );
  return Math.min(BASE_LOCK_MS * 2 ** escalations, MAX_LOCK_MS);
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Throw a generic 429 while the address is temporarily locked. Runs before the
 * user lookup so a locked real account and a locked unknown address behave
 * identically.
 */
const assertLoginNotLocked = async (email: string) => {
  const record = await LoginAttempt.findOne({ email }).lean();
  if (record?.lockedUntil && record.lockedUntil.getTime() > Date.now()) {
    throw new AppError(LOGIN_LOCKED_MESSAGE, 429);
  }
};

const notifyAccountLocked = async (userId: string, lockedUntil: Date) => {
  const minutes = Math.max(
    1,
    Math.ceil((lockedUntil.getTime() - Date.now()) / 60_000)
  );

  try {
    await createNotification(userId, {
      title: 'Sign-in temporarily blocked',
      message: `We blocked sign-in to your account after ${FAILED_LOGIN_THRESHOLD} failed password attempts. Try again in ${minutes} minutes or reset your password.`,
      type: 'warning',
    });
  } catch (error) {
    logger.warn('auth.lockout_notification_failed', { error });
  }
};

/**
 * Record one failed password attempt and lock the address once the threshold is
 * reached. `userId` is only known for real accounts, so the owner notification
 * is skipped for unknown addresses.
 */
const recordFailedLogin = async (email: string, userId?: string) => {
  const now = new Date();
  const windowStart = new Date(now.getTime() - FAILURE_WINDOW_MS);
  const expiresAt = new Date(now.getTime() + ATTEMPT_RECORD_TTL_MS);

  const existing = await LoginAttempt.findOne({ email }).lean();
  const isStale =
    !existing || existing.lastFailedAt.getTime() < windowStart.getTime();

  // Stale counters restart at one. Otherwise increment atomically so
  // concurrent failures are all counted.
  const update = isStale
    ? {
        $set: {
          failedAttempts: 1,
          firstFailedAt: now,
          lastFailedAt: now,
          expiresAt,
        },
        $unset: { lockedUntil: 1 },
      }
    : {
        $inc: { failedAttempts: 1 },
        $set: { lastFailedAt: now, expiresAt },
      };

  const writeAttempt = () =>
    LoginAttempt.findOneAndUpdate({ email }, update, {
      upsert: true,
      returnDocument: 'after',
    }).lean();

  let record;
  try {
    record = await writeAttempt();
  } catch (error: any) {
    // Two concurrent first failures can race the unique index. Retry as a plain
    // increment so both failures are still counted.
    if (error?.code !== 11000) {
      throw error;
    }

    record = await LoginAttempt.findOneAndUpdate(
      { email },
      { $inc: { failedAttempts: 1 }, $set: { lastFailedAt: now, expiresAt } },
      { returnDocument: 'after' }
    ).lean();
  }

  if (!record) {
    return;
  }

  const lockMs = computeLockDurationMs(record.failedAttempts);
  if (lockMs === 0) {
    return;
  }

  const lockedUntil = new Date(now.getTime() + lockMs);
  // `$max` never shortens a lock set by a concurrent failure.
  await LoginAttempt.updateOne(
    { email },
    { $max: { lockedUntil }, $set: { expiresAt } }
  );

  // Notify only when the lock first engages, not on every failure inside it.
  if (record.failedAttempts === FAILED_LOGIN_THRESHOLD && userId) {
    await notifyAccountLocked(userId, lockedUntil);
  }
};

/** A successful sign-in clears the counter so the next failure starts at one. */
const clearFailedLogins = async (email: string) => {
  try {
    await LoginAttempt.deleteOne({ email });
  } catch (error) {
    logger.warn('auth.failed_login_counter_clear_failed', { error });
  }
};

/**
 * Authenticate a user by email and password.
 * Returns a signed JWT token and the user info (without password).
 */
export const loginUser = async (email: string, password: string) => {
  const normalizedEmail = normalizeEmail(email);

  // Check the lockout before touching the user collection: this keeps the
  // response path identical for registered and unregistered addresses.
  await assertLoginNotLocked(normalizedEmail);

  const user = await User.findOne({ email: normalizedEmail })
    .select('+password +tokenVersion')
    .lean();
  if (!user) {
    await recordFailedLogin(normalizedEmail);
    throw new AppError('Invalid email or password', 401);
  }

  // Reject deactivated accounts
  if (!user.isActive) {
    throw new AppError('Account is deactivated. Please contact support.', 403);
  }

  const isMatch = await bcrypt.compare(password, user.password as string);
  if (!isMatch) {
    await recordFailedLogin(normalizedEmail, String(user._id));
    throw new AppError('Invalid email or password', 401);
  }

  await clearFailedLogins(normalizedEmail);

  const { token, expiresAt } = issueAuthToken(user);

  const {
    password: _pwd,
    tokenVersion: _tokenVersion,
    profileImagePublicId: _profileImagePublicId,
    ...userWithoutPassword
  } = user;

  return { token, expiresAt, user: userWithoutPassword };
};

/**
 * Password reset has no email delivery yet, so it is a development capability
 * rather than something inferred from `NODE_ENV` (M-3). It requires an explicit
 * opt-in and is always off in production, where reset tokens would otherwise be
 * written to the production log stream.
 */
export const PASSWORD_RESET_UNAVAILABLE_MESSAGE =
  'Password reset is unavailable until email delivery is configured.';

export const isDevPasswordResetEnabled = (): boolean =>
  process.env.ENABLE_DEV_PASSWORD_RESET === 'true' &&
  process.env.NODE_ENV !== 'production';

const assertDevPasswordResetEnabled = (): void => {
  if (!isDevPasswordResetEnabled()) {
    throw new AppError(PASSWORD_RESET_UNAVAILABLE_MESSAGE, 503);
  }
};

/**
 * Generate a password reset token and save it to the user record.
 * In a real-world scenario, this would trigger an email.
 *
 * Returns `null` when no account exists. Callers must respond identically in
 * that case so the endpoint cannot be used to enumerate registered emails.
 */
export const requestPasswordReset = async (email: string): Promise<string | null> => {
  assertDevPasswordResetEnabled();

  const user = await User.findOne({ email: email.toLowerCase() });
  // Demo accounts are shared: never issue a reset token that could rotate the
  // credentials out from under the next evaluator.
  if (!user || isDemoAccountEmail(user.email)) {
    return null;
  }

  // Generate random token
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  // Hash token to store in DB
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  // Set expiration (e.g., 1 hour)
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 3600000);

  await user.save();

  return resetToken;
};

/**
 * Reset password using a valid token.
 *
 * The token claim and the password write are a single atomic update: the
 * token/expiry match is part of the filter, so two concurrent requests with the
 * same token cannot both succeed, and a crash cannot leave a used token behind.
 */
export const resetUserPassword = async (token: string, newPassword: string) => {
  assertDevPasswordResetEnabled();

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  // Hash before claiming the token: if hashing fails, the token stays valid.
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  const updatedUser = await User.findOneAndUpdate(
    {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
      // Demo accounts are excluded in the same atomic filter, so a token that
      // already exists for one cannot be used to change its password.
      email: { $nin: DEMO_USER_EMAILS },
    },
    {
      $set: { password: passwordHash },
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      // Revoke every session that existed before the reset.
      $inc: { tokenVersion: 1 },
    },
    { runValidators: true }
  );

  if (!updatedUser) {
    throw new AppError('Token is invalid or has expired', 400);
  }

  return { message: 'Password has been reset successfully' };
};

/**
 * Update password for an authenticated user.
 * Requires the current password to be verified first.
 */
export const updateUserPassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  const user = await User.findById(new mongoose.Types.ObjectId(userId)).select(
    '+password +tokenVersion'
  );
  if (!user) throw new AppError('User not found', 404);

  // Demo credentials are shared and reset by the seed. Letting one visitor
  // change them would lock every later visitor out of the walkthrough.
  if (isDemoAccountEmail(user.email)) {
    throw new AppError('Password changes are disabled for demo accounts.', 403);
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password as string);
  if (!isMatch) throw new AppError('Current password is incorrect', 401);

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);

  // Revoke all existing sessions, then reissue one for the current device so
  // the user who changed the password stays signed in.
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  const { token, expiresAt } = issueAuthToken(user);

  return { message: 'Password updated successfully', token, expiresAt };
};
