import mongoose, { Schema, Document } from 'mongoose';

export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  orderIds: mongoose.Types.ObjectId[];
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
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

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
