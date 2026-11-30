import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarDaysIcon,
  EyeIcon,
  InboxIcon,
  MoreHorizontalIcon,
  RotateCwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableColumnToggle,
  DataTableFilters,
  DataTablePagination,
  DataTableSurface,
  DataTableToolbar,
} from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminInlineError,
} from "@/components/admin/AdminFeedback";
import { AdminOrderStatusBadge } from "@/components/admin/AdminStatusBadge";
import { OrderDetailDialog } from "@/components/admin/OrderDetailDialog";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import { useAdminRestaurantOptions } from "@/hooks/useAdminRestaurants";
import type { AdminOrderFilters, AdminOrderStatus } from "@/api/admin.api";
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getOrderStatusLabel,
} from "@/utils/order-status";
import { cn } from "@/lib/utils";

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZES = [10, 20, 50] as const;

type OrderColumn = "restaurant" | "placed";

const ORDER_STATUSES: AdminOrderStatus[] = [
  "placed",
  "accepted",
  "preparing",
  "out_for_delivery",
  "delivered",
  "rejected",
  "cancelled",
];

const parsePage = (value: string | null): number => {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
};

const parseLimit = (value: string | null): number => {
  const limit = Number(value);
  return PAGE_SIZES.includes(limit as (typeof PAGE_SIZES)[number])
    ? limit
    : DEFAULT_PAGE_SIZE;
};

const parseStatus = (value: string | null): AdminOrderStatus | undefined =>
  ORDER_STATUSES.find((status) => status === value);

export function OrderManagement() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePage(searchParams.get("page"));
  const limit = parseLimit(searchParams.get("limit"));
  const status = parseStatus(searchParams.get("status"));
  const restaurantId = searchParams.get("restaurantId") ?? "";
  const search = searchParams.get("search") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  const [searchDraft, setSearchDraft] = useState({
    url: search,
    value: search,
  });
  const searchInput = searchDraft.url === search ? searchDraft.value : search;
  const [visibleColumns, setVisibleColumns] = useState<
    Record<OrderColumn, boolean>
  >({
    restaurant: true,
    placed: true,
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const {
    restaurants,
    isLoading: isLoadingRestaurants,
    error: restaurantOptionsError,
    retry: retryRestaurantOptions,
  } = useAdminRestaurantOptions();

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === "") {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }

          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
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
    const next: AdminOrderFilters = { page, limit };

    if (status) next.status = status;
    if (restaurantId) next.restaurantId = restaurantId;
    if (search.trim()) next.search = search.trim();
    if (from) next.from = from;
    if (to) next.to = to;

    return next;
  }, [from, limit, page, restaurantId, search, status, to]);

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
    setSearchDraft({ url: "", value: "" });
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

  const handlePageSizeChange = (nextLimit: number) => {
    updateParams({
      limit: nextLimit === DEFAULT_PAGE_SIZE ? null : String(nextLimit),
      page: null,
    });
  };

  const toggleColumn = (columnId: string) => {
    setVisibleColumns((current) => ({
      ...current,
      [columnId as OrderColumn]: !current[columnId as OrderColumn],
    }));
  };

  const pageOrderIds = data?.orders.map((order) => order._id) ?? [];
  const allOnPageSelected =
    pageOrderIds.length > 0 && pageOrderIds.every((id) => selectedIds.has(id));
  const someOnPageSelected = pageOrderIds.some((id) => selectedIds.has(id));

  const toggleAllOnPage = (checked: boolean | "indeterminate") => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of pageOrderIds) {
        if (checked === true) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  };

  const toggleRowSelection = (
    orderId: string,
    checked: boolean | "indeterminate",
  ) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked === true) {
        next.add(orderId);
      } else {
        next.delete(orderId);
      }
      return next;
    });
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
        <div className="flex flex-col gap-4">
          {error ? (
            <AdminInlineError message={error} onRetry={retry} />
          ) : null}

          <DataTableToolbar>
            <DataTableFilters>
              <div className="relative w-full sm:w-70">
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
                value={status ?? "all"}
                onValueChange={(value) =>
                  updateParams({
                    status: value === "all" ? null : value,
                    page: null,
                  })
                }
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-40"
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
                value={restaurantId || "all"}
                onValueChange={(value) =>
                  updateParams({
                    restaurantId: value === "all" ? null : value,
                    page: null,
                  })
                }
                disabled={
                  isLoadingRestaurants || Boolean(restaurantOptionsError)
                }
              >
                <SelectTrigger
                  className="h-9 w-full sm:w-48"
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

              {restaurantOptionsError ? (
                <button
                  type="button"
                  onClick={retryRestaurantOptions}
                  className="text-left text-xs font-medium text-destructive underline-offset-4 hover:underline"
                >
                  Couldn't load restaurant filter. Retry
                </button>
              ) : null}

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
                  className="h-9 w-35"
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
                  className="h-9 w-35"
                  aria-label="To date"
                />
              </div>

              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-9 gap-1.5 text-muted-foreground"
                >
                  Reset
                  <XIcon className="size-3.5" />
                </Button>
              ) : null}
            </DataTableFilters>

            <div className="flex items-center gap-2">
              <DataTableColumnToggle
                columns={[
                  {
                    id: "restaurant",
                    label: "Restaurant",
                    visible: visibleColumns.restaurant,
                  },
                  {
                    id: "placed",
                    label: "Placed",
                    visible: visibleColumns.placed,
                  },
                ]}
                onToggle={toggleColumn}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2"
                onClick={retry}
                disabled={isLoading}
              >
                <RotateCwIcon
                  className={cn("size-4", isLoading && "animate-spin")}
                />
                Refresh
              </Button>
            </div>
          </DataTableToolbar>

          {isLoading ? (
            <DataTableSurface>
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            </DataTableSurface>
          ) : data && data.orders.length === 0 ? (
            <DataTableSurface>
              <AdminEmptyState
                icon={InboxIcon}
                title={
                  hasFilters
                    ? "No orders match your filters"
                    : "No paid orders yet"
                }
                description={
                  hasFilters
                    ? "Try a different search, status or date range."
                    : "Orders will appear here as soon as customers check out."
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            </DataTableSurface>
          ) : (
            <>
              <DataTableSurface>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={
                            allOnPageSelected ||
                            (someOnPageSelected && "indeterminate")
                          }
                          onCheckedChange={toggleAllOnPage}
                          aria-label="Select all orders on this page"
                        />
                      </TableHead>
                      <TableHead className="w-27.5">Order</TableHead>
                      <TableHead>Customer</TableHead>
                      {visibleColumns.restaurant ? (
                        <TableHead>Restaurant</TableHead>
                      ) : null}
                      {visibleColumns.placed ? (
                        <TableHead>Placed</TableHead>
                      ) : null}
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.orders.map((order) => (
                      <TableRow
                        key={order._id}
                        data-state={
                          selectedIds.has(order._id) ? "selected" : undefined
                        }
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(order._id)}
                            onCheckedChange={(checked) =>
                              toggleRowSelection(order._id, checked)
                            }
                            aria-label={`Select order ${formatOrderId(order._id)}`}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-sm font-semibold">
                          {formatOrderId(order._id)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">
                              {order.userId?.name ?? "Unknown customer"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {order.userId?.email ?? "No email available"}
                            </span>
                          </div>
                        </TableCell>
                        {visibleColumns.restaurant ? (
                          <TableCell className="text-sm">
                            {order.restaurantId?.name ?? "Unknown restaurant"}
                          </TableCell>
                        ) : null}
                        {visibleColumns.placed ? (
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatOrderDate(order.createdAt)}
                          </TableCell>
                        ) : null}
                        <TableCell className="text-right text-sm font-semibold tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <AdminOrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-muted-foreground"
                                aria-label={`Actions for order ${formatOrderId(order._id)}`}
                              >
                                <MoreHorizontalIcon className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem
                                onSelect={() => openOrder(order)}
                              >
                                <EyeIcon className="size-4" />
                                View details
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableSurface>

              {data && data.total > 0 ? (
                <DataTablePagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  pageSize={limit}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  itemLabel="order"
                  selectedCount={selectedIds.size}
                  disabled={isLoading}
                />
              ) : null}
            </>
          )}
        </div>
      )}

      <OrderDetailDialog order={selectedOrder} onClose={closeOrder} />
    </div>
  );
}
