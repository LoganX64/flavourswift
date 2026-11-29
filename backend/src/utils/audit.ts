import { Request } from 'express';
import { AppError } from './AppError.js';

export interface AuditActorContext {
  actorId: string;
  ip?: string;
  userAgent?: string;
  requestId?: string;
}

/**
 * Builds the actor/request metadata attached to every admin audit entry.
 * Admin routes are authenticated, so a missing actor is a programming error
 * and is reported as an authentication failure rather than silently skipped.
 */
export const getAuditActorContext = (req: Request): AuditActorContext => {
  const actorId = (req as any).user?.userId;
  if (!actorId) {
    throw new AppError('Authentication required', 401);
  }

  return {
    actorId: String(actorId),
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
    requestId: (req as any).requestId ?? undefined,
  };
};
