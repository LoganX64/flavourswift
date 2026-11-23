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
import { Card, CardContent } from '@/components/ui/card';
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
    <Card className="overflow-hidden rounded-3xl border-border shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <img
              src={restaurantImage}
              alt={restaurantName}
              className="size-16 shrink-0 rounded-2xl object-cover shadow-sm sm:size-20"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold text-foreground sm:text-xl">
                  {restaurantName}
                </h2>
                <CustomerOrderStatusBadge status={order.status} />
              </div>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                {formatOrderId(order._id)} · {formatOrderDate(order.createdAt)}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {itemSummary || 'No items recorded for this order.'}
              </p>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Total
            </p>
            <p className="text-xl font-black text-primary">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
        </div>

        {order.status === 'rejected' &&
        (order.rejectionReason || order.rejectionNote) ? (
          <div className="mt-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
            <p className="font-bold">
              Rejected: {order.rejectionReason || 'No reason provided'}
            </p>
            {order.rejectionNote ? (
              <p className="mt-1 text-destructive/80">{order.rejectionNote}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-2 border-t border-dashed border-border pt-4 sm:flex-row sm:justify-end">
          {canCancel ? (
            <>
              <Button asChild className="rounded-full px-6 font-bold">
                <Link to="/checkout">Complete payment</Link>
              </Button>
              <Button
                variant="outline"
                className="rounded-full border-destructive/30 px-6 font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onCancel(order)}
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <XCircle className="size-4" />
                )}
                Cancel order
              </Button>
            </>
          ) : null}

          {isInProgress ? (
            <>
              <Button
                className="rounded-full px-6 font-bold"
                onClick={() => onTrackOrder(order)}
              >
                <Truck className="size-4" />
                Track order
              </Button>
              <Button
                variant="outline"
                className="rounded-full px-6 font-bold"
                onClick={() => onViewDetails(order)}
              >
                <Eye className="size-4" />
                View details
              </Button>
            </>
          ) : null}

          {canReorder ? (
            <>
              <Button
                variant="outline"
                className="rounded-full border-primary/20 px-6 font-bold text-primary hover:bg-primary/5"
                onClick={() => onReorder(order)}
                disabled={isReordering}
              >
                {isReordering ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RotateCcw className="size-4" />
                )}
                Reorder
              </Button>
              <Button
                variant="secondary"
                className="rounded-full px-6 font-bold"
                onClick={() => onViewDetails(order)}
              >
                <Eye className="size-4" />
                View details
              </Button>
            </>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
