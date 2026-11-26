import {
  getPublicMenuCatalog,
  type PublicMenuFilters,
} from '@/api/menu.api';
import { useCatalogQuery } from './useCatalogQuery';

const EMPTY_FACETS = {
  categories: [],
  priceRange: { min: 0, max: 0 },
};

/**
 * Loads the global public menu catalog with filters, pagination and facets.
 * The previous facets remain visible while a new filter request loads.
 */
export function useMenuCatalog(filters: PublicMenuFilters = {}) {
  const query = useCatalogQuery(
    filters,
    getPublicMenuCatalog,
    'Failed to load dishes'
  );

  const facetSource = query.data ?? query.lastData;

  return {
    data: query.data,
    items: query.data?.items ?? [],
    facets: facetSource?.facets ?? EMPTY_FACETS,
    total: query.data?.total ?? 0,
    lastTotal: query.lastData?.total,
    totalPages: query.data?.totalPages ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    retry: query.retry,
  };
}
