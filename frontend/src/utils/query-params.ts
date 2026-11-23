/**
 * Builds a query string for the catalog endpoints. Array values are joined
 * with commas (the backend contract for `cuisine`) and empty values are
 * omitted entirely.
 */
export function buildQueryString(params: object): string {
  const search = new URLSearchParams();

  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (Array.isArray(value)) {
      const list = value
        .filter((entry): entry is string => typeof entry === 'string')
        .map((entry) => entry.trim())
        .filter(Boolean);
      if (list.length > 0) search.set(key, list.join(','));
      return;
    }

    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `?${query}` : '';
}

/** Parse a `page` search param, defaulting to page 1 for missing/invalid input. */
export function parsePageParam(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Parse an optional numeric search param, ignoring empty/invalid input. */
export function parseOptionalNumber(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
