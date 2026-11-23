import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/apiClient';
import { orderApi, type Order } from '@/api/order.api';
import { useReorder } from '@/hooks/useReorder';
import { getApiErrorMessage } from '@/utils/api-error';
import { isCustomerOrderActive } from '@/utils/order-status';

const ACTIVE_ORDER_POLL_INTERVAL_MS = 25_000;

interface UseCustomerOrdersOptions {
  /** Skip loading entirely (for example when the visitor is a guest). */
  enabled?: boolean;
  /** Poll while at least one order is active and the page is visible. */
  poll?: boolean;
}

/**
 * Owns the customer order list, cancellation and reorder actions.
 *
 * Active orders are polled every 25 seconds while the document is visible.
 * Polling pauses in hidden tabs and stops automatically once every order is
 * in a terminal state.
 */
export function useCustomerOrders({
  enabled = true,
  poll = true,
}: UseCustomerOrdersOptions = {}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { reorder, reorderingId } = useReorder();

  const ordersRef = useRef<Order[]>([]);
  const hasLoadedRef = useRef(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  /**
   * Fetches the order list. All state updates happen after the request starts
   * so calling this from an effect never triggers a synchronous cascade.
   */
  const load = useCallback(async () => {
    if (!enabled || inFlightRef.current) return;

    inFlightRef.current = true;

    try {
      const nextOrders = await orderApi.getMyOrders();
      setOrders(nextOrders);
      setError(null);
      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (caught) {
      setError(
        getApiErrorMessage(caught, 'Failed to load your orders. Please try again.')
      );
      setHasLoaded(true);
      if (!hasLoadedRef.current) {
        setOrders([]);
      }
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      // Keep the hook dormant without synchronously resetting state. The
      // values returned below are derived so disabled consumers never see
      // stale data, and re-enabling starts a fresh load.
      hasLoadedRef.current = false;
      return;
    }

    // Start the request outside the effect body; the hook's initial state is
    // already `loading`, so no synchronous cascade is needed.
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void load();
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, load]);

  useEffect(() => {
    if (!enabled || !poll) return;
    if (!orders.some((order) => isCustomerOrderActive(order.status))) return;

    const refreshVisibleOrders = () => {
      if (document.hidden) return;
      void load();
    };

    const timer = window.setInterval(
      refreshVisibleOrders,
      ACTIVE_ORDER_POLL_INTERVAL_MS
    );

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void load();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, load, orders, poll]);

  const refresh = useCallback(() => {
    if (!enabled) return;
    setIsRefreshing(true);
    void load();
  }, [enabled, load]);

  const retry = useCallback(() => {
    if (!enabled) return;
    setIsLoading(true);
    void load();
  }, [enabled, load]);

  const cancelOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      const snapshot = ordersRef.current;

      setCancellingId(orderId);
      setOrders((current) =>
        current.map((order) =>
          order._id === orderId ? { ...order, status: 'cancelled' } : order
        )
      );

      try {
        const result = await orderApi.cancelOrder(orderId);
        const updatedOrders = new Map(
          result.orders.map((order) => [order._id, order])
        );

        setOrders((current) =>
          current.map((order) => updatedOrders.get(order._id) ?? order)
        );

        toast.success(
          result.alreadyCancelled ? 'Order is already cancelled.' : 'Order cancelled.'
        );
        return true;
      } catch (caught) {
        setOrders(snapshot);
        toast.error(
          getApiErrorMessage(caught, 'Failed to cancel the order. Please try again.')
        );

        if (
          caught instanceof ApiError &&
          (caught.status === 409 || caught.status === 404)
        ) {
          void load();
        }

        return false;
      } finally {
        setCancellingId(null);
      }
    },
    [load]
  );

  return {
    orders: enabled ? orders : [],
    isLoading: enabled ? isLoading || !hasLoaded : false,
    isRefreshing: enabled ? isRefreshing : false,
    error: enabled ? error : null,
    cancellingId,
    reorderingId,
    refresh,
    retry,
    cancelOrder,
    reorder,
  };
}
