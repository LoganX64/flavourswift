import { useState } from 'react';
import { toast } from 'sonner';
import {
  approveAdminRestaurant,
  deactivateAdminRestaurant,
  getAdminRestaurants,
  rejectAdminRestaurant,
  type AdminRestaurant,
  type AdminRestaurantFilters,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';
import { useAdminQuery } from '@/hooks/useAdminQuery';

const fetchAdminRestaurants = (
  filters: AdminRestaurantFilters,
  signal: AbortSignal
) => getAdminRestaurants(filters, { signal });

/**
 * Owns the paginated restaurant list, filter-aware reloads and admin
 * approve/reject/deactivate mutations. Load errors are exposed for inline
 * rendering; only mutation outcomes toast.
 */
export function useAdminRestaurants(filters: AdminRestaurantFilters = {}) {
  const { data, isLoading, error, retry, refresh } = useAdminQuery(
    filters,
    fetchAdminRestaurants,
    'Failed to load restaurants'
  );
  const [pendingId, setPendingId] = useState<string | null>(null);

  const runAction = async (
    id: string,
    action: (restaurantId: string) => Promise<AdminRestaurant>,
    successMessage: string
  ) => {
    if (pendingId) return false;

    setPendingId(id);

    try {
      await action(id);
      toast.success(successMessage);
      refresh();
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Restaurant action failed'));
      return false;
    } finally {
      setPendingId(null);
    }
  };

  const approve = (id: string) =>
    runAction(id, approveAdminRestaurant, 'Restaurant approved');

  const reject = (id: string) =>
    runAction(id, rejectAdminRestaurant, 'Restaurant rejected');

  const deactivate = (id: string) =>
    runAction(id, deactivateAdminRestaurant, 'Restaurant deactivated');

  return {
    data,
    isLoading,
    error,
    retry,
    refresh,
    pendingId,
    approve,
    reject,
    deactivate,
  };
}

/**
 * Loads up to 100 restaurants for the order-management restaurant filter.
 * Failures are returned for inline rendering instead of toasting.
 */
export function useAdminRestaurantOptions() {
  const { data, isLoading, error, retry } = useAdminQuery(
    { page: 1, limit: 100 },
    fetchAdminRestaurants,
    'Failed to load restaurant options'
  );

  return {
    restaurants: data?.restaurants ?? [],
    isLoading,
    error,
    retry,
  };
}
