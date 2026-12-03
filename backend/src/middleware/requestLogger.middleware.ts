import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger.js';

const QUIET_PATHS = new Set([
  '/',
  '/favicon.ico',
  '/api/health',
  '/api/health/ready',
]);

const requestPath = (req: Request): string =>
  (req.originalUrl || req.url).split('?')[0];

const requestUserId = (req: Request): string | undefined => {
  const userId = (req as Request & { user?: { userId?: unknown } }).user?.userId;
  return userId === undefined || userId === null ? undefined : String(userId);
};

/**
 * Structured request log. Emits one JSON line on response completion with the
 * correlation id, method, path (query strings are deliberately omitted),
 * status, duration, client IP, and authenticated user id when available.
 *
 * Health probes and the root favicon probe are logged at `debug` so they do not
 * flood an `info` log drain, and browser preflights are still recorded because
 * they are cheap.
 */
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const path = requestPath(req);

    const context = {
      requestId: (req as Request & { requestId?: string }).requestId,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(1)),
      ip: req.ip,
      userId: requestUserId(req),
    };

    if (res.statusCode >= 500) {
      logger.error('request.completed', context);
    } else if (res.statusCode >= 400) {
      logger.warn('request.completed', context);
    } else if (QUIET_PATHS.has(path)) {
      logger.debug('request.completed', context);
    } else {
      logger.info('request.completed', context);
    }
  });

  next();
};
