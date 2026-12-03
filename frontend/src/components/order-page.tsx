import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Filter,
  PackageSearch,
  RotateCw,
  ShoppingBag,
} from 'lucide-react';
import type { CustomerOrderGroup, Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CancelOrderDialog } from '@/components/user/orders/CancelOrderDialog';
import { CustomerOrderCard } from '@/components/user/orders/CustomerOrderCard';
import { OrderDetailsDialog } from '@/components/user/orders/OrderDetailsDialog';
import {
  OrderPaymentBanner,
  type PaymentBannerStatus,
} from '@/components/user/orders/OrderPaymentBanner';
import { OrderPagination } from '@/components/user/orders/OrderPagination';
import { useCustomerOrders } from '@/hooks/useCustomerOrders';
import { cn } from '@/lib/utils';
import {
  MotionItem,
  MotionReveal,
  MotionStagger,
} from '@/components/MotionReveal';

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
    <div className="rounded-2xl bg-card p-5 shadow-sm sm:p-6">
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

  const [desktopFilter, setDesktopFilter] = useState<DesktopFilter>('all');
  const [mobileTab, setMobileTab] = useState<MobileTab>('active');
  const [page, setPage] = useState(1);
  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);
  // Checkout hands the payment outcome over in the URL. Capture it once during
  // the first render from the router's params (not `window.location`) so the
  // banner survives the clean-up of those params and stays router-consistent.
  const [paymentBanner, setPaymentBanner] =
    useState<PaymentBannerStatus | null>(() => {
      const paymentId = searchParams.get('payment');
      const status = searchParams.get('status');

      return paymentId && (status === 'success' || status === 'failed')
        ? status
        : null;
    });

  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(max-width: 767px)').matches
  );

  // The mobile tab and the desktop sidebar express the same status groups, so
  // both collapse into the single `group` query param understood by the API.
  const group: CustomerOrderGroup = isMobileView
    ? mobileTab === 'active'
      ? 'active'
      : 'past'
    : desktopFilter;

  const {
    orders,
    page: currentPage,
    totalPages,
    isLoading,
    isRefreshing,
    isPaging,
    error,
    cancellingId,
    reorderingId,
    refresh,
    retry,
    cancelOrder,
    reorder,
  } = useCustomerOrders({ page, limit: PAGE_SIZE, group });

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

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-7xl px-4 py-8 md:px-8">
        <MotionReveal
          y={16}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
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
        </MotionReveal>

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
            <div className="flex flex-col gap-2 rounded-2xl bg-card p-5 shadow-sm">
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

          <div
            ref={listTopRef}
            className="flex w-full flex-1 scroll-mt-24 flex-col gap-4 sm:gap-6"
          >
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
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl bg-card p-12 text-center shadow-sm">
                <div className="mb-4 rounded-full bg-muted p-4">
                  {group === 'all' ? (
                    <ShoppingBag className="size-10 text-muted-foreground" />
                  ) : (
                    <PackageSearch className="size-10 text-muted-foreground" />
                  )}
                </div>
                <h2 className="mb-2 text-xl font-bold">
                  {group === 'all' ? 'No orders yet' : 'No orders found'}
                </h2>
                <p className="mb-6 max-w-md text-muted-foreground">
                  {group === 'all'
                    ? 'Your order history will appear here once you place an order.'
                    : 'You do not have any orders matching the selected filter.'}
                </p>
                {group === 'all' ? (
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
              <MotionStagger
                key={`${currentPage}:${group}`}
                staggerChildren={0.06}
                amount={0.05}
                className={cn(
                  'flex flex-col gap-4 transition-opacity sm:gap-6',
                  isPaging && 'pointer-events-none opacity-60'
                )}
              >
                {orders.map((order) => (
                  <MotionItem key={order._id} y={16} duration={0.36}>
                    <CustomerOrderCard
                      order={order}
                      onViewDetails={(selected) => setDetailsOrderId(selected._id)}
                      onTrackOrder={(selected) => setDetailsOrderId(selected._id)}
                      onCancel={setCancelTarget}
                      onReorder={(selected) => void handleReorder(selected)}
                      isCancelling={cancellingId === order._id}
                      isReordering={reorderingId === order._id}
                    />
                  </MotionItem>
                ))}
              </MotionStagger>
            )}

            {orders.length > 0 ? (
              <OrderPagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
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
