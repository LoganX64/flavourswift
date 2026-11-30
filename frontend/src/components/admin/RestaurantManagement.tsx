import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2Icon,
  EyeIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PowerIcon,
  RotateCwIcon,
  SearchIcon,
  StoreIcon,
  XCircleIcon,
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
import { RestaurantStatusBadge } from "@/components/admin/AdminStatusBadge";
import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog";
import { RestaurantDetailDialog } from "@/components/admin/RestaurantDetailDialog";
import { useAdminRestaurants } from "@/hooks/useAdminRestaurants";
import type { AdminRestaurant, AdminRestaurantFilters } from "@/api/admin.api";
import { formatOrderDate } from "@/utils/order-status";
import { getRestaurantStatus } from "@/utils/admin-status";
import { cn } from "@/lib/utils";

type RestaurantStatusFilter = "all" | "pending" | "approved" | "rejected";
type RestaurantColumn = "owner" | "joined";
type ConfirmAction = "reject" | "deactivate";

interface ConfirmState {
  action: ConfirmAction;
  restaurant: AdminRestaurant;
}

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZES = [10, 20, 50] as const;

const STATUS_OPTIONS: Array<{
  value: RestaurantStatusFilter;
  label: string;
}> = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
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

const parseStatus = (value: string | null): RestaurantStatusFilter => {
  if (value === "pending" || value === "approved" || value === "rejected") {
    return value;
  }
  return "all";
};

export function RestaurantManagement() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePage(searchParams.get("page"));
  const limit = parseLimit(searchParams.get("limit"));
  const status = parseStatus(searchParams.get("status"));
  const search = searchParams.get("search") ?? "";

  const [searchDraft, setSearchDraft] = useState({
    url: search,
    value: search,
  });
  const searchInput = searchDraft.url === search ? searchDraft.value : search;
  const [selectedRestaurant, setSelectedRestaurant] =
    useState<AdminRestaurant | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<
    Record<RestaurantColumn, boolean>
  >({
    owner: true,
    joined: true,
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  const filters = useMemo<AdminRestaurantFilters>(() => {
    const next: AdminRestaurantFilters = { page, limit };

    if (status === "pending") {
      next.isApproved = false;
      next.isActive = true;
    } else if (status === "approved") {
      next.isApproved = true;
    } else if (status === "rejected") {
      next.isApproved = false;
      next.isActive = false;
    }

    if (search.trim()) {
      next.search = search.trim();
    }

    return next;
  }, [limit, page, search, status]);

  const {
    data,
    isLoading,
    error,
    retry,
    refresh,
    pendingId,
    approve,
    reject,
    deactivate,
  } = useAdminRestaurants(filters);

  const hasFilters = status !== "all" || search.trim().length > 0;

  const handleStatusChange = (value: string) => {
    const nextStatus = parseStatus(value);
    updateParams({
      status: nextStatus === "all" ? null : nextStatus,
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

  const clearFilters = () => {
    setSearchDraft({ url: "", value: "" });
    updateParams({ status: null, search: null, page: null });
  };

  const handleApprove = async (restaurant: AdminRestaurant) => {
    await approve(restaurant._id);
  };

  const handleConfirm = async () => {
    if (!confirmState) return;

    setIsConfirming(true);
    const success =
      confirmState.action === "reject"
        ? await reject(confirmState.restaurant._id)
        : await deactivate(confirmState.restaurant._id);
    setIsConfirming(false);

    if (success) {
      setConfirmState(null);
    }
  };

  const toggleColumn = (columnId: string) => {
    setVisibleColumns((current) => ({
      ...current,
      [columnId as RestaurantColumn]: !current[columnId as RestaurantColumn],
    }));
  };

  const pageRestaurantIds = data?.restaurants.map((item) => item._id) ?? [];
  const allOnPageSelected =
    pageRestaurantIds.length > 0 &&
    pageRestaurantIds.every((id) => selectedIds.has(id));
  const someOnPageSelected = pageRestaurantIds.some((id) =>
    selectedIds.has(id),
  );

  const toggleAllOnPage = (checked: boolean | "indeterminate") => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of pageRestaurantIds) {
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
    restaurantId: string,
    checked: boolean | "indeterminate",
  ) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked === true) {
        next.add(restaurantId);
      } else {
        next.delete(restaurantId);
      }
      return next;
    });
  };

  const renderActions = (restaurant: AdminRestaurant) => {
    const restaurantStatus = getRestaurantStatus(restaurant);
    const isBusy = pendingId === restaurant._id;
    const canApprove =
      restaurantStatus === "pending" ||
      restaurantStatus === "rejected" ||
      restaurantStatus === "inactive";

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            disabled={isBusy}
            aria-label={`Actions for ${restaurant.name}`}
          >
            {isBusy ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <MoreHorizontalIcon className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={() => setSelectedRestaurant(restaurant)}>
            <EyeIcon className="size-4" />
            View details
          </DropdownMenuItem>

          {canApprove ? (
            <DropdownMenuItem
              disabled={isBusy}
              onSelect={() => void handleApprove(restaurant)}
            >
              <CheckCircle2Icon className="size-4" />
              {restaurantStatus === "inactive" ? "Activate" : "Approve"}
            </DropdownMenuItem>
          ) : null}

          {restaurantStatus === "pending" ? (
            <DropdownMenuItem
              variant="destructive"
              disabled={isBusy}
              onSelect={() => setConfirmState({ action: "reject", restaurant })}
            >
              <XCircleIcon className="size-4" />
              Reject
            </DropdownMenuItem>
          ) : null}

          {restaurantStatus === "approved" ? (
            <DropdownMenuItem
              variant="destructive"
              disabled={isBusy}
              onSelect={() =>
                setConfirmState({ action: "deactivate", restaurant })
              }
            >
              <PowerIcon className="size-4" />
              Deactivate
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Restaurants</h1>
        <p className="text-sm text-muted-foreground">
          Review registrations, approve partners and manage restaurant access.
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
                  placeholder="Search restaurant or owner…"
                  className="h-9 w-full pl-9"
                  aria-label="Search restaurants"
                />
              </div>
              <Select value={status} onValueChange={handleStatusChange}>
                <SelectTrigger
                  className="h-9 w-full sm:w-40"
                  aria-label="Filter by status"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                    id: "owner",
                    label: "Owner",
                    visible: visibleColumns.owner,
                  },
                  {
                    id: "joined",
                    label: "Joined",
                    visible: visibleColumns.joined,
                  },
                ]}
                onToggle={toggleColumn}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2"
                onClick={() => void refresh()}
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
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            </DataTableSurface>
          ) : data && data.restaurants.length === 0 ? (
            <DataTableSurface>
              <AdminEmptyState
                icon={StoreIcon}
                title={
                  hasFilters
                    ? "No restaurants match your filters"
                    : "No restaurants registered yet"
                }
                description={
                  hasFilters
                    ? "Try a different search term or status filter."
                    : "New restaurant registrations will appear here for review."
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
                          aria-label="Select all restaurants on this page"
                        />
                      </TableHead>
                      <TableHead>Restaurant</TableHead>
                      {visibleColumns.owner ? (
                        <TableHead>Owner</TableHead>
                      ) : null}
                      <TableHead>Status</TableHead>
                      {visibleColumns.joined ? (
                        <TableHead>Joined</TableHead>
                      ) : null}
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.restaurants.map((restaurant) => (
                      <TableRow
                        key={restaurant._id}
                        data-state={
                          selectedIds.has(restaurant._id)
                            ? "selected"
                            : undefined
                        }
                      >
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(restaurant._id)}
                            onCheckedChange={(checked) =>
                              toggleRowSelection(restaurant._id, checked)
                            }
                            aria-label={`Select ${restaurant.name}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <StoreIcon className="size-4" />
                            </span>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-sm font-medium">
                                {restaurant.name}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {restaurant.city}
                                {restaurant.state
                                  ? `, ${restaurant.state}`
                                  : ""}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        {visibleColumns.owner ? (
                          <TableCell>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-sm font-medium">
                                {restaurant.ownerId?.name ?? "Unknown owner"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {restaurant.ownerId?.email ??
                                  "No email available"}
                              </span>
                            </div>
                          </TableCell>
                        ) : null}
                        <TableCell>
                          <RestaurantStatusBadge restaurant={restaurant} />
                        </TableCell>
                        {visibleColumns.joined ? (
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            {formatOrderDate(restaurant.createdAt)}
                          </TableCell>
                        ) : null}
                        <TableCell className="text-right">
                          {renderActions(restaurant)}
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
                  itemLabel="restaurant"
                  selectedCount={selectedIds.size}
                  disabled={isLoading}
                />
              ) : null}
            </>
          )}
        </div>
      )}

      <RestaurantDetailDialog
        restaurant={selectedRestaurant}
        onClose={() => setSelectedRestaurant(null)}
      />

      <ConfirmActionDialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open && !isConfirming) setConfirmState(null);
        }}
        title={
          confirmState?.action === "reject"
            ? "Reject this restaurant?"
            : "Deactivate this restaurant?"
        }
        description={
          confirmState?.action === "reject"
            ? `${confirmState.restaurant.name} will be marked rejected and hidden from customers. You can approve it again later.`
            : `${confirmState?.restaurant.name ?? "This restaurant"} will be hidden from customers until it is activated again.`
        }
        confirmLabel={
          confirmState?.action === "reject" ? "Reject restaurant" : "Deactivate"
        }
        onConfirm={() => void handleConfirm()}
        isLoading={isConfirming}
        destructive
      />
    </div>
  );
}
