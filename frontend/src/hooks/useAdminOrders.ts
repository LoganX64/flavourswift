import { useCallback, useState } from 'react';
import {
  getAdminOrders,
  type AdminOrder,
  type AdminOrderFilters,
} from '@/api/admin.api';
import { useAdminQuery } from '@/hooks/useAdminQuery';

const fetchAdminOrders = (
  filters: AdminOrderFilters,
  signal: AbortSignal
) => getAdminOrders(filters, { signal });

/**
 * Loads the admin-wide order list for the provided filters and owns the
 * currently selected order for the detail dialog. Load errors are exposed for
 * inline rendering; this hook never toasts.
 */
export function useAdminOrders(filters: AdminOrderFilters = {}) {
  const { data, isLoading, error, retry } = useAdminQuery(
    filters,
    fetchAdminOrders,
    'Failed to load orders'
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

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
