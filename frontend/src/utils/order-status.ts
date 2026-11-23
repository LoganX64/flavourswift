import type { Order, OrderStatus } from '@/api/restaurant.api';

/**
 * The backend stores lowercase statuses. The dashboard displays the
 * human-readable labels expected by the product spec.
 */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  created: 'UNPAID',
  placed: 'PENDING',
  accepted: 'ACCEPTED',
  preparing: 'PREPARING',
  out_for_delivery: 'HANDED_OFF',
  delivered: 'DELIVERED',
  rejected: 'REJECTED',
  cancelled: 'CANCELLED',
};

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
];

export const HISTORY_ORDER_STATUSES: OrderStatus[] = [
  'delivered',
  'rejected',
  'cancelled',
];

/**
 * Customer-facing status groups. `created` is an unpaid order that can still
 * be cancelled or resumed at checkout, so it counts as active.
 */
export const CUSTOMER_ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  'created',
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
];

export const CUSTOMER_PAST_ORDER_STATUSES: OrderStatus[] = [
  'delivered',
  'rejected',
  'cancelled',
];

/** Terminal orders that were never delivered. */
export const CUSTOMER_CLOSED_ORDER_STATUSES: OrderStatus[] = [
  'rejected',
  'cancelled',
];

export const CUSTOMER_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  created: 'Awaiting payment',
  placed: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const CUSTOMER_ORDER_TIMELINE: {
  status: OrderStatus;
  label: string;
}[] = [
  { status: 'created', label: 'Created' },
  { status: 'placed', label: 'Placed' },
  { status: 'accepted', label: 'Accepted' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'out_for_delivery', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export const getCustomerOrderStatusLabel = (status: OrderStatus): string =>
  CUSTOMER_ORDER_STATUS_LABELS[status] ?? status.toUpperCase();

export const isCustomerOrderActive = (status: OrderStatus): boolean =>
  CUSTOMER_ACTIVE_ORDER_STATUSES.includes(status);

export const isCustomerOrderPast = (status: OrderStatus): boolean =>
  CUSTOMER_PAST_ORDER_STATUSES.includes(status);

export const canCancelCustomerOrder = (status: OrderStatus): boolean =>
  status === 'created';

export const canReorderCustomerOrder = (status: OrderStatus): boolean =>
  CUSTOMER_PAST_ORDER_STATUSES.includes(status);

export const getCustomerOrderTimelineIndex = (status: OrderStatus): number =>
  CUSTOMER_ORDER_TIMELINE.findIndex((step) => step.status === status);

export interface OrderRestaurantReference {
  restaurantId:
    | string
    | {
        _id?: string;
        name?: string;
        imageUrl?: string | null;
      };
}

export const getOrderRestaurantId = (order: OrderRestaurantReference): string => {
  if (typeof order.restaurantId === 'string') return order.restaurantId;
  return order.restaurantId?._id ?? '';
};

export const getOrderRestaurantName = (order: OrderRestaurantReference): string => {
  if (typeof order.restaurantId === 'string') return 'Restaurant';
  return order.restaurantId?.name?.trim() || 'Restaurant';
};

export const getOrderRestaurantImage = (
  order: OrderRestaurantReference
): string | null => {
  if (typeof order.restaurantId === 'string') return null;
  return order.restaurantId?.imageUrl ?? null;
};

export const getOrderStatusLabel = (status: OrderStatus): string =>
  ORDER_STATUS_LABELS[status] ?? status.toUpperCase();

export const getOrderStatusBadgeClass = (status: OrderStatus): string => {
  switch (status) {
    case 'created':
      return 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400';
    case 'placed':
      return 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400';
    case 'accepted':
      return 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-400';
    case 'preparing':
      return 'bg-violet-500/10 text-violet-700 border-violet-500/20 dark:text-violet-400';
    case 'out_for_delivery':
      return 'bg-cyan-500/10 text-cyan-700 border-cyan-500/20 dark:text-cyan-400';
    case 'delivered':
      return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400';
    case 'rejected':
      return 'bg-destructive/10 text-destructive border-destructive/20';
    case 'cancelled':
      return 'bg-muted text-muted-foreground border-border';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
};

export const getCustomerName = (order: Order): string => {
  if (!order.userId || typeof order.userId === 'string') return 'Guest';
  return order.userId.name || 'Guest';
};

export const getCustomerPhone = (order: Order): string => {
  if (!order.userId || typeof order.userId === 'string') return '';
  return order.userId.phone || '';
};

export const formatOrderId = (id: string): string =>
  `#${id.slice(-6).toUpperCase()}`;

export const formatCurrency = (amount: number): string =>
  `$${amount.toFixed(2)}`;

export const formatOrderDate = (dateString: string): string =>
  new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatRelativeTime = (dateString: string): string => {
  const diffMinutes = Math.floor(
    (Date.now() - new Date(dateString).getTime()) / 60000
  );

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) {
    return `${diffMinutes} min${diffMinutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(diffMinutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;

  return formatOrderDate(dateString);
};
