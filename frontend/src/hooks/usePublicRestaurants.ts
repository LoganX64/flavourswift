import {
  getPublicRestaurants,
  type PublicRestaurantFilters,
} from '@/api/restaurant.api';
import { useCatalogQuery } from './useCatalogQuery';

const EMPTY_FACETS = { cuisines: [] };

/**
 * Loads a paginated/filtered slice of the public restaurant directory.
 * Facets are returned by the backend and stay stable across pages. While a
 * new filter request is in flight the previous facets remain available.
 */
export function usePublicRestaurants(filters: PublicRestaurantFilters = {}) {
  const query = useCatalogQuery(
    filters,
    getPublicRestaurants,
    'Failed to load restaurants'
  );

  const facetSource = query.data ?? query.lastData;

  return {
    data: query.data,
    restaurants: query.data?.restaurants ?? [],
    facets: facetSource?.facets ?? EMPTY_FACETS,
    total: query.data?.total ?? 0,
    lastTotal: query.lastData?.total,
    totalPages: query.data?.totalPages ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    retry: query.retry,
  };
}
