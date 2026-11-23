import { apiClient } from './apiClient';

export type PaymentOutcome = 'SUCCESS' | 'FAILED';

export interface PaymentOrder {
  _id: string;
  restaurantId: {
    _id: string;
    name: string;
  };
  status: string;
  totalAmount: number;
}

export interface PaymentDetails {
  payment: {
    _id: string;
    amount: number;
    status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
    method: string;
    createdAt: string;
    orderIds: string[];
  };
  orders: PaymentOrder[];
  alreadyProcessed?: boolean;
}

export const paymentApi = {
  getPayment: (paymentId: string): Promise<PaymentDetails> =>
    apiClient<PaymentDetails>(`/payments/${paymentId}`, { method: 'GET' }),

  demoConfirmPayment: (
    paymentId: string,
    outcome: PaymentOutcome
  ): Promise<PaymentDetails> =>
    apiClient<PaymentDetails>(`/payments/${paymentId}/demo-confirm`, {
      method: 'POST',
      body: JSON.stringify({ outcome }),
    }),
};
