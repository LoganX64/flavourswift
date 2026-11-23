import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { getApiErrorMessage } from '@/utils/api-error';

interface CatalogQueryState<T> {
  key: string;
  data: T | null;
  lastData: T | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Shared fetch lifecycle for the public catalog hooks. Changing params clears
 * stale rows immediately (skeletons are shown) and cancels the in-flight
 * request. `lastData` lets callers keep stable facet controls while a request
 * is in flight. `retry` re-runs the same query without losing filters.
 */
export function useCatalogQuery<TParams extends object, TResult>(
  params: TParams,
  fetcher: (params: TParams) => Promise<TResult>,
  fallbackError: string
) {
  const paramsKey = JSON.stringify(params);

  const [state, setState] = useState<CatalogQueryState<TResult>>({
    key: paramsKey,
    data: null,
    lastData: null,
    isLoading: true,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  // Adjust state during render when filters change so no stale rows render.
  if (state.key !== paramsKey) {
    setState((current) => ({
      key: paramsKey,
      data: null,
      lastData: current.data ?? current.lastData,
      isLoading: true,
      error: null,
    }));
  }

  // Effect events read the latest params/fetcher without widening effect deps
  // (and without mutating refs during render).
  const load = useEffectEvent(async () => fetcher(params));

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const result = await load();
        if (!cancelled) {
          setState({
            key: paramsKey,
            data: result,
            lastData: result,
            isLoading: false,
            error: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({
            key: paramsKey,
            data: null,
            lastData: current.lastData,
            isLoading: false,
            error: getApiErrorMessage(error, fallbackError),
          }));
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [paramsKey, reloadToken, fallbackError]);

  const retry = useCallback(() => {
    setState((current) => ({
      ...current,
      data: null,
      isLoading: true,
      error: null,
    }));
    setReloadToken((token) => token + 1);
  }, []);

  return {
    data: state.data,
    lastData: state.lastData,
    isLoading: state.isLoading,
    error: state.error,
    retry,
  };
}
