import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/apiClient';
import {
  orderApi,
  type CustomerOrderGroup,
  type Order,
} from '@/api/order.api';
import { useReorder } from '@/hooks/useReorder';
import { getApiErrorMessage } from '@/utils/api-error';
import { isCustomerOrderActive } from '@/utils/order-status';

const ACTIVE_ORDER_POLL_INTERVAL_MS = 25_000;
const DEFAULT_PAGE_SIZE = 5;

interface UseCustomerOrdersOptions {
  /** Skip loading entirely (for example when the visitor is a guest). */
  enabled?: boolean;
  /** Poll while at least one order is active and the page is visible. */
  poll?: boolean;
  /** Server-side page number, 1-based. */
  page?: number;
  /** Server-side page size. */
  limit?: number;
  /** Server-side status group. */
  group?: CustomerOrderGroup;
  /** Server-side search by restaurant name or full order id. */
  search?: string;
  /** Restrict the page to a single restaurant. */
  restaurantId?: string;
}

/**
 * Owns a paginated page of the customer order list, cancellation and reorder
 * actions. Changing `page`, `limit`, `group`, `search` or `restaurantId`
 * refetches the page from the server.
 *
 * Active orders are polled every 25 seconds while the document is visible.
 * Polling pauses in hidden tabs and stops automatically once every order on
 * the current page is in a terminal state.
 */
export function useCustomerOrders({
  enabled = true,
  poll = true,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  group = 'all',
  search,
  restaurantId,
}: UseCustomerOrdersOptions = {}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [resolvedPage, setResolvedPage] = useState(page);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPaging, setIsPaging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { reorder, reorderingId } = useReorder();

  const ordersRef = useRef<Order[]>([]);
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);

  // Identifies the filter/search/scope, deliberately excluding `page` so
  // paging keeps the current list mounted instead of collapsing the page.
  const filterKey = `${group}|${limit}|${search?.trim() ?? ''}|${restaurantId ?? ''}`;
  const filterKeyRef = useRef(filterKey);
  const pageRef = useRef(page);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  /**
   * Fetches the current page. All state updates happen after the request
   * starts so calling this from an effect never triggers a synchronous
   * cascade. Stale responses are ignored via the request id.
   */
  const load = useCallback(async () => {
    if (!enabled) return;

    const requestId = ++requestIdRef.current;

    try {
      const requestPage = (targetPage: number) =>
        orderApi.getMyOrders({
          page: targetPage,
          limit,
          group,
          search: search?.trim() ? search.trim() : undefined,
          restaurantId,
        });

      let result = await requestPage(page);

      if (requestId !== requestIdRef.current) return;

      // The requested page can fall past the end after an order is cancelled
      // or filtered out. Fetch the last real page instead of showing an empty
      // list; the resolved page is exposed so pagination stays in sync.
      if (result.totalPages > 0 && result.page > result.totalPages) {
        result = await requestPage(result.totalPages);
        if (requestId !== requestIdRef.current) return;
      }

      setOrders(result.orders);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setResolvedPage(result.page);
      setError(null);
      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (caught) {
      if (requestId !== requestIdRef.current) return;

      setError(
        getApiErrorMessage(caught, 'Failed to load your orders. Please try again.')
      );
      setHasLoaded(true);
      if (!hasLoadedRef.current) {
        setOrders([]);
        setTotal(0);
        setTotalPages(0);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsPaging(false);
      }
    }
  }, [enabled, group, limit, page, restaurantId, search]);

  useEffect(() => {
    if (!enabled) {
      // Keep the hook dormant without synchronously resetting state. The
      // values returned below are derived so disabled consumers never see
      // stale data, and re-enabling starts a fresh load.
      hasLoadedRef.current = false;
      return;
    }

    const filterChanged = filterKeyRef.current !== filterKey;
    const pageChanged = pageRef.current !== page;
    filterKeyRef.current = filterKey;
    pageRef.current = page;

    // Start the request outside the effect body; the hook's initial state is
    // already `loading`, so no synchronous cascade is needed.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      if (filterChanged) {
        // A new filter invalidates the visible results, so replace them with
        // skeletons.
        setOrders([]);
        setTotal(0);
        setTotalPages(0);
        setResolvedPage(page);
        setIsLoading(true);
      } else if (pageChanged) {
        // Paging keeps the current list on screen, which avoids the page
        // collapsing and jumping to the top on every page change.
        setIsPaging(true);
      } else {
        setIsLoading(true);
      }

      void load();
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, filterKey, load, page]);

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

        // Cancelling removes the order from filtered groups and changes the
        // totals, so refresh the current page from the server.
        void load();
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
    total: enabled ? total : 0,
    totalPages: enabled ? totalPages : 0,
    page: enabled ? resolvedPage : page,
    isLoading: enabled ? isLoading || !hasLoaded : false,
    isRefreshing: enabled ? isRefreshing : false,
    isPaging: enabled ? isPaging : false,
    error: enabled ? error : null,
    cancellingId,
    reorderingId,
    refresh,
    retry,
    cancelOrder,
    reorder,
  };
}
