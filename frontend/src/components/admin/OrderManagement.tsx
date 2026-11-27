import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarDaysIcon,
  EyeIcon,
  InboxIcon,
  SearchIcon,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AdminEmptyState,
  AdminErrorState,
} from '@/components/admin/AdminFeedback';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { AdminOrderStatusBadge } from '@/components/admin/AdminStatusBadge';
import { OrderDetailDialog } from '@/components/admin/OrderDetailDialog';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { useAdminRestaurantOptions } from '@/hooks/useAdminRestaurants';
import type {
  AdminOrderFilters,
  AdminOrderStatus,
} from '@/api/admin.api';
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getOrderStatusLabel,
} from '@/utils/order-status';

const PAGE_SIZE = 20;

const ORDER_STATUSES: AdminOrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
  'delivered',
  'rejected',
  'cancelled',
];

const parsePage = (value: string | null): number => {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
};

const parseStatus = (value: string | null): AdminOrderStatus | undefined =>
  ORDER_STATUSES.find((status) => status === value);

export function OrderManagement() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePage(searchParams.get('page'));
  const status = parseStatus(searchParams.get('status'));
  const restaurantId = searchParams.get('restaurantId') ?? '';
  const search = searchParams.get('search') ?? '';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';

  const [searchDraft, setSearchDraft] = useState({
    url: search,
    value: search,
  });
  const searchInput =
    searchDraft.url === search ? searchDraft.value : search;
  const { restaurants, isLoading: isLoadingRestaurants } =
    useAdminRestaurantOptions();

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;

    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed || null, page: null });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search, searchInput, updateParams]);

  const filters = useMemo<AdminOrderFilters>(() => {
    const next: AdminOrderFilters = { page, limit: PAGE_SIZE };

    if (status) next.status = status;
    if (restaurantId) next.restaurantId = restaurantId;
    if (search.trim()) next.search = search.trim();
    if (from) next.from = from;
    if (to) next.to = to;

    return next;
  }, [from, page, restaurantId, search, status, to]);

  const {
    data,
    isLoading,
    error,
    retry,
    selectedOrder,
    openOrder,
    closeOrder,
  } = useAdminOrders(filters);

  const hasFilters =
    Boolean(status) ||
    Boolean(restaurantId) ||
    search.trim().length > 0 ||
    Boolean(from) ||
    Boolean(to);

  const clearFilters = () => {
    setSearchDraft({ url: '', value: '' });
    updateParams({
      status: null,
      restaurantId: null,
      search: null,
      from: null,
      to: null,
      page: null,
    });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage <= 1 ? null : String(nextPage) });
  };

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Read-only view of every paid order across the platform.
        </p>
      </div>

      {error && !data ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : (
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-col gap-4 border-b">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-sm font-bold">All orders</CardTitle>
              <CardDescription className="text-xs">
                {data
                  ? `${data.total} order${data.total === 1 ? '' : 's'} found`
                  : 'Loading order activity…'}
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
              <div className="relative min-w-[220px] flex-1">
                <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) =>
                    setSearchDraft({
                      url: search,
                      value: event.target.value,
                    })
                  }
                  placeholder="Search order id, customer or restaurant…"
                  className="h-9 w-full pl-9"
                  aria-label="Search orders"
                />
              </div>

              <Select
                value={status ?? 'all'}
                onValueChange={(value) =>
                  updateParams({
                    status: value === 'all' ? null : value,
                    page: null,
                  })
                }
              >
                <SelectTrigger
                  className="h-9 w-full lg:w-44"
                  aria-label="Filter by order status"
                >
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {ORDER_STATUSES.map((orderStatus) => (
                    <SelectItem key={orderStatus} value={orderStatus}>
                      {getOrderStatusLabel(orderStatus)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={restaurantId || 'all'}
                onValueChange={(value) =>
                  updateParams({
                    restaurantId: value === 'all' ? null : value,
                    page: null,
                  })
                }
                disabled={isLoadingRestaurants}
              >
                <SelectTrigger
                  className="h-9 w-full lg:w-52"
                  aria-label="Filter by restaurant"
                >
                  <SelectValue placeholder="All restaurants" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All restaurants</SelectItem>
                  {restaurants.map((restaurant) => (
                    <SelectItem key={restaurant._id} value={restaurant._id}>
                      {restaurant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <CalendarDaysIcon className="size-4 shrink-0 text-muted-foreground" />
                <Input
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(event) =>
                    updateParams({
                      from: event.target.value || null,
                      page: null,
                    })
                  }
                  className="h-9 w-[145px]"
                  aria-label="From date"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(event) =>
                    updateParams({
                      to: event.target.value || null,
                      page: null,
                    })
                  }
                  className="h-9 w-[145px]"
                  aria-label="To date"
                />
              </div>

              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-muted-foreground"
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : data && data.orders.length === 0 ? (
              <AdminEmptyState
                icon={InboxIcon}
                title={
                  hasFilters
                    ? 'No orders match your filters'
                    : 'No paid orders yet'
                }
                description={
                  hasFilters
                    ? 'Try a different search, status or date range.'
                    : 'Orders will appear here as soon as customers check out.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                      <TableHead className="px-4 py-3">Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Restaurant
                      </TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Placed
                      </TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">View</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.orders.map((order) => (
                      <TableRow key={order._id} className="text-xs">
                        <TableCell className="px-4 py-3 font-mono font-bold">
                          {formatOrderId(order._id)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {order.userId?.name ?? 'Unknown customer'}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {order.userId?.email ?? 'No email available'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {order.restaurantId?.name ?? 'Unknown restaurant'}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                          {formatOrderDate(order.createdAt)}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <AdminOrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => openOrder(order)}
                            aria-label={`View order ${formatOrderId(order._id)}`}
                          >
                            <EyeIcon className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {data && data.total > 0 ? (
                  <AdminPagination
                    page={data.page}
                    totalPages={data.totalPages}
                    total={data.total}
                    onPageChange={handlePageChange}
                    disabled={isLoading}
                  />
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <OrderDetailDialog order={selectedOrder} onClose={closeOrder} />
    </div>
  );
}
