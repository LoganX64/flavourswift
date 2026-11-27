import { Link } from 'react-router-dom';
import {
  Eye,
  Loader2,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react';
import type { Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import { CustomerOrderStatusBadge } from '@/components/user/orders/CustomerOrderStatusBadge';
import { restaurantPlaceholder } from '@/utils/catalog';
import {
  ACTIVE_ORDER_STATUSES,
  canCancelCustomerOrder,
  canReorderCustomerOrder,
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getOrderRestaurantImage,
  getOrderRestaurantName,
} from '@/utils/order-status';

interface CustomerOrderCardProps {
  order: Order;
  onViewDetails: (order: Order) => void;
  onTrackOrder: (order: Order) => void;
  onCancel: (order: Order) => void;
  onReorder: (order: Order) => void;
  isCancelling?: boolean;
  isReordering?: boolean;
}

export function CustomerOrderCard({
  order,
  onViewDetails,
  onTrackOrder,
  onCancel,
  onReorder,
  isCancelling = false,
  isReordering = false,
}: CustomerOrderCardProps) {
  const restaurantName = getOrderRestaurantName(order);
  const restaurantImage = getOrderRestaurantImage(order) || restaurantPlaceholder;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const itemSummary = order.items
    .map((item) => `${item.quantity}× ${item.name}`)
    .join(', ');
  const isInProgress = ACTIVE_ORDER_STATUSES.includes(order.status);
  const canCancel = canCancelCustomerOrder(order.status);
  const canReorder = canReorderCustomerOrder(order.status);

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={restaurantImage}
            alt={restaurantName}
            className="size-14 shrink-0 rounded-xl object-cover sm:size-16"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-bold text-foreground">
                {restaurantName}
              </h2>
              <CustomerOrderStatusBadge status={order.status} />
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {formatOrderId(order._id)} · {formatOrderDate(order.createdAt)}
            </p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
              {itemSummary || 'No items recorded for this order.'}
              <span className="ml-1 text-xs">
                · {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <p className="text-base font-bold tracking-tight text-primary sm:text-lg">
            {formatCurrency(order.totalAmount)}
          </p>

          {canCancel ? (
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" className="h-8 gap-1.5 rounded-lg px-2.5 font-semibold">
                <Link to="/checkout">Complete payment</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg border-destructive/30 px-2.5 font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onCancel(order)}
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                Cancel order
              </Button>
            </div>
          ) : null}

          {isInProgress ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                className="h-8 gap-1.5 rounded-lg px-2.5 font-semibold"
                onClick={() => onTrackOrder(order)}
              >
                <Truck className="size-3.5" />
                Track order
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg px-2.5 font-semibold"
                onClick={() => onViewDetails(order)}
              >
                <Eye className="size-3.5" />
                View details
              </Button>
            </div>
          ) : null}

          {canReorder ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg border-primary/20 px-2.5 font-semibold text-primary hover:bg-primary/5"
                onClick={() => onReorder(order)}
                disabled={isReordering}
              >
                {isReordering ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="size-3.5" />
                )}
                Reorder
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="h-8 gap-1.5 rounded-lg px-2.5 font-semibold"
                onClick={() => onViewDetails(order)}
              >
                <Eye className="size-3.5" />
                View details
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {order.status === 'rejected' &&
      (order.rejectionReason || order.rejectionNote) ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-2.5 text-xs text-destructive">
          <p className="font-bold">
            Rejected: {order.rejectionReason || 'No reason provided'}
          </p>
          {order.rejectionNote ? (
            <p className="mt-1 text-destructive/80">{order.rejectionNote}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
