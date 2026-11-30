import mongoose, { Schema, Document } from 'mongoose';

/**
 * Tracks whether the side effects of a terminal payment status (order status
 * changes and cart clearing) have been applied.
 *
 * - `NONE` — the payment is still `PENDING`, or it reached a terminal status
 *   atomically (transaction path / legacy documents).
 * - `APPLYING` — the non-transaction fallback claimed the terminal status but
 *   the order/cart writes are not confirmed yet. A crash leaves this state
 *   behind and reconciliation finishes it.
 * - `COMPLETE` — the terminal status and all side effects are committed.
 */
export type PaymentFinalizationState = 'NONE' | 'APPLYING' | 'COMPLETE';

export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  orderIds: mongoose.Types.ObjectId[];
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  finalizationState: PaymentFinalizationState;
  method: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    orderIds: [{ type: Schema.Types.ObjectId, ref: 'Order', required: true }],
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
    },
    finalizationState: {
      type: String,
      enum: ['NONE', 'APPLYING', 'COMPLETE'],
      default: 'NONE',
    },
    method: { type: String, default: 'MOCK' },
  },
  { timestamps: true }
);

PaymentSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'PENDING' },
    name: 'uniq_pending_payment_per_user',
  }
);

// Reconciliation only scans payments left mid-finalisation by the
// standalone-MongoDB fallback, so a sparse partial index keeps the scan cheap.
PaymentSchema.index(
  { finalizationState: 1, status: 1 },
  {
    partialFilterExpression: { finalizationState: 'APPLYING' },
    name: 'pending_payment_finalization',
  }
);

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
