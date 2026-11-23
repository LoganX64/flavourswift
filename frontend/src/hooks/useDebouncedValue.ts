import { useEffect, useState } from 'react';

/**
 * Returns a value that only updates after the caller stops changing it for
 * `delay` milliseconds. Used to debounce catalog search input.
 */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
