import { apiClient } from './apiClient';

export interface RestaurantOwner {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

export interface Restaurant {
  _id: string;
  ownerId: string;
  name: string;
  description?: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  cuisines: string[];
  imageUrl?: string;
  rating: number;
  totalRatings: number;
  isApproved: boolean;
  isActive: boolean;
  isDeleted: boolean;
}

export interface OrderCustomer {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  priceAtOrder: number;
  quantity: number;
}

export interface OrderAddressSnapshot {
  addressLine: string;
  city: string;
  pincode: string;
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

export type OrderStatusUpdate = 'preparing' | 'out_for_delivery' | 'delivered';

export interface Order {
  _id: string;
  userId: OrderCustomer | string;
  restaurantId: string;
  items: OrderItem[];
  totalAmount: number;
  addressSnapshot: OrderAddressSnapshot;
  status: OrderStatus;
  rejectionReason?: string;
  rejectionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EarningsSummary {
  restaurantId?: string;
  totalEarnings: number;
  orderCount: number;
}

export const getRestaurantMe = async (): Promise<Restaurant> => {
  return apiClient<Restaurant>('/restaurant/me');
};

export const updateRestaurantMe = async (data: Partial<Restaurant>): Promise<Restaurant> => {
  return apiClient<Restaurant>('/restaurant/me', {
    method: 'PUT',
    body: JSON.stringify(data)
  });
};

export const getRestaurantEarnings = async (): Promise<EarningsSummary> => {
  return apiClient<EarningsSummary>('/restaurant/earnings');
};

export const getRestaurantOrders = async (): Promise<Order[]> => {
  return apiClient<Order[]>('/restaurant/orders');
};

export const acceptOrder = async (orderId: string): Promise<Order> => {
  return apiClient<Order>(`/restaurant/orders/${orderId}/accept`, {
    method: 'PUT'
  });
};

export const rejectOrder = async (
  orderId: string,
  payload: { reason: string; note?: string }
): Promise<Order> => {
  return apiClient<Order>(`/restaurant/orders/${orderId}/reject`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
};

export const updateOrderStatus = async (
  orderId: string,
  status: OrderStatusUpdate
): Promise<Order> => {
  return apiClient<Order>(`/restaurant/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
};
