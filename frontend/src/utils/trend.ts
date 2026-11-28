export type TrendDirection = 'up' | 'down' | 'flat';

/**
 * Percentage change between two periods. Returns `null` when the previous
 * period had no activity, so callers can show a "New" state instead of an
 * infinite percentage.
 */
export const percentChange = (
  current: number,
  previous: number
): number | null => {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
};

export const formatTrendPercent = (value: number | null): string => {
  if (value === null) return 'New';
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
};

export const getTrendDirection = (value: number | null): TrendDirection =>
  value === null || value > 0 ? 'up' : value < 0 ? 'down' : 'flat';

export const getTrendSummary = (value: number | null): string => {
  if (value === null) return 'New activity this week';
  if (value > 0) return 'Trending up vs last week';
  if (value < 0) return 'Down vs last week';
  return 'Holding steady vs last week';
};

export const TREND_BADGE_STYLES: Record<TrendDirection, string> = {
  up: 'border-primary/20 bg-primary/10 text-primary',
  down: 'border-destructive/20 bg-destructive/10 text-destructive',
  flat: 'border-border bg-muted/50 text-muted-foreground',
};
