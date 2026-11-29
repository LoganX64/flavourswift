import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'promotion';
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['success', 'info', 'warning', 'promotion'],
      default: 'info',
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Paginated newest-first reads (M-11): equality on `userId`, then a stable sort.
NotificationSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
