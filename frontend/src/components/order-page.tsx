import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  PackageSearch,
  RotateCw,
  ShoppingBag,
} from 'lucide-react';
import type { Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CancelOrderDialog } from '@/components/user/orders/CancelOrderDialog';
import { CustomerOrderCard } from '@/components/user/orders/CustomerOrderCard';
import { OrderDetailsDialog } from '@/components/user/orders/OrderDetailsDialog';
import {
  OrderPaymentBanner,
  type PaymentBannerStatus,
} from '@/components/user/orders/OrderPaymentBanner';
import { useCustomerOrders } from '@/hooks/useCustomerOrders';
import { cn } from '@/lib/utils';
import {
  CUSTOMER_ACTIVE_ORDER_STATUSES,
  CUSTOMER_CLOSED_ORDER_STATUSES,
  CUSTOMER_PAST_ORDER_STATUSES,
} from '@/utils/order-status';

type DesktopFilter = 'all' | 'active' | 'delivered' | 'closed';
type MobileTab = 'active' | 'past';

const PAGE_SIZE = 5;

const DESKTOP_FILTERS: { value: DesktopFilter; label: string }[] = [
  { value: 'all', label: 'All Orders' },
  { value: 'active', label: 'Orders in Progress' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'closed', label: 'Cancelled / Rejected' },
];

function OrderCardSkeleton() {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-4">
        <Skeleton className="size-16 shrink-0 rounded-2xl sm:size-20" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3 w-64" />
          <Skeleton className="h-4 w-full max-w-sm" />
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2 border-t border-dashed border-border pt-4">
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
    </div>
  );
}

export function OrderPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    orders,
    isLoading,
    isRefreshing,
    error,
    cancellingId,
    reorderingId,
    refresh,
    retry,
    cancelOrder,
    reorder,
  } = useCustomerOrders();

  const [desktopFilter, setDesktopFilter] = useState<DesktopFilter>('all');
  const [mobileTab, setMobileTab] = useState<MobileTab>('active');
  const [page, setPage] = useState(1);
  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  // Checkout hands the payment outcome over in the URL. Capture it once during
  // the first render so the banner survives the clean-up of those params.
  const [paymentBanner, setPaymentBanner] =
    useState<PaymentBannerStatus | null>(() => {
      const params = new URLSearchParams(window.location.search);
      const paymentId = params.get('payment');
      const status = params.get('status');

      return paymentId && (status === 'success' || status === 'failed')
        ? status
        : null;
    });

  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobileView(event.matches);
      setPage(1);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const paymentId = searchParams.get('payment');
    const status = searchParams.get('status');

    if (!paymentId || (status !== 'success' && status !== 'failed')) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('payment');
    nextParams.delete('status');
    setSearchParams(nextParams, { replace: true });

    if (status === 'success') {
      void refresh();
    }
  }, [refresh, searchParams, setSearchParams]);

  const filteredOrders = useMemo(() => {
    if (isMobileView) {
      const statuses =
        mobileTab === 'active'
          ? CUSTOMER_ACTIVE_ORDER_STATUSES
          : CUSTOMER_PAST_ORDER_STATUSES;
      return orders.filter((order) => statuses.includes(order.status));
    }

    switch (desktopFilter) {
      case 'active':
        return orders.filter((order) =>
          CUSTOMER_ACTIVE_ORDER_STATUSES.includes(order.status)
        );
      case 'delivered':
        return orders.filter((order) => order.status === 'delivered');
      case 'closed':
        return orders.filter((order) =>
          CUSTOMER_CLOSED_ORDER_STATUSES.includes(order.status)
        );
      case 'all':
      default:
        return orders;
    }
  }, [desktopFilter, isMobileView, mobileTab, orders]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [currentPage, totalPages]);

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

  const resetEmptyFilter = () => {
    if (isMobileView) {
      setMobileTab((current) => (current === 'active' ? 'past' : 'active'));
    } else {
      setDesktopFilter('all');
    }
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-black text-foreground md:text-4xl">
              My Orders
            </h1>
            <p className="text-muted-foreground">
              Track, manage and view your order history.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-fit rounded-full font-bold"
            onClick={() => void refresh()}
            disabled={isRefreshing || isLoading}
          >
            <RotateCw
              className={cn('size-4', (isRefreshing || isLoading) && 'animate-spin')}
            />
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>

        {paymentBanner ? (
          <OrderPaymentBanner
            status={paymentBanner}
            onDismiss={() => setPaymentBanner(null)}
          />
        ) : null}

        <div className="mb-6 flex rounded-xl bg-muted p-1 md:hidden">
          <Button
            variant={mobileTab === 'active' ? 'default' : 'ghost'}
            className={cn(
              'flex-1 rounded-lg font-bold',
              mobileTab === 'active' && 'shadow-sm'
            )}
            onClick={() => {
              setMobileTab('active');
              setPage(1);
            }}
          >
            Active Orders
          </Button>
          <Button
            variant={mobileTab === 'past' ? 'default' : 'ghost'}
            className={cn(
              'flex-1 rounded-lg font-bold',
              mobileTab === 'past' && 'shadow-sm'
            )}
            onClick={() => {
              setMobileTab('past');
              setPage(1);
            }}
          >
            Past Orders
          </Button>
        </div>

        <div className="flex flex-col items-start gap-8 md:flex-row">
          <aside className="sticky top-24 hidden w-64 shrink-0 flex-col md:flex">
            <div className="flex flex-col gap-2 rounded-xl border bg-card p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <Filter className="size-5 text-muted-foreground" />
                Filters
              </h2>

              {DESKTOP_FILTERS.map((filter) => (
                <Button
                  key={filter.value}
                  variant={desktopFilter === filter.value ? 'default' : 'ghost'}
                  className={cn(
                    'w-full justify-start text-sm font-medium',
                    desktopFilter !== filter.value &&
                      'text-muted-foreground hover:bg-muted/50'
                  )}
                  onClick={() => {
                    setDesktopFilter(filter.value);
                    setPage(1);
                  }}
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </aside>

          <div className="flex w-full flex-1 flex-col gap-4 sm:gap-6">
            {error && orders.length > 0 ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium text-destructive">{error}</span>
                <Button variant="outline" size="sm" onClick={() => void retry()}>
                  Retry
                </Button>
              </div>
            ) : null}

            {isLoading && orders.length === 0 ? (
              <>
                <OrderCardSkeleton />
                <OrderCardSkeleton />
                <OrderCardSkeleton />
              </>
            ) : error && orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-destructive/30 bg-destructive/5 p-12 text-center">
                <h2 className="mb-2 text-xl font-bold">Could not load your orders</h2>
                <p className="mb-6 max-w-md text-muted-foreground">{error}</p>
                <Button onClick={() => void retry()}>Try again</Button>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-muted-foreground/30 bg-card p-12 text-center">
                <div className="mb-4 rounded-full bg-muted p-4">
                  {orders.length === 0 ? (
                    <ShoppingBag className="size-10 text-muted-foreground" />
                  ) : (
                    <PackageSearch className="size-10 text-muted-foreground" />
                  )}
                </div>
                <h2 className="mb-2 text-xl font-bold">
                  {orders.length === 0 ? 'No orders yet' : 'No orders found'}
                </h2>
                <p className="mb-6 max-w-md text-muted-foreground">
                  {orders.length === 0
                    ? 'Your order history will appear here once you place an order.'
                    : 'You do not have any orders matching the selected filter.'}
                </p>
                {orders.length === 0 ? (
                  <Button asChild>
                    <Link to="/restaurants">Browse restaurants</Link>
                  </Button>
                ) : (
                  <Button variant="outline" onClick={resetEmptyFilter}>
                    {isMobileView
                      ? mobileTab === 'active'
                        ? 'View past orders'
                        : 'View active orders'
                      : 'Show all orders'}
                  </Button>
                )}
              </div>
            ) : (
              visibleOrders.map((order) => (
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
              ))
            )}

            {filteredOrders.length > 0 && totalPages > 1 ? (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-4 pb-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-xl"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-5" />
                </Button>

                {pageNumbers.map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    variant={currentPage === pageNumber ? 'default' : 'ghost'}
                    size="icon"
                    className="size-10 rounded-xl font-bold"
                    onClick={() => setPage(pageNumber)}
                    aria-label={`Page ${pageNumber}`}
                    aria-current={currentPage === pageNumber ? 'page' : undefined}
                  >
                    {pageNumber}
                  </Button>
                ))}

                <Button
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-xl"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight className="size-5" />
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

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
    </div>
  );
}
