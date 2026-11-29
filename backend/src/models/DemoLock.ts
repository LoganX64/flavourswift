import mongoose, { Schema } from 'mongoose';

/**
 * A tiny per-scope lock document used to serialise demo-cap checks (M-16).
 *
 * Cap enforcement is a count-then-insert sequence, so two concurrent requests
 * can both observe `limit - 1` and both insert. Each capped scope owns one of
 * these documents; a transaction increments its `version` before re-counting,
 * which forces concurrent transactions to conflict and retry against the
 * committed count. The document itself carries no business state.
 */
const DemoLockSchema: Schema = new Schema(
  {
    _id: { type: String, required: true },
    version: { type: Number, default: 0 },
  },
  { versionKey: false }
);

export const DemoLock = mongoose.model('DemoLock', DemoLockSchema);
