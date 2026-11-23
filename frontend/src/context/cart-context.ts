import { createContext } from 'react';
import type {
  CartGroup,
  CartPendingPayment,
  CartResponse,
  CartSummary,
} from '../api/cart.api';

export interface CartContextType {
  groups: CartGroup[];
  summary: CartSummary;
  pendingPayment: CartPendingPayment | null;
  itemCount: number;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  refreshCart: () => Promise<void>;
  addItem: (menuItemId: string, quantity?: number) => Promise<CartResponse>;
  updateItem: (menuItemId: string, quantity: number) => Promise<CartResponse>;
  removeItem: (menuItemId: string) => Promise<CartResponse>;
  clear: () => Promise<CartResponse>;
  clearLocalState: () => void;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);
