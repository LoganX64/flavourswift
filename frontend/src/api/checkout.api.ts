import { apiClient } from './apiClient';

export interface CheckoutOrder {
  _id: string;
  restaurantId: {
    _id: string;
    name: string;
  };
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
}

export interface CheckoutPayment {
  _id: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  method: string;
  orderIds: string[];
}

export interface CheckoutResponse {
  payment: CheckoutPayment;
  orders: CheckoutOrder[];
  resumed: boolean;
}

export interface CheckoutPayload {
  addressId: string;
  deliveryInstructions?: string;
}

export const checkoutApi = {
  checkout: (payload: CheckoutPayload): Promise<CheckoutResponse> =>
    apiClient<CheckoutResponse>('/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
