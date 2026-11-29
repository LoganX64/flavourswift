import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  acceptOrder,
  getRestaurantOrders,
  rejectOrder,
  updateOrderStatus,
  type Order,
  type OrderStatus,
  type OrderStatusUpdate,
  type OwnerOrderGroup,
  type OwnerOrderStatus,
} from '@/api/restaurant.api';
import { getApiErrorMessage } from '@/utils/api-error';

export interface UseRestaurantOrdersQuery {
  group?: OwnerOrderGroup;
  status?: OwnerOrderStatus;
  search?: string;
  page?: number;
  limit?: number;
}

interface UseRestaurantOrdersOptions {
  polling?: boolean;
  pollInterval?: number;
  query?: UseRestaurantOrdersQuery;
}

interface RejectPayload {
  reason: string;
  note?: string;
}

/**
 * Owns one page of the restaurant order list, polling and mutations.
 * The server applies the status group, search and pagination, so each screen
 * only downloads the rows it renders. Mutations are optimistic and roll back
 * when the API rejects them.
 */
export function useRestaurantOrders({
  polling = true,
  pollInterval = 30000,
  query,
}: UseRestaurantOrdersOptions = {}) {
  const {
    group = 'all',
    status,
    search,
    page = 1,
    limit = 20,
  } = query ?? {};

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const ordersRef = useRef<Order[]>([]);
  const requestId = useRef(0);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const load = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      const id = requestId.current + 1;
      requestId.current = id;

      try {
        const data = await getRestaurantOrders({
          group,
          status,
          search,
          page,
          limit,
        });
        if (id !== requestId.current) return;

        setOrders(data.orders);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      } catch (error) {
        if (id !== requestId.current) return;
        toast.error(getApiErrorMessage(error, 'Failed to load orders'));
      } finally {
        if (id === requestId.current && !silent) setIsLoading(false);
      }
    },
    [group, status, search, page, limit]
  );

  const refresh = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setIsLoading(true);
      await load({ silent });
    },
    [load]
  );

  useEffect(() => {
    void (async () => {
      await load();
    })();

    if (!polling) return;

    const interval = window.setInterval(() => {
      void load({ silent: true });
    }, pollInterval);

    return () => window.clearInterval(interval);
  }, [load, polling, pollInterval]);

  const runAction = async (
    orderId: string,
    action: () => Promise<Order>,
    optimisticStatus: OrderStatus,
    successMessage: string
  ) => {
    if (pendingOrderId) return false;

    const previousOrders = ordersRef.current;
    setPendingOrderId(orderId);
    setOrders((current) =>
      current.map((order) =>
        order._id === orderId ? { ...order, status: optimisticStatus } : order
      )
    );

    try {
      const updated = await action();
      setOrders((current) =>
        current.map((order) => (order._id === orderId ? updated : order))
      );
      toast.success(successMessage);
      return true;
    } catch (error) {
      setOrders(previousOrders);
      toast.error(getApiErrorMessage(error, 'Action failed'));
      return false;
    } finally {
      setPendingOrderId(null);
    }
  };

  const accept = (orderId: string) =>
    runAction(orderId, () => acceptOrder(orderId), 'accepted', 'Order accepted');

  const reject = (orderId: string, payload: RejectPayload) =>
    runAction(
      orderId,
      () => rejectOrder(orderId, payload),
      'rejected',
      'Order rejected'
    );

  const updateStatus = (orderId: string, status: OrderStatusUpdate) => {
    const successMessages: Record<OrderStatusUpdate, string> = {
      preparing: 'Order moved to preparing',
      out_for_delivery: 'Order handed off',
      delivered: 'Order marked delivered',
    };

    return runAction(
      orderId,
      () => updateOrderStatus(orderId, status),
      status,
      successMessages[status]
    );
  };

  return {
    orders,
    total,
    page,
    totalPages,
    isLoading,
    pendingOrderId,
    refresh,
    accept,
    reject,
    updateStatus,
  };
}
