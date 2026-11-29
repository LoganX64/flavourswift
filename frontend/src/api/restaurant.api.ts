import { apiClient } from './apiClient';
import type { PublicMenuItem } from './menu.api';
import { buildQueryString } from '@/utils/query-params';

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
  deliveryFee: number;
  estimatedDeliveryTime: number;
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
  subtotal?: number;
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

export type OwnerOrderGroup = 'all' | 'live' | 'history';

export type OwnerOrderStatus = Exclude<OrderStatus, 'created'>;

export interface OwnerOrderFilters {
  page?: number;
  limit?: number;
  group?: OwnerOrderGroup;
  status?: OwnerOrderStatus;
  search?: string;
}

export interface RestaurantOrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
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

export const getRestaurantOrders = async (
  params: OwnerOrderFilters = {}
): Promise<RestaurantOrdersResponse> => {
  return apiClient<RestaurantOrdersResponse>(
    `/restaurant/orders${buildQueryString(params)}`
  );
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

// ─── Public Catalog ──────────────────────────────────────────

export type PublicRestaurantSort = 'rating' | 'name' | 'delivery_time' | 'newest';

export interface PublicRestaurant {
  _id: string;
  name: string;
  description: string;
  cuisines: string[];
  imageUrl: string | null;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  rating: number;
  deliveryFee: number;
  estimatedDeliveryTime: number;
  isApproved: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface PublicRestaurantFilters {
  pincode?: string;
  search?: string;
  cuisine?: string[];
  minRating?: number;
  maxDeliveryFee?: number;
  maxDeliveryTime?: number;
  sort?: PublicRestaurantSort;
  page?: number;
  limit?: number;
}

export interface PublicRestaurantsResponse {
  restaurants: PublicRestaurant[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets: {
    cuisines: string[];
  };
}

export interface CatalogSearchResponse {
  restaurants: PublicRestaurant[];
  menuItems: PublicMenuItem[];
  totalRestaurants: number;
  totalMenuItems: number;
  limits: {
    restaurants: number;
    menuItems: number;
  };
  hasMore: {
    restaurants: boolean;
    menuItems: boolean;
  };
}

export const getPublicRestaurants = async (
  params: PublicRestaurantFilters = {}
): Promise<PublicRestaurantsResponse> => {
  return apiClient<PublicRestaurantsResponse>(
    `/restaurants${buildQueryString(params)}`
  );
};

export const getPublicRestaurant = async (
  id: string
): Promise<PublicRestaurant> => {
  return apiClient<PublicRestaurant>(`/restaurants/${id}`);
};

export const searchCatalog = async (
  q: string
): Promise<CatalogSearchResponse> => {
  return apiClient<CatalogSearchResponse>(
    `/restaurants/search${buildQueryString({ q })}`
  );
};

