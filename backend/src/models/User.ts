import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  role: 'customer' | 'restaurantOwner' | 'admin';
  profileImage?: string;
  profileImagePublicId?: string;
  phone?: string;
  isActive: boolean;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Defense in depth: strip credentials and reset-token material whenever a
 * document is serialized. `select: false` on the fields is the primary guard;
 * this transform also covers documents returned directly from `save()`.
 */
const removeSensitiveFields = (
  _doc: unknown,
  ret: Record<string, unknown>
): Record<string, unknown> => {
  delete ret.password;
  delete ret.resetPasswordToken;
  delete ret.resetPasswordExpires;
  return ret;
};

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'restaurantOwner', 'admin'], default: 'customer' },
    profileImage: { type: String },
    profileImagePublicId: { type: String },
    phone: { type: String },
    isActive: { type: Boolean, default: true },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: { transform: removeSensitiveFields },
    toObject: { transform: removeSensitiveFields },
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
