import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/apiClient';
import {
  getPublicRestaurant,
  type PublicRestaurant,
} from '@/api/restaurant.api';
import {
  getRestaurantMenu,
  type PublicMenuItem,
} from '@/api/menu.api';
import { getApiErrorMessage } from '@/utils/api-error';

interface PublicRestaurantState {
  id: string | undefined;
  restaurant: PublicRestaurant | null;
  menu: PublicMenuItem[];
  isLoading: boolean;
  error: string | null;
  notFound: boolean;
}

const emptyState = (id: string | undefined): PublicRestaurantState => ({
  id,
  restaurant: null,
  menu: [],
  isLoading: Boolean(id),
  error: null,
  notFound: !id,
});

/**
 * Loads the public restaurant detail and its full menu together.
 * A 400 (malformed ObjectId) or 404 is surfaced as `notFound` so the page can
 * render the standard not-found experience.
 */
export function usePublicRestaurant(id: string | undefined) {
  const [state, setState] = useState<PublicRestaurantState>(() =>
    emptyState(id)
  );
  const [reloadToken, setReloadToken] = useState(0);

  // Reset immediately when navigating between restaurant ids so a previous
  // restaurant never flashes on the new page.
  if (state.id !== id) {
    setState(emptyState(id));
  }

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const load = async () => {
      try {
        const [restaurant, menu] = await Promise.all([
          getPublicRestaurant(id),
          getRestaurantMenu(id),
        ]);

        if (!cancelled) {
          setState({
            id,
            restaurant,
            menu,
            isLoading: false,
            error: null,
            notFound: false,
          });
        }
      } catch (error) {
        if (cancelled) return;

        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        ) {
          setState({
            id,
            restaurant: null,
            menu: [],
            isLoading: false,
            error: null,
            notFound: true,
          });
          return;
        }

        setState({
          id,
          restaurant: null,
          menu: [],
          isLoading: false,
          error: getApiErrorMessage(error, 'Failed to load restaurant'),
          notFound: false,
        });
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  const retry = useCallback(() => {
    setState((current) => ({
      ...current,
      isLoading: Boolean(current.id),
      error: null,
      notFound: false,
    }));
    setReloadToken((token) => token + 1);
  }, []);

  return { ...state, retry };
}
