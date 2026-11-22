import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  approveAdminRestaurant,
  deactivateAdminRestaurant,
  getAdminRestaurants,
  rejectAdminRestaurant,
  type AdminRestaurant,
  type AdminRestaurantFilters,
  type AdminRestaurantsResponse,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';

/**
 * Owns the paginated restaurant list, filter-aware reloads and admin
 * approve/reject/deactivate mutations.
 */
export function useAdminRestaurants(filters: AdminRestaurantFilters = {}) {
  const filtersKey = JSON.stringify(filters);
  const [data, setData] = useState<AdminRestaurantsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      try {
        const parsedFilters = JSON.parse(filtersKey) as AdminRestaurantFilters;
        const result = await getAdminRestaurants(parsedFilters);
        setData(result);
        setError(null);
      } catch (err) {
        const message = getApiErrorMessage(err, 'Failed to load restaurants');
        setError(message);
        toast.error(message);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [filtersKey]
  );

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const parsedFilters = JSON.parse(filtersKey) as AdminRestaurantFilters;
        const result = await getAdminRestaurants(parsedFilters);
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = getApiErrorMessage(err, 'Failed to load restaurants');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [filtersKey, reloadToken]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setReloadToken((token) => token + 1);
  }, []);

  const refresh = useCallback(async () => {
    await load({ silent: true });
  }, [load]);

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
      await load({ silent: true });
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
 */
export function useAdminRestaurantOptions() {
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await getAdminRestaurants({ page: 1, limit: 100 });
        if (!cancelled) setRestaurants(result.restaurants);
      } catch (err) {
        if (!cancelled) {
          toast.error(getApiErrorMessage(err, 'Failed to load restaurant options'));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return { restaurants, isLoading };
}
