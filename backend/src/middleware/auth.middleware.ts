import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";
import { User } from "../models/User.js";

/**
 * Decoded JWT payload shape.
 */
export interface JwtPayload {
  userId: string;
  role: "customer" | "restaurantOwner" | "admin";
  /**
   * Session version at issue time. Tokens without the claim predate session
   * revocation and are treated as version 0.
   */
  tokenVersion?: number;
}

/**
 * Middleware that verifies the JWT from the HTTP-only cookie (or Authorization header).
 * On success, attaches `req.user` with { userId, role }.
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token =
      req.cookies?.token ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null);

    if (token && req.cookies?.token) {
      // Console logging token for initial testing only. Remove in production.
      // console.log(`[AUTH] Token from Cookie: ${token}`);
    } else if (token) {
      // Console logging token for initial testing only. Remove in production.
      // console.log(`[AUTH] Token from Header: ${token}`);
    }

    if (!token) {
      throw new AppError("Authentication required", 401);
    }

    const secret = process.env.JWT_KEY;
    if (!secret) {
      throw new AppError(
        "JWT_KEY is not defined in environment variables",
        500,
      );
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;
    const user = await User.findById(decoded.userId)
      .select("role isActive +tokenVersion")
      .lean();
    if (
      !user ||
      !user.isActive ||
      (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)
    ) {
      throw new AppError("Invalid or expired session", 401);
    }

    (req as any).user = { userId: String(user._id), role: user.role };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError("Invalid or expired token", 401));
      return;
    }
    next(error);
  }
};

/**
 * Middleware that attaches `req.user` when a valid JWT is present but never
 * rejects the request. Use it for endpoints that must behave differently for
 * guests (for example the `/auth/me` session probe) so signed-out visitors do
 * not trigger expected 401 responses in the browser console.
 */
export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null);

  if (!token) {
    next();
    return;
  }

  const secret = process.env.JWT_KEY;
  if (!secret) {
    next(new AppError("JWT_KEY is not defined in environment variables", 500));
    return;
  }

  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(token, secret) as JwtPayload;
  } catch {
    // Expired or invalid session: continue as a guest.
    next();
    return;
  }

  try {
    const user = await User.findById(decoded.userId)
      .select("role isActive +tokenVersion")
      .lean();
    if (
      user?.isActive &&
      (decoded.tokenVersion ?? 0) === (user.tokenVersion ?? 0)
    ) {
      (req as any).user = { userId: String(user._id), role: user.role };
    }
  } catch (error) {
    next(error);
    return;
  }

  next();
};

/**
 * Middleware factory that restricts access to specific roles.
 * Must be used AFTER `authenticate`.
 *
 * @example router.get('/admin-only', authenticate, authorize('admin'), handler);
 */
export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = (req as any).user?.role;

    if (!userRole || !allowedRoles.includes(userRole)) {
      next(new AppError("Forbidden: insufficient permissions", 403));
      return;
    }

    next();
  };
};
