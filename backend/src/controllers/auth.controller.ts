import { Request, Response, NextFunction } from 'express';
import {
  loginUser,
  requestPasswordReset,
  resetUserPassword,
  revokeUserSessions,
  updateUserPassword,
} from '../services/auth.service.js';
import { createUser } from '../services/user.service.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { PUBLIC_USER_FIELDS } from '../utils/user.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie.js';

/**
 * POST /auth/register — Create a customer or restaurant-owner account.
 */
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await createUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/login — Authenticate user, issue JWT in HTTP-only cookie.
 */
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await loginUser(email, password);

    // The cookie expiry comes from the signed JWT's `exp` claim, so changing
    // JWT_EXPIRES_IN keeps both lifetimes aligned.
    setAuthCookie(res, result.token, result.expiresAt);

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/logout — Revoke every session for the account and clear the JWT
 * cookie. The route uses `optionalAuthenticate`, so an expired token can still
 * clear the browser cookie. Because the revocation counter is account-wide,
 * logout signs the user out on every device.
 */
export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (userId) {
      await revokeUserSessions(userId);
    }
  } catch (error) {
    // Always clear the browser cookie, even if revocation fails.
    clearAuthCookie(res);
    next(error);
    return;
  }

  clearAuthCookie(res);
  res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
};

/**
 * GET /auth/me — Return the current user, or `null` when the visitor is a guest.
 * This endpoint doubles as a session probe, so it responds with 200 for
 * signed-out visitors instead of a 401.
 */
export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) {
      res.status(200).json({ success: true, data: null });
      return;
    }

    const user = await User.findById(userId).select(PUBLIC_USER_FIELDS).lean();
    res.status(200).json({ success: true, data: user ?? null });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/forgot-password — Request a password reset token.
 */
export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        'Password reset is unavailable until email delivery is configured.',
        503
      );
    }

    const { email } = req.body;
    const resetToken = await requestPasswordReset(email);

    // In production, you would not return the token in the response.
    // It would be sent via email. For development/testing, we return it.
    res.status(200).json({
      success: true,
      message: 'Password reset token generated',
      data: { resetToken },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/reset-password/:token — Reset password using token.
 */
export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        'Password reset is unavailable until email delivery is configured.',
        503
      );
    }

    const { token } = req.params;
    const { password } = req.body;

    const result = await resetUserPassword(token as string, password);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /auth/update-password — Update password while authenticated.
 */
export const updatePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) return res.status(401).json({ success: false, error: 'Not authenticated' });

    const { currentPassword, newPassword } = req.body;
    const result = await updateUserPassword(userId, currentPassword, newPassword);

    // Other sessions were revoked by the version bump; keep this device signed
    // in with a freshly issued token.
    setAuthCookie(res, result.token, result.expiresAt);

    res.status(200).json({
      success: true,
      data: { message: result.message },
    });
  } catch (error) {
    next(error);
  }
};

