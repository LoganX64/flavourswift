import type { ClientSession } from 'mongoose';
import { Notification, INotification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { paginationMeta } from '../utils/pagination.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  notificationLimitMessage,
} from '../utils/demo-limits.js';

/**
 * Fetch a page of notifications for the authenticated user, newest first.
 * The `_id` tiebreaker keeps the order stable when timestamps collide.
 */
export const getUserNotifications = async (
  userId: string,
  page = 1,
  limit = 20
) => {
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ userId }),
  ]);

  return { notifications, ...paginationMeta(total, page, limit) };
};

/**
 * Create a new notification for a user.
 *
 * System callers (order lifecycle, lockout warnings) use this directly:
 * notifications are a best-effort side effect and must never be blocked. The
 * exposed `POST /notifications` route uses `createUserNotification` instead,
 * which enforces the per-account demo cap.
 */
const insertNotification = async (
  userId: string,
  data: Pick<INotification, 'title' | 'message' | 'type'>,
  session: ClientSession | null
) => {
  const notification = new Notification({ ...data, userId });
  await notification.save({ session });
  return notification.toObject();
};

export const createNotification = async (
  userId: string,
  data: Pick<INotification, 'title' | 'message' | 'type'>
) => {
  return insertNotification(userId, data, null);
};

/**
 * User-facing notification create. The cap count and insert share one
 * per-account lock so concurrent requests cannot both pass the cap (M-16).
 */
export const createUserNotification = async (
  userId: string,
  data: Pick<INotification, 'title' | 'message' | 'type'>
) => {
  return withDemoCapLock(`notifications:${userId}`, async (session) => {
    const count = await Notification.countDocuments({ userId }).session(session);
    assertWithinDemoLimit(
      count,
      DEMO_LIMITS.notificationsPerUser,
      notificationLimitMessage()
    );
    return insertNotification(userId, data, session);
  });
};

/**
 * Mark a single notification as read. Validates ownership.
 */
export const markNotificationRead = async (userId: string, id: string) => {
  const existing = await Notification.findOne({ _id: id, userId });
  if (!existing) throw new AppError('Notification not found or access denied', 404);

  const updated = await Notification.findByIdAndUpdate(
    id,
    { isRead: true },
    { returnDocument: 'after' }
  ).lean();

  return updated;
};

/**
 * Mark all notifications as read for the user.
 */
export const markAllNotificationsRead = async (userId: string) => {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
  return { message: 'All notifications marked as read' };
};

/**
 * Delete a notification. Validates ownership.
 */
export const deleteNotification = async (userId: string, id: string) => {
  const existing = await Notification.findOne({ _id: id, userId });
  if (!existing) throw new AppError('Notification not found or access denied', 404);

  await Notification.findByIdAndDelete(id);
  return { message: 'Notification deleted successfully' };
};
