import { Restaurant } from '../models/Restaurant.js';
import { createNotification } from './notification.service.js';
import { logger } from '../utils/logger.js';

export type OrderNotificationEvent =
  | 'placed'
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'payment_failed';

interface OrderNotificationSource {
  userId?: unknown;
  restaurantId?: unknown;
  rejectionReason?: string;
  rejectionNote?: string;
}

const resolveUserId = (value: unknown): string => {
  if (!value) return '';

  if (typeof value === 'string') return value;

  if (typeof value === 'object' && value !== null && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
};

/**
 * The order may already have a populated restaurant (customer reads) or only
 * an ObjectId (payment/owner transitions). Resolve a display name either way.
 */
const resolveRestaurantName = async (restaurantId: unknown): Promise<string> => {
  if (!restaurantId) return 'the restaurant';

  if (
    typeof restaurantId === 'object' &&
    restaurantId !== null &&
    'name' in restaurantId
  ) {
    const populated = restaurantId as { _id?: unknown; name?: unknown };
    if (typeof populated.name === 'string' && populated.name.trim()) {
      return populated.name.trim();
    }
    return resolveRestaurantName(populated._id);
  }

  try {
    const restaurant = await Restaurant.findById(restaurantId)
      .select('name')
      .lean();
    return restaurant?.name?.trim() || 'the restaurant';
  } catch {
    return 'the restaurant';
  }
};

const formatReason = (reason?: string): string => {
  const trimmed = reason?.trim();
  if (!trimmed) return '';

  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

const buildNotification = (
  event: OrderNotificationEvent,
  restaurantName: string,
  order: OrderNotificationSource
): { title: string; message: string; type: 'success' | 'info' | 'warning' } => {
  switch (event) {
    case 'placed':
      return {
        title: 'Order placed',
        message: `Your order from ${restaurantName} has been placed.`,
        type: 'success',
      };
    case 'accepted':
      return {
        title: 'Order accepted',
        message: `${restaurantName} accepted your order.`,
        type: 'info',
      };
    case 'rejected': {
      const reason = formatReason(order.rejectionReason);
      return {
        title: 'Order rejected',
        message: reason
          ? `${restaurantName} rejected your order: ${reason}`
          : `${restaurantName} rejected your order.`,
        type: 'warning',
      };
    }
    case 'preparing':
      return {
        title: 'Preparing your order',
        message: `${restaurantName} is preparing your order.`,
        type: 'info',
      };
    case 'out_for_delivery':
      return {
        title: 'On the way',
        message: `Your order from ${restaurantName} is on the way.`,
        type: 'info',
      };
    case 'delivered':
      return {
        title: 'Order delivered',
        message: `Your order from ${restaurantName} was delivered. Enjoy!`,
        type: 'success',
      };
    case 'cancelled':
      return {
        title: 'Order cancelled',
        message: `Your unpaid order from ${restaurantName} was cancelled.`,
        type: 'info',
      };
    case 'payment_failed':
      return {
        title: 'Payment failed',
        message:
          'Your payment failed and the order was cancelled. Your cart is still available.',
        type: 'warning',
      };
  }
};

/**
 * Best-effort customer notification for an order lifecycle event.
 *
 * Callers invoke this only after the order/payment transition has committed.
 * Failures are logged and swallowed so notification problems can never roll
 * back an order or change the HTTP response.
 */
export const notifyOrderEvent = async (
  userId: unknown,
  order: OrderNotificationSource,
  event: OrderNotificationEvent
): Promise<void> => {
  try {
    const recipientId = resolveUserId(userId) || resolveUserId(order.userId);
    if (!recipientId) return;

    const restaurantName =
      event === 'payment_failed'
        ? ''
        : await resolveRestaurantName(order.restaurantId);

    const payload = buildNotification(event, restaurantName, order);
    await createNotification(recipientId, payload);
  } catch (error) {
    logger.error('notifications.create_failed', { event, error });
  }
};
