import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  cartApi,
  type CartGroup,
  type CartPendingPayment,
  type CartResponse,
  type CartSummary,
  type GuestCartItem,
} from '../api/cart.api';
import { CartContext } from './cart-context';
import type { CartContextType } from './cart-context';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/api-error';
import {
  addGuestCartLine,
  mergeGuestCartIntoAccount,
  readGuestCart,
  removeGuestCartLine,
  saveGuestCart,
  subscribeToGuestCart,
  updateGuestCartLine,
} from '../utils/guest-cart';
import { toast } from 'sonner';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';

const EMPTY_SUMMARY: CartSummary = {
  itemCount: 0,
  subtotal: 0,
  deliveryFee: 0,
  taxAmount: 0,
  total: 0,
};

const EMPTY_CART: CartResponse = {
  groups: [],
  summary: EMPTY_SUMMARY,
  pendingPayment: null,
};

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isLoading: authLoading } = useAuth();
  const isCustomer = user?.role === 'customer';
  const isBlockedRole = Boolean(user) && !isCustomer;

  const [groups, setGroups] = useState<CartGroup[]>([]);
  const [summary, setSummary] = useState<CartSummary>(EMPTY_SUMMARY);
  const [pendingPayment, setPendingPayment] = useState<CartPendingPayment | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const applyCart = useCallback((cart: CartResponse) => {
    setGroups(cart.groups);
    setSummary(cart.summary);
    setPendingPayment(cart.pendingPayment);
  }, []);

  const clearLocalState = useCallback(() => {
    requestIdRef.current += 1;
    setGroups([]);
    setSummary(EMPTY_SUMMARY);
    setPendingPayment(null);
    setError(null);
    setIsLoading(false);
    setIsMutating(false);
  }, []);

  /** Guests are priced by the backend quote endpoint, never by the browser. */
  const loadGuestCart = useCallback(async () => {
    const lines = readGuestCart();

    if (lines.length === 0) {
      clearLocalState();
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const cart = await cartApi.quoteCart(lines);
      if (requestId !== requestIdRef.current) return;

      if (cart.removedItemIds?.length) {
        const removed = new Set(cart.removedItemIds);
        saveGuestCart(lines.filter((line) => !removed.has(line.menuItemId)));
      }

      applyCart(cart);
    } catch (caught) {
      if (requestId !== requestIdRef.current) return;
      setError(getApiErrorMessage(caught, 'Failed to load your cart.'));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [applyCart, clearLocalState]);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;

    if (isBlockedRole) {
      clearLocalState();
      return;
    }

    if (!isCustomer) {
      await loadGuestCart();
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      let merged: CartResponse | null = null;

      try {
        merged = await mergeGuestCartIntoAccount();
      } catch (caught) {
        toast.error('Could not merge your guest cart', {
          description: getApiErrorMessage(
            caught,
            'Your guest items are still saved on this device.'
          ),
        });
      }

      if (requestId !== requestIdRef.current) return;

      if (merged) {
        applyCart(merged);

        if (merged.skippedItemIds?.length) {
          toast.info('Some guest cart items are no longer available', {
            description: 'They were skipped while merging your cart.',
          });
        }

        return;
      }

      const cart = await cartApi.getCart();
      if (requestId !== requestIdRef.current) return;
      applyCart(cart);
    } catch (caught) {
      if (requestId !== requestIdRef.current) return;
      setError(getApiErrorMessage(caught, 'Failed to load your cart.'));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [
    applyCart,
    authLoading,
    clearLocalState,
    isBlockedRole,
    isCustomer,
    loadGuestCart,
  ]);

  useEffect(() => {
    let ignore = false;

    const syncCart = async () => {
      // Defer the state updates out of the effect body.
      await Promise.resolve();
      if (ignore || authLoading) return;

      await refreshCart();
    };

    void syncCart();

    return () => {
      ignore = true;
    };
  }, [authLoading, refreshCart]);

  // Keep guests in sync when another tab changes the local cart.
  useEffect(() => {
    if (authLoading || isCustomer || isBlockedRole) return;

    return subscribeToGuestCart(() => {
      void loadGuestCart();
    });
  }, [authLoading, isBlockedRole, isCustomer, loadGuestCart]);

  const runMutation = useCallback(
    async (operation: () => Promise<CartResponse>) => {
      setIsMutating(true);
      setError(null);

      try {
        const cart = await operation();
        applyCart(cart);
        return cart;
      } catch (caught) {
        setError(getApiErrorMessage(caught, 'Failed to update your cart.'));
        // The server may have rejected the mutation because prices or
        // availability changed; refresh so the UI reflects the truth.
        await refreshCart();
        throw caught;
      } finally {
        setIsMutating(false);
      }
    },
    [applyCart, refreshCart]
  );

  const runGuestMutation = useCallback(
    async (mutate: (lines: GuestCartItem[]) => GuestCartItem[]) => {
      setIsMutating(true);
      setError(null);

      try {
        const nextLines = mutate(readGuestCart());

        if (nextLines.length === 0) {
          saveGuestCart([]);
          applyCart(EMPTY_CART);
          return EMPTY_CART;
        }

        // Persist synchronously before awaiting the quote so two quick
        // mutations cannot read the same stale localStorage snapshot.
        saveGuestCart(nextLines);

        const cart = await cartApi.quoteCart(nextLines);
        const removed = new Set(cart.removedItemIds ?? []);

        if (removed.size > 0) {
          saveGuestCart(
            nextLines.filter((line) => !removed.has(line.menuItemId))
          );
        }

        applyCart(cart);
        return cart;
      } catch (caught) {
        setError(getApiErrorMessage(caught, 'Failed to update your cart.'));
        throw caught;
      } finally {
        setIsMutating(false);
      }
    },
    [applyCart]
  );

  const addItem = useCallback(
    (menuItemId: string, quantity = 1) => {
      if (isBlockedRole) {
        return Promise.reject(
          new Error('Only customer accounts can add items to the cart.')
        );
      }

      const mutation = isCustomer
        ? runMutation(() => cartApi.addItem(menuItemId, quantity))
        : runGuestMutation((lines) =>
            addGuestCartLine(lines, menuItemId, quantity)
          );

      return mutation.then((cart) => {
        trackEvent(ANALYTICS_EVENTS.addToCart, {
          quantity,
          guest: !isCustomer,
        });
        return cart;
      });
    },
    [isBlockedRole, isCustomer, runGuestMutation, runMutation]
  );

  const updateItem = useCallback(
    (menuItemId: string, quantity: number) => {
      if (isBlockedRole) {
        return Promise.reject(
          new Error('Only customer accounts can update the cart.')
        );
      }

      if (isCustomer) {
        return runMutation(() => cartApi.updateItem(menuItemId, quantity));
      }

      return runGuestMutation((lines) =>
        updateGuestCartLine(lines, menuItemId, quantity)
      );
    },
    [isBlockedRole, isCustomer, runGuestMutation, runMutation]
  );

  const removeItem = useCallback(
    (menuItemId: string) => {
      if (isBlockedRole) {
        return Promise.reject(
          new Error('Only customer accounts can update the cart.')
        );
      }

      if (isCustomer) {
        return runMutation(() => cartApi.removeItem(menuItemId));
      }

      return runGuestMutation((lines) =>
        removeGuestCartLine(lines, menuItemId)
      );
    },
    [isBlockedRole, isCustomer, runGuestMutation, runMutation]
  );

  const clear = useCallback(() => {
    if (isBlockedRole) {
      return Promise.reject(
        new Error('Only customer accounts can clear the cart.')
      );
    }

    if (isCustomer) {
      return runMutation(() => cartApi.clearCart());
    }

    return runGuestMutation(() => []);
  }, [isBlockedRole, isCustomer, runGuestMutation, runMutation]);

  const value = useMemo<CartContextType>(
    () => ({
      groups,
      summary,
      pendingPayment,
      itemCount: summary.itemCount,
      isLoading,
      isMutating,
      error,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      clear,
      clearLocalState,
    }),
    [
      addItem,
      clear,
      clearLocalState,
      error,
      groups,
      isLoading,
      isMutating,
      pendingPayment,
      refreshCart,
      removeItem,
      summary,
      updateItem,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
