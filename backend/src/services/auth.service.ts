import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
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

/**
 * Authenticate a user by email and password.
 * Returns a signed JWT token and the user info (without password).
 */
export const loginUser = async (email: string, password: string) => {
  const user = await User.findOne({ email }).select('+password +tokenVersion').lean();
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Reject deactivated accounts
  if (!user.isActive) {
    throw new AppError('Account is deactivated. Please contact support.', 403);
  }

  const isMatch = await bcrypt.compare(password, user.password as string);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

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
 * Generate a password reset token and save it to the user record.
 * In a real-world scenario, this would trigger an email.
 */
export const requestPasswordReset = async (email: string) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new AppError('No user found with that email address', 404);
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
 */
export const resetUserPassword = async (token: string, newPassword: string) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +tokenVersion');

  if (!user) {
    throw new AppError('Token is invalid or has expired', 400);
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);

  // Clear reset token fields
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;

  // Revoke every session that existed before the reset.
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;

  await user.save();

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
