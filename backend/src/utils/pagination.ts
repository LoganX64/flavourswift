/**
 * Shared pagination contract for list endpoints that can grow without bound.
 *
 * Every paginated response returns the same metadata shape so the frontend can
 * reuse one table footer: `{ total, page, limit, totalPages }` alongside the
 * endpoint-specific collection key.
 */

/** Default page size when the client does not ask for one. */
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Absolute ceiling for a single page. A client can never request the whole
 * collection with a huge `limit`.
 */
export const MAX_PAGE_SIZE = 100;

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const paginationMeta = (
  total: number,
  page: number,
  limit: number
): PaginationMeta => ({
  total,
  page,
  limit,
  totalPages: total === 0 ? 0 : Math.ceil(total / limit),
});
