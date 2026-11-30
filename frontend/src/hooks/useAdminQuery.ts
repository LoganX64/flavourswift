import { useCallback, useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/utils/api-error';

interface AdminQueryState<TResult> {
  key: string;
  data: TResult | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Shared request lifecycle for the admin list hooks.
 *
 * - One effect-owned loader serves the initial load, retries, and silent
 *   refreshes; callers only bump a token instead of duplicating the request.
 * - Every request gets a monotonically increasing id and its own
 *   `AbortController`, so a superseded response can never overwrite newer data.
 * - Changing the params cancels the in-flight request and clears stale rows so
 *   a failed filter change renders the inline error state instead of the
 *   previous page's data.
 * - Load failures are returned as `error` for inline rendering; this hook never
 *   toasts. Mutation feedback stays with the calling hook.
 */
export function useAdminQuery<TParams extends object, TResult>(
  params: TParams,
  fetcher: (params: TParams, signal: AbortSignal) => Promise<TResult>,
  fallbackError: string
) {
  const paramsKey = JSON.stringify(params);

  const [state, setState] = useState<AdminQueryState<TResult>>({
    key: paramsKey,
    data: null,
    isLoading: true,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  // Adjust state during render when filters change so no stale rows render and
  // the effect only has to perform async work.
  if (state.key !== paramsKey) {
    setState({
      key: paramsKey,
      data: null,
      isLoading: true,
      error: null,
    });
  }

  const requestId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const id = requestId.current + 1;
    requestId.current = id;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let cancelled = false;

    const run = async () => {
      try {
        const parsedParams = JSON.parse(paramsKey) as TParams;
        const result = await fetcher(parsedParams, controller.signal);
        if (cancelled || id !== requestId.current || controller.signal.aborted) {
          return;
        }

        setState({
          key: paramsKey,
          data: result,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        if (cancelled || id !== requestId.current || controller.signal.aborted) {
          return;
        }

        const message = getApiErrorMessage(err, fallbackError);
        setState((current) =>
          current.key === paramsKey
            ? { ...current, isLoading: false, error: message }
            : current
        );
      }
    };

    void run();

    return () => {
      cancelled = true;
      requestId.current += 1;
      abortRef.current?.abort();
    };
  }, [fallbackError, fetcher, paramsKey, reloadToken]);

  const retry = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true, error: null }));
    setReloadToken((token) => token + 1);
  }, []);

  const refresh = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    retry,
    refresh,
  };
}
