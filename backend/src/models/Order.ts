import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem {
  menuItemId: mongoose.Types.ObjectId;
  name: string;
  priceAtOrder: number;
  quantity: number;
}

export interface IAddressSnapshot {
  addressLine: string;
  city: string;
  pincode: string;
}

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  deliveryInstructions?: string;
  status: 'created' | 'placed' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'rejected' | 'cancelled';
  rejectionReason?: string;
  rejectionNote?: string;
  addressSnapshot: IAddressSnapshot;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    items: [
      {
        menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
        name: { type: String, required: true },
        priceAtOrder: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    subtotal: { type: Number, default: 0, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    deliveryInstructions: { type: String, trim: true, maxlength: 300 },
    status: {
      type: String,
      enum: ['created', 'placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'rejected', 'cancelled'],
      default: 'created',
    },
    rejectionReason: { type: String },
    rejectionNote: { type: String },
    addressSnapshot: {
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      pincode: { type: String, required: true },
    },
  },
  { timestamps: true }
);

// Paginated order lists (M-11): owner orders are filtered by restaurant (and
// status/group), customer orders by user, both sorted newest-first.
OrderSchema.index({ restaurantId: 1, status: 1, createdAt: -1, _id: -1 });
OrderSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
