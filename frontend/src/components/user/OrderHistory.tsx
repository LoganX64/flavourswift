import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SearchIcon, ShoppingBagIcon } from 'lucide-react';
import type { Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CancelOrderDialog } from '@/components/user/orders/CancelOrderDialog';
import { CustomerOrderCard } from '@/components/user/orders/CustomerOrderCard';
import { OrderDetailsDialog } from '@/components/user/orders/OrderDetailsDialog';
import { useCustomerOrders } from '@/hooks/useCustomerOrders';
import {
  CUSTOMER_ACTIVE_ORDER_STATUSES,
  CUSTOMER_CLOSED_ORDER_STATUSES,
  getOrderRestaurantName,
} from '@/utils/order-status';

type OrderFilter = 'All' | 'Active' | 'Delivered' | 'Cancelled';

export function OrderHistory() {
  const navigate = useNavigate();
  const {
    orders,
    isLoading,
    error,
    cancellingId,
    reorderingId,
    retry,
    cancelOrder,
    reorder,
  } = useCustomerOrders();

  const [filter, setFilter] = useState<OrderFilter>('All');
  const [search, setSearch] = useState('');
  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesTab =
        filter === 'All'
          ? true
          : filter === 'Active'
            ? CUSTOMER_ACTIVE_ORDER_STATUSES.includes(order.status)
            : filter === 'Delivered'
              ? order.status === 'delivered'
              : CUSTOMER_CLOSED_ORDER_STATUSES.includes(order.status);

      if (!matchesTab) return false;
      if (!query) return true;

      return (
        getOrderRestaurantName(order).toLowerCase().includes(query) ||
        order._id.toLowerCase().includes(query)
      );
    });
  }, [filter, orders, search]);

  const detailsOrder = detailsOrderId
    ? orders.find((order) => order._id === detailsOrderId) ?? null
    : null;

  const handleReorder = async (order: Order) => {
    const result = await reorder(order);
    if (result.addedCount > 0) {
      navigate('/cart');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await cancelOrder(cancelTarget._id);
    setCancelTarget(null);
  };

  return (
    <Card className="w-full rounded-2xl shadow-sm">
      <CardHeader>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <CardTitle className="text-2xl font-bold">Order History</CardTitle>
            <CardDescription>Track and manage your previous orders</CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <SearchIcon className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search orders…"
                className="w-full pl-8 sm:w-[200px] lg:w-[260px]"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button variant="outline" asChild>
              <Link to="/orders">View all orders</Link>
            </Button>
          </div>
        </div>
        <div className="mt-4">
          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(value as OrderFilter)}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 lg:w-[420px]">
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value="Active">Active</TabsTrigger>
              <TabsTrigger value="Delivered">Delivered</TabsTrigger>
              <TabsTrigger value="Cancelled">Cancelled</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent>
        {error && orders.length > 0 ? (
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-destructive">{error}</span>
            <Button variant="outline" size="sm" onClick={() => void retry()}>
              Retry
            </Button>
          </div>
        ) : null}

        {isLoading && orders.length === 0 ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        ) : error && orders.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="font-semibold text-destructive">{error}</p>
            <Button onClick={() => void retry()}>Try again</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center text-muted-foreground">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted">
              <ShoppingBagIcon className="size-8" />
            </div>
            <div>
              <p className="font-medium">
                {orders.length === 0 ? 'No orders yet' : 'No orders found'}
              </p>
              <p className="mt-1 text-sm">
                {orders.length === 0
                  ? 'Your order history will appear here once you place an order.'
                  : 'Try a different tab or clear your search.'}
              </p>
            </div>
            {orders.length === 0 ? (
              <Button asChild>
                <Link to="/restaurants">Browse restaurants</Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setFilter('All');
                  setSearch('');
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((order) => (
              <CustomerOrderCard
                key={order._id}
                order={order}
                onViewDetails={(selected) => setDetailsOrderId(selected._id)}
                onTrackOrder={(selected) => setDetailsOrderId(selected._id)}
                onCancel={setCancelTarget}
                onReorder={(selected) => void handleReorder(selected)}
                isCancelling={cancellingId === order._id}
                isReordering={reorderingId === order._id}
              />
            ))}
          </div>
        )}
      </CardContent>

      <OrderDetailsDialog
        order={detailsOrder}
        open={Boolean(detailsOrder)}
        onOpenChange={(open) => {
          if (!open) setDetailsOrderId(null);
        }}
        onCancel={(order) => setCancelTarget(order)}
        onReorder={(order) => void handleReorder(order)}
        isCancelling={Boolean(detailsOrder && cancellingId === detailsOrder._id)}
        isReordering={Boolean(detailsOrder && reorderingId === detailsOrder._id)}
      />

      <CancelOrderDialog
        order={cancelTarget}
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onConfirm={() => void handleConfirmCancel()}
        isCancelling={Boolean(cancelTarget && cancellingId === cancelTarget._id)}
      />
    </Card>
  );
}
