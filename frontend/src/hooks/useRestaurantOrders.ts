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

/** Stop automatic polling after this many consecutive failures. */
const MAX_CONSECUTIVE_POLL_FAILURES = 5;
/** Never wait longer than this between background retries. */
const MAX_POLL_BACKOFF_MS = 5 * 60 * 1000;

type LoadSource = 'initial' | 'manual' | 'poll';

/**
 * Owns one page of the restaurant order list, polling and mutations.
 * The server applies the status group, search and pagination, so each screen
 * only downloads the rows it renders. Mutations are optimistic and roll back
 * when the API rejects them.
 *
 * Background polls are silent: they never toast, retry with exponential
 * backoff, and stop after {@link MAX_CONSECUTIVE_POLL_FAILURES} failures so an
 * outage does not produce a toast every 30 seconds. The inline sync banner
 * reports the state instead, and a manual refresh resets the backoff.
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
  const [pollFailures, setPollFailures] = useState(0);
  const [pollTick, setPollTick] = useState(0);
  const [pollError, setPollError] = useState<string | null>(null);
  const ordersRef = useRef<Order[]>([]);
  const requestId = useRef(0);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const load = useCallback(
    async ({
      silent = false,
      source = 'manual',
    }: {
      silent?: boolean;
      source?: LoadSource;
    } = {}) => {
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
        if (id !== requestId.current) return true;

        setOrders(data.orders);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setPollFailures(0);
        setPollError(null);
        return true;
      } catch (error) {
        if (id !== requestId.current) return false;

        const message = getApiErrorMessage(error, 'Failed to load orders');
        setPollFailures((current) => current + 1);
        setPollError(message);

        if (source === 'poll') {
          // Background failures are reported by the inline banner and the
          // retry schedule; keeping the console entry makes an outage
          // diagnosable without spamming toasts.
          console.warn('[restaurant-orders] Background refresh failed', message);
        } else {
          toast.error(message);
        }

        return false;
      } finally {
        if (id === requestId.current) {
          if (!silent) setIsLoading(false);
          // Restart the poll timer from every completed load. This keeps
          // polling alive after a manual refresh overlaps an in-flight poll
          // and prevents an immediate poll right after a manual refresh.
          setPollTick((tick) => tick + 1);
        }
      }
    },
    [group, status, search, page, limit]
  );

  const refresh = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setIsLoading(true);
      // A manual refresh is a fresh start: clear the outage state so a success
      // immediately restores the normal poll interval.
      setPollFailures(0);
      setPollError(null);
      await load({ silent, source: 'manual' });
    },
    [load]
  );

  const retryPolling = useCallback(() => {
    void refresh({ silent: true });
  }, [refresh]);

  // Initial load, and a fresh load whenever the query changes.
  useEffect(() => {
    let cancelled = false;

    // Start outside the effect body so loading never sets state synchronously
    // during render/commit.
    queueMicrotask(() => {
      if (!cancelled) void load({ source: 'initial' });
    });

    return () => {
      cancelled = true;
    };
  }, [load]);

  // Background polling with exponential backoff. Each failure updates
  // `pollFailures`, which reschedules this effect with a longer delay; after
  // the cap no timer is created until a manual refresh resets the counter.
  useEffect(() => {
    if (!polling || pollFailures >= MAX_CONSECUTIVE_POLL_FAILURES) return;

    const delay =
      pollFailures === 0
        ? pollInterval
        : Math.min(
            pollInterval * 2 ** (pollFailures - 1),
            MAX_POLL_BACKOFF_MS
          );

    const timer = window.setTimeout(() => {
      void load({ silent: true, source: 'poll' });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [load, pollTick, polling, pollFailures, pollInterval]);

  const isPollingPaused =
    polling && pollFailures >= MAX_CONSECUTIVE_POLL_FAILURES;
  const isReconnecting = polling && pollFailures > 0 && !isPollingPaused;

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
    pollError,
    isReconnecting,
    isPollingPaused,
    refresh,
    retryPolling,
    accept,
    reject,
    updateStatus,
  };
}
