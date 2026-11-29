import mongoose, { Schema, Document } from 'mongoose';

export type AuditAction =
  | 'restaurant.approve'
  | 'restaurant.reject'
  | 'restaurant.deactivate'
  | 'user.update'
  | 'user.role'
  | 'user.delete';

export type AuditTargetType = 'user' | 'restaurant';
export type AuditOutcome = 'success' | 'failure';

export interface IAuditLog extends Document {
  actorId: mongoose.Types.ObjectId;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: mongoose.Types.ObjectId;
  outcome: AuditOutcome;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  changedFields?: string[];
  error?: string;
  ip?: string;
  userAgent?: string;
  requestId?: string;
  createdAt: Date;
}

const parsedRetentionDays = Number(process.env.AUDIT_LOG_RETENTION_DAYS);
const retentionDays =
  Number.isFinite(parsedRetentionDays) && parsedRetentionDays >= 1
    ? parsedRetentionDays
    : 365;

const AuditLogSchema: Schema = new Schema(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: { type: String, required: true, index: true },
    targetType: {
      type: String,
      enum: ['user', 'restaurant'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    outcome: {
      type: String,
      enum: ['success', 'failure'],
      required: true,
    },
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    changedFields: { type: [String], default: undefined },
    error: { type: String },
    ip: { type: String },
    userAgent: { type: String },
    requestId: { type: String, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
AuditLogSchema.index({ actorId: 1, createdAt: -1 });

// Retention policy: MongoDB removes entries older than the configured window.
AuditLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: retentionDays * 24 * 60 * 60 }
);

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
