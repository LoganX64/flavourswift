import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  getAdminStats,
  type AdminStats,
  type AdminStatsRange,
} from '@/api/admin.api';
import { getApiErrorMessage } from '@/utils/api-error';

/**
 * Loads platform statistics for the selected range.
 * Loading is toggled from event handlers so effects only perform async work.
 */
export function useAdminStats(initialRange: AdminStatsRange = '30d') {
  const [range, setRangeState] = useState<AdminStatsRange>(initialRange);
  const [data, setData] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await getAdminStats(range);
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const message = getApiErrorMessage(err, 'Failed to load dashboard statistics');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [range, reloadToken]);

  const setRange = useCallback((nextRange: AdminStatsRange) => {
    setIsLoading(true);
    setRangeState(nextRange);
  }, []);

  const retry = useCallback(() => {
    setIsLoading(true);
    setReloadToken((token) => token + 1);
  }, []);

  return { range, setRange, data, isLoading, error, retry };
}
