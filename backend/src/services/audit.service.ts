import {
  AuditLog,
  type AuditAction,
  type AuditOutcome,
  type AuditTargetType,
} from '../models/AuditLog.js';
import type { AuditActorContext } from '../utils/audit.js';
import { logger } from '../utils/logger.js';

export interface RecordAuditLogInput extends AuditActorContext {
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  outcome: AuditOutcome;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  changedFields?: string[];
  error?: string;
}

export interface AuditLogFilters {
  page: number;
  limit: number;
  action?: string;
  targetType?: AuditTargetType;
  targetId?: string;
  actorId?: string;
  outcome?: AuditOutcome;
  from?: Date;
  to?: Date;
}

/**
 * Writes one audit entry. Audit writes are best-effort: an audit failure is
 * logged but never changes the outcome of the admin action that already
 * committed. The fields deliberately contain snapshots, not live documents.
 */
export const recordAuditLog = async (
  input: RecordAuditLogInput
): Promise<void> => {
  try {
    await AuditLog.create({
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      outcome: input.outcome,
      before: input.before ?? undefined,
      after: input.after ?? undefined,
      changedFields: input.changedFields,
      error: input.error,
      ip: input.ip,
      userAgent: input.userAgent,
      requestId: input.requestId,
    });
  } catch (error) {
    logger.error('audit.write_failed', { error });
  }
};

/**
 * Admin-only audit feed, newest first. Actor information is populated for
 * display; the snapshots remain exactly as they were written.
 */
export const getAuditLogs = async (filters: AuditLogFilters) => {
  const { page, limit, action, targetType, targetId, actorId, outcome, from, to } =
    filters;

  const query: Record<string, unknown> = {};

  if (action) query.action = action;
  if (targetType) query.targetType = targetType;
  if (targetId) query.targetId = targetId;
  if (actorId) query.actorId = actorId;
  if (outcome) query.outcome = outcome;

  if (from || to) {
    const createdAt: Record<string, Date> = {};
    if (from) createdAt.$gte = from;
    if (to) createdAt.$lte = to;
    query.createdAt = createdAt;
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(query)
      .populate('actorId', 'name email role')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(query),
  ]);

  return {
    logs,
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
};
