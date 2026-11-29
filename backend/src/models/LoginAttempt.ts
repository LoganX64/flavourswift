import mongoose, { Schema, Document } from 'mongoose';

/**
 * Per-account failed-login counter (M-7).
 *
 * Keyed by the normalised email rather than the user id so unknown addresses
 * are tracked exactly like real ones. That keeps the lockout behaviour identical
 * for registered and unregistered emails and avoids turning the lockout into an
 * account-enumeration oracle.
 */
export interface ILoginAttempt extends Document {
  email: string;
  failedAttempts: number;
  firstFailedAt: Date;
  lastFailedAt: Date;
  lockedUntil?: Date | null;
  /** TTL cleanup marker; refreshed on every recorded failure. */
  expiresAt: Date;
}

const LoginAttemptSchema: Schema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    failedAttempts: { type: Number, default: 0 },
    firstFailedAt: { type: Date, required: true },
    lastFailedAt: { type: Date, required: true },
    lockedUntil: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false }
);

// Stale counters expire on their own; the TTL index only needs to be created
// once and MongoDB's background monitor removes the documents.
LoginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginAttempt = mongoose.model<ILoginAttempt>(
  'LoginAttempt',
  LoginAttemptSchema
);
