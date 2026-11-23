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
} from '../api/cart.api';
import { CartContext } from './cart-context';
import type { CartContextType } from './cart-context';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/api-error';

const EMPTY_SUMMARY: CartSummary = {
  itemCount: 0,
  subtotal: 0,
  deliveryFee: 0,
  taxAmount: 0,
  total: 0,
};

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isLoading: authLoading } = useAuth();
  const isCustomer = user?.role === 'customer';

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

  const refreshCart = useCallback(async () => {
    if (!isCustomer) {
      clearLocalState();
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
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
  }, [applyCart, clearLocalState, isCustomer]);

  useEffect(() => {
    let ignore = false;

    const syncCart = async () => {
      // Defer the state updates out of the effect body.
      await Promise.resolve();
      if (ignore || authLoading) return;

      if (isCustomer) {
        await refreshCart();
      } else {
        clearLocalState();
      }
    };

    void syncCart();

    return () => {
      ignore = true;
    };
  }, [authLoading, clearLocalState, isCustomer, refreshCart]);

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

  const addItem = useCallback(
    (menuItemId: string, quantity = 1) =>
      runMutation(() => cartApi.addItem(menuItemId, quantity)),
    [runMutation]
  );

  const updateItem = useCallback(
    (menuItemId: string, quantity: number) =>
      runMutation(() => cartApi.updateItem(menuItemId, quantity)),
    [runMutation]
  );

  const removeItem = useCallback(
    (menuItemId: string) => runMutation(() => cartApi.removeItem(menuItemId)),
    [runMutation]
  );

  const clear = useCallback(
    () => runMutation(() => cartApi.clearCart()),
    [runMutation]
  );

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
