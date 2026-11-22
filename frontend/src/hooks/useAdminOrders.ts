import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  getAdminOrders,
  type AdminOrder,
  type AdminOrderFilters,
  type AdminOrdersResponse,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';

/**
 * Loads the admin-wide order list for the provided filters and owns the
 * currently selected order for the detail dialog.
 */
export function useAdminOrders(filters: AdminOrderFilters = {}) {
  const filtersKey = JSON.stringify(filters);
  const [data, setData] = useState<AdminOrdersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const parsedFilters = JSON.parse(filtersKey) as AdminOrderFilters;
        const result = await getAdminOrders(parsedFilters);
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = getApiErrorMessage(err, 'Failed to load orders');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [filtersKey, reloadToken]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setReloadToken((token) => token + 1);
  }, []);

  const selectedOrder: AdminOrder | null =
    data?.orders.find((order) => order._id === selectedOrderId) ?? null;

  const openOrder = useCallback((order: AdminOrder) => {
    setSelectedOrderId(order._id);
  }, []);

  const closeOrder = useCallback(() => {
    setSelectedOrderId(null);
  }, []);

  return {
    data,
    isLoading,
    error,
    retry,
    selectedOrder,
    openOrder,
    closeOrder,
  };
}
