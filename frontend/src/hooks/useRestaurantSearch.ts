import { useCallback, useEffect, useState } from 'react';
import {
  searchCatalog,
  type CatalogSearchResponse,
} from '@/api/restaurant.api';
import { getApiErrorMessage } from '@/utils/api-error';
import { useDebouncedValue } from './useDebouncedValue';

interface SearchState {
  query: string;
  data: CatalogSearchResponse | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Debounced combined restaurant/menu-item search. The previous query stays
 * visible only while it still matches the debounced input.
 */
export function useRestaurantSearch(query: string, delay = 350) {
  const debouncedQuery = useDebouncedValue(query.trim(), delay);
  const [state, setState] = useState<SearchState>({
    query: '',
    data: null,
    isLoading: false,
    error: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!debouncedQuery) return;

    let cancelled = false;

    const run = async () => {
      try {
        const result = await searchCatalog(debouncedQuery);
        if (!cancelled) {
          setState({
            query: debouncedQuery,
            data: result,
            isLoading: false,
            error: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            query: debouncedQuery,
            data: null,
            isLoading: false,
            error: getApiErrorMessage(error, 'Search failed'),
          });
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, reloadToken]);

  const retry = useCallback(() => {
    setState((current) => ({
      ...current,
      query: '',
      data: null,
      isLoading: false,
      error: null,
    }));
    setReloadToken((token) => token + 1);
  }, []);

  const settled = debouncedQuery.length > 0 && state.query === debouncedQuery;

  return {
    query: debouncedQuery,
    results: settled ? state.data : null,
    isLoading: Boolean(debouncedQuery) && !settled && !state.error,
    error: settled ? state.error : null,
    retry,
  };
}
