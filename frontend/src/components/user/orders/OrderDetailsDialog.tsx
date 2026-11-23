import { Loader2, MapPin, RotateCcw, StickyNote, XCircle } from 'lucide-react';
import type { Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CustomerOrderStatusBadge } from '@/components/user/orders/CustomerOrderStatusBadge';
import { OrderStatusTimeline } from '@/components/user/orders/OrderStatusTimeline';
import { restaurantPlaceholder } from '@/utils/catalog';
import {
  canCancelCustomerOrder,
  canReorderCustomerOrder,
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getOrderRestaurantImage,
  getOrderRestaurantName,
} from '@/utils/order-status';

interface OrderDetailsDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: (order: Order) => void;
  onReorder: (order: Order) => void;
  isCancelling?: boolean;
  isReordering?: boolean;
}

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
  onCancel,
  onReorder,
  isCancelling = false,
  isReordering = false,
}: OrderDetailsDialogProps) {
  const restaurantName = order ? getOrderRestaurantName(order) : 'Order details';
  const restaurantImage = order
    ? getOrderRestaurantImage(order) || restaurantPlaceholder
    : restaurantPlaceholder;

  return (
    <Dialog open={open && Boolean(order)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {order ? (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3 pr-8">
                <img
                  src={restaurantImage}
                  alt={restaurantName}
                  className="size-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-bold">
                    {restaurantName}
                  </DialogTitle>
                  <DialogDescription className="mt-1 font-mono text-[11px]">
                    {formatOrderId(order._id)} · {formatOrderDate(order.createdAt)}
                  </DialogDescription>
                  <CustomerOrderStatusBadge
                    status={order.status}
                    className="mt-2"
                  />
                </div>
              </div>
            </DialogHeader>

            <div className="flex flex-col gap-5">
              <OrderStatusTimeline order={order} />

              <section>
                <h3 className="mb-2 text-sm font-bold text-foreground">Items</h3>
                <div className="divide-y divide-border rounded-2xl border border-border">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.menuItemId}-${index}`}
                      className="flex items-center justify-between gap-3 p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(item.priceAtOrder)} × {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-foreground">
                        {formatCurrency(item.priceAtOrder * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <section>
                  <h3 className="mb-2 text-sm font-bold text-foreground">
                    Payment breakdown
                  </h3>
                  <div className="flex flex-col gap-2 rounded-2xl border border-border p-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">
                        {formatCurrency(order.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">Delivery fee</span>
                      <span className="font-medium">
                        {order.deliveryFee === 0
                          ? 'Free'
                          : formatCurrency(order.deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">Taxes & fees</span>
                      <span className="font-medium">
                        {formatCurrency(order.taxAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-dashed border-border pt-2 font-bold">
                      <span>Total</span>
                      <span className="text-primary">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <MapPin className="size-4 text-primary" />
                    Delivery details
                  </h3>
                  <div className="rounded-2xl border border-border p-4 text-sm">
                    <p className="font-semibold text-foreground">
                      {order.addressSnapshot.addressLine}
                    </p>
                    <p className="text-muted-foreground">
                      {order.addressSnapshot.city},{' '}
                      {order.addressSnapshot.pincode}
                    </p>
                    {order.deliveryInstructions ? (
                      <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted p-2.5 text-xs text-muted-foreground">
                        <StickyNote className="mt-0.5 size-3.5 shrink-0" />
                        <span>{order.deliveryInstructions}</span>
                      </div>
                    ) : null}
                  </div>
                </section>
              </div>

              <section>
                <h3 className="mb-2 text-sm font-bold text-foreground">
                  Order information
                </h3>
                <div className="flex flex-col gap-1 rounded-2xl border border-border p-4 text-xs text-muted-foreground">
                  <p>
                    <span className="font-semibold text-foreground">
                      Order ID:
                    </span>{' '}
                    <span className="break-all font-mono">{order._id}</span>
                  </p>
                  <p>
                    <span className="font-semibold text-foreground">Placed:</span>{' '}
                    {formatOrderDate(order.createdAt)}
                  </p>
                  <p>
                    <span className="font-semibold text-foreground">
                      Last updated:
                    </span>{' '}
                    {formatOrderDate(order.updatedAt)}
                  </p>
                  {order.paymentId ? (
                    <p>
                      <span className="font-semibold text-foreground">
                        Payment ID:
                      </span>{' '}
                      <span className="break-all font-mono">{order.paymentId}</span>
                    </p>
                  ) : null}
                </div>
              </section>
            </div>

            <DialogFooter className="gap-2 sm:justify-end">
              {canCancelCustomerOrder(order.status) ? (
                <Button
                  variant="outline"
                  className="border-destructive/30 font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    onCancel(order);
                    onOpenChange(false);
                  }}
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <XCircle className="size-4" />
                  )}
                  Cancel order
                </Button>
              ) : null}

              {canReorderCustomerOrder(order.status) ? (
                <Button
                  variant="outline"
                  className="border-primary/20 font-bold text-primary hover:bg-primary/5"
                  onClick={() => {
                    onReorder(order);
                    onOpenChange(false);
                  }}
                  disabled={isReordering}
                >
                  {isReordering ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <RotateCcw className="size-4" />
                  )}
                  Reorder
                </Button>
              ) : null}

              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
