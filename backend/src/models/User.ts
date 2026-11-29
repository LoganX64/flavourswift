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
  /**
   * Monotonic session version. Included in every JWT; tokens whose version is
   * lower than the stored value are rejected. Incremented to revoke all
   * sessions for the account (logout, password change/reset, deactivation).
   */
  tokenVersion?: number;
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
  delete ret.tokenVersion;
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
    tokenVersion: { type: Number, default: 0, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: { transform: removeSensitiveFields },
    toObject: { transform: removeSensitiveFields },
  }
);

// Paginated admin user list (M-11): stable newest-first order, with equality
// prefixes for the role/status filters.
UserSchema.index({ createdAt: -1, _id: -1 });
UserSchema.index({ role: 1, isActive: 1, createdAt: -1, _id: -1 });

export const User = mongoose.model<IUser>('User', UserSchema);
