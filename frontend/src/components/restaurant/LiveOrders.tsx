import { useState } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  LayoutGroup,
} from "framer-motion";
import {
  CheckIcon,
  ChefHatIcon,
  InboxIcon,
  Loader2,
  MapPinIcon,
  PackageCheckIcon,
  PhoneIcon,
  RefreshCwIcon,
  XIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RejectOrderDialog } from "@/components/restaurant/RejectOrderDialog";
import { OrdersSyncBanner } from "@/components/restaurant/OrdersSyncBanner";
import { useRestaurantOrders } from "@/hooks/useRestaurantOrders";
import type { Order, OrderStatus } from "@/api/restaurant.api";
import {
  formatCurrency,
  formatOrderId,
  formatRelativeTime,
  getCustomerName,
  getCustomerPhone,
} from "@/utils/order-status";

const columns: Array<{
  status: Extract<
    OrderStatus,
    "placed" | "accepted" | "preparing" | "out_for_delivery"
  >;
  title: string;
  description: string;
}> = [
  { status: "placed", title: "New", description: "Awaiting acceptance" },
  { status: "accepted", title: "Accepted", description: "Ready to start" },
  { status: "preparing", title: "Preparing", description: "In the kitchen" },
  {
    status: "out_for_delivery",
    title: "Ready",
    description: "Awaiting handoff",
  },
];

export function LiveOrders() {
  const {
    orders,
    total,
    isLoading,
    pendingOrderId,
    pollError,
    isReconnecting,
    isPollingPaused,
    refresh,
    retryPolling,
    accept,
    reject,
    updateStatus,
  } = useRestaurantOrders({
    query: { group: "live", limit: 50 },
  });
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const handleReject = async (payload: { reason: string; note?: string }) => {
    if (!rejectTarget) return;

    setIsRejecting(true);
    const success = await reject(rejectTarget._id, payload);
    setIsRejecting(false);

    if (success) {
      setRejectTarget(null);
    }
  };

  const renderActions = (order: Order) => {
    const isPending = pendingOrderId === order._id;
    const isBusy = pendingOrderId !== null;

    if (order.status === "placed") {
      return (
        <div className="flex gap-2">
          <Button
            size="sm"
            className="flex-1 gap-1.5"
            onClick={() => void accept(order._id)}
            disabled={isBusy}
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <CheckIcon className="size-3.5" />
            )}
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-destructive hover:text-destructive"
            onClick={() => setRejectTarget(order)}
            disabled={isBusy}
          >
            <XIcon className="size-3.5" />
            Reject
          </Button>
        </div>
      );
    }

    if (order.status === "accepted") {
      return (
        <Button
          size="sm"
          className="w-full gap-1.5"
          onClick={() => void updateStatus(order._id, "preparing")}
          disabled={isBusy}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ChefHatIcon className="size-3.5" />
          )}
          Start Preparing
        </Button>
      );
    }

    if (order.status === "preparing") {
      return (
        <Button
          size="sm"
          className="w-full gap-1.5"
          onClick={() => void updateStatus(order._id, "out_for_delivery")}
          disabled={isBusy}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <PackageCheckIcon className="size-3.5" />
          )}
          Mark Handed Off
        </Button>
      );
    }

    if (order.status === "out_for_delivery") {
      return (
        <Button
          size="sm"
          className="w-full gap-1.5"
          onClick={() => void updateStatus(order._id, "delivered")}
          disabled={isBusy}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CheckIcon className="size-3.5" />
          )}
          Mark Delivered
        </Button>
      );
    }

    return null;
  };

  const OrderCard = ({ order }: { order: Order }) => (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold tracking-wide">
              {formatOrderId(order._id)}
            </p>
            <p className="truncate text-sm font-semibold">
              {getCustomerName(order)}
            </p>
            {getCustomerPhone(order) && (
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <PhoneIcon className="size-3" />
                {getCustomerPhone(order)}
              </p>
            )}
          </div>
          <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
            {formatRelativeTime(order.createdAt)}
          </span>
        </div>

        <div className="flex flex-col gap-1 border-t pt-3">
          {order.items.map((item, index) => (
            <div
              key={`${item.menuItemId}-${index}`}
              className="flex items-start justify-between gap-2 text-xs"
            >
              <span className="min-w-0">
                <span className="font-semibold">{item.quantity}x</span>{" "}
                <span className="text-foreground/80">{item.name}</span>
              </span>
              <span className="whitespace-nowrap text-muted-foreground">
                {formatCurrency(item.priceAtOrder * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t pt-2 text-sm font-bold">
          <span>Total</span>
          <span>{formatCurrency(order.totalAmount)}</span>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
          <MapPinIcon className="mt-0.5 size-3 shrink-0" />
          <span>
            {order.addressSnapshot.addressLine}, {order.addressSnapshot.city}{" "}
            {order.addressSnapshot.pincode}
          </span>
        </p>

        {renderActions(order)}
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Skeleton className="h-7 w-40" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => (
            <div key={column.status} className="flex flex-col gap-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Orders</h1>
          <p className="text-sm text-muted-foreground">
            Orders refresh automatically every 30 seconds.
            {total > orders.length
              ? ` Showing the latest ${orders.length} of ${total} active orders.`
              : ""}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-fit gap-2"
          onClick={() => void refresh({ silent: true })}
        >
          <RefreshCwIcon className="size-3.5" />
          Refresh
        </Button>
      </div>

      <OrdersSyncBanner
        isReconnecting={isReconnecting}
        isPollingPaused={isPollingPaused}
        message={pollError}
        onRetry={retryPolling}
      />

      <LayoutGroup>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => {
            const columnOrders = orders.filter(
              (order) => order.status === column.status,
            );

            return (
              <div key={column.status} className="flex flex-col gap-3">
                <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
                  <div>
                    <p className="text-sm font-bold">{column.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {column.description}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs font-bold">
                    {columnOrders.length}
                  </Badge>
                </div>

                {columnOrders.length === 0 ? (
                  <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/10 p-6 text-center">
                    <InboxIcon className="size-6 text-muted-foreground/50" />
                    <p className="text-xs font-medium text-muted-foreground">
                      No {column.title.toLowerCase()} orders
                    </p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout" initial={false}>
                    {columnOrders.map((order) => (
                      <motion.div
                        key={order._id}
                        layoutId={`restaurant-order-${order._id}`}
                        layout="position"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{
                          layout: {
                            type: "spring",
                            stiffness: 420,
                            damping: 36,
                            duration: shouldReduceMotion ? 0 : undefined,
                          },
                          opacity: {
                            duration: shouldReduceMotion ? 0 : 0.18,
                            ease: "easeOut",
                          },
                          scale: {
                            duration: shouldReduceMotion ? 0 : 0.18,
                            ease: "easeOut",
                          },
                        }}
                        className="will-change-transform"
                      >
                        <OrderCard order={order} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>
            );
          })}
        </div>
      </LayoutGroup>

      <RejectOrderDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        orderId={rejectTarget?._id}
        isSubmitting={isRejecting}
        onConfirm={handleReject}
      />
    </div>
  );
}
