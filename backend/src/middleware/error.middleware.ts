import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

/**
 * Centralized error handler middleware.
 * Catches AppError instances for known errors, and falls back
 * to a generic 500 for unexpected failures.
 */
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || (err instanceof AppError ? err.statusCode : 500);

  const requestContext = {
    requestId: (req as Request & { requestId?: string }).requestId,
    userId: (req as Request & { user?: { userId?: unknown } }).user?.userId,
    method: req.method,
    path: (req.originalUrl || req.url).split('?')[0],
    statusCode,
  };

  if (statusCode >= 500 || (!err.statusCode && !(err instanceof AppError))) {
    logger.error('request.unhandled_error', { ...requestContext, error: err });
  } else {
    // Only log the brief message for expected operational errors (400, 401, etc.)
    logger.warn('request.operational_error', {
      ...requestContext,
      reason: err.message || 'Operational Error',
    });
  }

  // ── Known application errors ─────────────────────────────────
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // ── Zod validation errors (if somehow bypassed middleware) ────
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.slice(1).join('.') || issue.path.join('.'),
      message: issue.message,
    }));
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
    return;
  }

  // ── MongoDB duplicate key error (e.g. unique email) ──────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists`,
    });
    return;
  }

  // ── Mongoose ValidationError (schema-level) ──────────────────
  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e: any) => ({
      field: e.path,
      message: e.message,
    }));
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
    return;
  }

  // ── Mongoose CastError (invalid ObjectId, etc.) ──────────────
  if (err.name === 'CastError') {
    res.status(400).json({
      success: false,
      message: `Invalid value for field '${err.path}': ${err.value}`,
    });
    return;
  }

  // ── Body parser errors (oversized or malformed bodies) ───────
  if (err.type === 'entity.too.large') {
    res.status(413).json({
      success: false,
      message: 'Request payload too large',
    });
    return;
  }

  if (err.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
    });
    return;
  }

  // ── Multer errors (file upload issues) ───────────────────────
  if (err.name === 'MulterError') {
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'The uploaded file is too large. Maximum allowed size is 5MB.';
    }
    res.status(400).json({
      success: false,
      message,
    });
    return;
  }

  // ── Fallback: unknown internal error ─────────────────────────
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
};
