import { apiClient } from './apiClient';

export interface CartItem {
  menuItemId: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
}

export interface CartGroup {
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
}

export interface CartPendingPayment {
  _id: string;
  amount: number;
  createdAt: string;
}

export interface CartResponse {
  groups: CartGroup[];
  summary: CartSummary;
  pendingPayment: CartPendingPayment | null;
}

const BASE = '/cart';

export const cartApi = {
  getCart: (): Promise<CartResponse> =>
    apiClient<CartResponse>(BASE, { method: 'GET' }),

  addItem: (menuItemId: string, quantity = 1): Promise<CartResponse> =>
    apiClient<CartResponse>(`${BASE}/add`, {
      method: 'POST',
      body: JSON.stringify({ menuItemId, quantity }),
    }),

  updateItem: (menuItemId: string, quantity: number): Promise<CartResponse> =>
    apiClient<CartResponse>(`${BASE}/update`, {
      method: 'PUT',
      body: JSON.stringify({ menuItemId, quantity }),
    }),

  removeItem: (menuItemId: string): Promise<CartResponse> =>
    apiClient<CartResponse>(`${BASE}/remove`, {
      method: 'DELETE',
      body: JSON.stringify({ menuItemId }),
    }),

  clearCart: (): Promise<CartResponse> =>
    apiClient<CartResponse>(`${BASE}/clear`, { method: 'DELETE' }),
};
