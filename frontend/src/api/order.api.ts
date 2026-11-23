import { apiClient } from './apiClient';

export interface OrderItem {
  menuItemId: string;
  name: string;
  priceAtOrder: number;
  quantity: number;
}

export type OrderStatus =
  | 'created'
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

export interface OrderRestaurantSummary {
  _id: string;
  name: string;
  imageUrl?: string | null;
}

export interface Order {
  _id: string;
  userId?: string;
  restaurantId: string | OrderRestaurantSummary;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  status: OrderStatus;
  deliveryInstructions?: string;
  rejectionReason?: string;
  rejectionNote?: string;
  addressSnapshot: {
    addressLine: string;
    city: string;
    pincode: string;
  };
  paymentId?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';

export interface CancelOrderResponse {
  orders: Order[];
  payment: {
    _id: string;
    status: PaymentStatus;
  } | null;
  alreadyCancelled: boolean;
}

export const orderApi = {
  /**
   * Fetch all orders belonging to the authenticated customer.
   * Backend derives userId from HTTP-only cookie.
   */
  getMyOrders: (): Promise<Order[]> =>
    apiClient<Order[]>('/orders', { method: 'GET' }),

  /**
   * Fetch a single order by ID (must belong to authenticated user).
   */
  getOrderById: (id: string): Promise<Order> =>
    apiClient<Order>(`/orders/${id}`, { method: 'GET' }),

  /**
   * Cancel an unpaid (`created`) order. The backend also cancels every still
   * unpaid order in the same split-payment group.
   */
  cancelOrder: (id: string): Promise<CancelOrderResponse> =>
    apiClient<CancelOrderResponse>(`/orders/${id}/cancel`, { method: 'PUT' }),
};
