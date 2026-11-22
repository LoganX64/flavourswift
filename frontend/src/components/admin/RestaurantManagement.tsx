import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2Icon,
  EyeIcon,
  Loader2Icon,
  PowerIcon,
  SearchIcon,
  StoreIcon,
  XCircleIcon,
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
import {
  RestaurantStatusBadge,
} from '@/components/admin/AdminStatusBadge';
import { ConfirmActionDialog } from '@/components/admin/ConfirmActionDialog';
import { RestaurantDetailDialog } from '@/components/admin/RestaurantDetailDialog';
import { useAdminRestaurants } from '@/hooks/useAdminRestaurants';
import type {
  AdminRestaurant,
  AdminRestaurantFilters,
} from '@/api/admin.api';
import { formatOrderDate } from '@/utils/order-status';
import { getRestaurantStatus } from '@/utils/admin-status';

type RestaurantStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

type ConfirmAction = 'reject' | 'deactivate';

interface ConfirmState {
  action: ConfirmAction;
  restaurant: AdminRestaurant;
}

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{
  value: RestaurantStatusFilter;
  label: string;
}> = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const parsePage = (value: string | null): number => {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
};

const parseStatus = (value: string | null): RestaurantStatusFilter => {
  if (value === 'pending' || value === 'approved' || value === 'rejected') {
    return value;
  }
  return 'all';
};

export function RestaurantManagement() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePage(searchParams.get('page'));
  const status = parseStatus(searchParams.get('status'));
  const search = searchParams.get('search') ?? '';

  const [searchDraft, setSearchDraft] = useState({
    url: search,
    value: search,
  });
  const searchInput =
    searchDraft.url === search ? searchDraft.value : search;
  const [selectedRestaurant, setSelectedRestaurant] =
    useState<AdminRestaurant | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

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

  const filters = useMemo<AdminRestaurantFilters>(() => {
    const next: AdminRestaurantFilters = { page, limit: PAGE_SIZE };

    if (status === 'pending') {
      next.isApproved = false;
      next.isActive = true;
    } else if (status === 'approved') {
      next.isApproved = true;
    } else if (status === 'rejected') {
      next.isApproved = false;
      next.isActive = false;
    }

    if (search.trim()) {
      next.search = search.trim();
    }

    return next;
  }, [page, search, status]);

  const {
    data,
    isLoading,
    error,
    retry,
    pendingId,
    approve,
    reject,
    deactivate,
  } = useAdminRestaurants(filters);

  const hasFilters = status !== 'all' || search.trim().length > 0;

  const handleStatusChange = (value: string) => {
    const nextStatus = parseStatus(value);
    updateParams({
      status: nextStatus === 'all' ? null : nextStatus,
      page: null,
    });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage <= 1 ? null : String(nextPage) });
  };

  const clearFilters = () => {
    setSearchDraft({ url: '', value: '' });
    updateParams({ status: null, search: null, page: null });
  };

  const handleApprove = async (restaurant: AdminRestaurant) => {
    await approve(restaurant._id);
  };

  const handleConfirm = async () => {
    if (!confirmState) return;

    setIsConfirming(true);
    const success =
      confirmState.action === 'reject'
        ? await reject(confirmState.restaurant._id)
        : await deactivate(confirmState.restaurant._id);
    setIsConfirming(false);

    if (success) {
      setConfirmState(null);
    }
  };

  const renderActions = (restaurant: AdminRestaurant) => {
    const restaurantStatus = getRestaurantStatus(restaurant);
    const isBusy = pendingId === restaurant._id;

    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setSelectedRestaurant(restaurant)}
          aria-label={`View ${restaurant.name}`}
        >
          <EyeIcon className="size-4" />
        </Button>

        {restaurantStatus === 'pending' ? (
          <>
            <Button
              size="sm"
              className="gap-1.5"
              disabled={isBusy}
              onClick={() => void handleApprove(restaurant)}
            >
              {isBusy ? (
                <Loader2Icon className="size-3.5 animate-spin" />
              ) : (
                <CheckCircle2Icon className="size-3.5" />
              )}
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-destructive hover:text-destructive"
              disabled={isBusy}
              onClick={() =>
                setConfirmState({ action: 'reject', restaurant })
              }
            >
              <XCircleIcon className="size-3.5" />
              Reject
            </Button>
          </>
        ) : null}

        {restaurantStatus === 'rejected' ? (
          <Button
            size="sm"
            className="gap-1.5"
            disabled={isBusy}
            onClick={() => void handleApprove(restaurant)}
          >
            {isBusy ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <CheckCircle2Icon className="size-3.5" />
            )}
            Approve
          </Button>
        ) : null}

        {restaurantStatus === 'approved' ? (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={isBusy}
            onClick={() =>
              setConfirmState({ action: 'deactivate', restaurant })
            }
          >
            {isBusy ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <PowerIcon className="size-3.5" />
            )}
            Deactivate
          </Button>
        ) : null}

        {restaurantStatus === 'inactive' ? (
          <Button
            size="sm"
            className="gap-1.5"
            disabled={isBusy}
            onClick={() => void handleApprove(restaurant)}
          >
            {isBusy ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <CheckCircle2Icon className="size-3.5" />
            )}
            Activate
          </Button>
        ) : null}
      </div>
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
        <Card className="border shadow-none">
          <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-sm font-bold">
                Restaurant directory
              </CardTitle>
              <CardDescription className="text-xs">
                {data
                  ? `${data.total} restaurant${data.total === 1 ? '' : 's'} found`
                  : 'Loading restaurant registrations…'}
              </CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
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
                  className="h-9 w-full pl-9 sm:w-64"
                  aria-label="Search restaurants"
                />
              </div>
              <Select value={status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-9 w-full sm:w-40" aria-label="Filter by status">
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
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : data && data.restaurants.length === 0 ? (
              <AdminEmptyState
                icon={StoreIcon}
                title={
                  hasFilters
                    ? 'No restaurants match your filters'
                    : 'No restaurants registered yet'
                }
                description={
                  hasFilters
                    ? 'Try a different search term or status filter.'
                    : 'New restaurant registrations will appear here for review.'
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
                      <TableHead className="px-4 py-3">Restaurant</TableHead>
                      <TableHead className="hidden md:table-cell">Owner</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden lg:table-cell">Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.restaurants.map((restaurant) => (
                      <TableRow key={restaurant._id} className="text-xs">
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="font-semibold">{restaurant.name}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {restaurant.city}
                              {restaurant.state ? `, ${restaurant.state}` : ''}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {restaurant.ownerId?.name ?? 'Unknown owner'}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {restaurant.ownerId?.email ?? 'No email available'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <RestaurantStatusBadge restaurant={restaurant} />
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                          {formatOrderDate(restaurant.createdAt)}
                        </TableCell>
                        <TableCell className="py-2 text-right">
                          {renderActions(restaurant)}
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
          confirmState?.action === 'reject'
            ? 'Reject this restaurant?'
            : 'Deactivate this restaurant?'
        }
        description={
          confirmState?.action === 'reject'
            ? `${confirmState.restaurant.name} will be marked rejected and hidden from customers. You can approve it again later.`
            : `${confirmState?.restaurant.name ?? 'This restaurant'} will be hidden from customers until it is activated again.`
        }
        confirmLabel={
          confirmState?.action === 'reject' ? 'Reject restaurant' : 'Deactivate'
        }
        onConfirm={() => void handleConfirm()}
        isLoading={isConfirming}
        destructive
      />
    </div>
  );
}
