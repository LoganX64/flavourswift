import mongoose, { Schema, Document } from 'mongoose';

export interface IRestaurant extends Document {
  ownerId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  cuisines: string[];
  imageUrl?: string;
  deliveryFee: number;
  estimatedDeliveryTime: number;
  isApproved: boolean;
  isActive: boolean;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const RestaurantSchema: Schema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    addressLine: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    cuisines: { type: [String], default: [] },
    imageUrl: { type: String, trim: true },
    deliveryFee: { type: Number, default: 2.99, min: 0 },
    estimatedDeliveryTime: { type: Number, default: 30, min: 1, max: 240 },
    isApproved: { type: Boolean, default: false }, // Admin needs to approve
    isActive: { type: Boolean, default: true },
    rating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Restaurant = mongoose.model<IRestaurant>('Restaurant', RestaurantSchema);
