import { apiClient } from './apiClient';
import type { OrderAddressSnapshot, OrderItem, OrderStatus } from './restaurant.api';

export type AdminOrderStatus = Exclude<OrderStatus, 'created'>;
export type AdminStatsRange = '7d' | '30d' | '90d';
export type AdminUserRole = 'customer' | 'restaurantOwner' | 'admin';

export interface AdminOrderCustomer {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface AdminOrderRestaurant {
  _id: string;
  name: string;
}

export interface AdminOrder {
  _id: string;
  userId: AdminOrderCustomer | null;
  restaurantId: AdminOrderRestaurant | null;
  items: OrderItem[];
  totalAmount: number;
  addressSnapshot: OrderAddressSnapshot;
  status: AdminOrderStatus;
  rejectionReason?: string;
  rejectionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderFilters {
  page?: number;
  limit?: number;
  status?: AdminOrderStatus;
  restaurantId?: string;
  search?: string;
  from?: string;
  to?: string;
}

export interface AdminOrdersResponse {
  orders: AdminOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminRestaurantOwner {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface AdminRestaurant {
  _id: string;
  ownerId: AdminRestaurantOwner | null;
  name: string;
  description?: string;
  addressLine: string;
  city: string;
  state?: string;
  pincode: string;
  rating: number;
  isApproved: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRestaurantFilters {
  page?: number;
  limit?: number;
  isApproved?: boolean;
  isActive?: boolean;
  search?: string;
}

export interface AdminRestaurantsResponse {
  restaurants: AdminRestaurant[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminStatsPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface AdminStatsStatus {
  status: AdminOrderStatus;
  count: number;
}

export interface AdminTopRestaurant {
  restaurantId: string;
  name: string;
  orders: number;
  revenue: number;
}

export interface AdminStats {
  range: AdminStatsRange;
  totals: {
    orders: number;
    revenue: number;
    users: number;
    activeRestaurants: number;
    pendingApprovals: number;
  };
  rangeTotals: {
    orders: number;
    revenue: number;
  };
  series: AdminStatsPoint[];
  statusBreakdown: AdminStatsStatus[];
  topRestaurants: AdminTopRestaurant[];
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: AdminUserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserUpdate {
  name?: string;
  phone?: string;
  isActive?: boolean;
  /** Required whenever `isActive` is present; verified server-side. */
  currentPassword?: string;
}

export interface AdminUserRoleUpdate {
  role: AdminUserRole;
  /** The acting admin's own password; verified server-side. */
  currentPassword: string;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminUserFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: AdminUserRole;
  isActive?: boolean;
}

type QueryValue = string | number | boolean | undefined;

const buildQuery = (params: object): string => {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params) as Array<
    [string, QueryValue]
  >) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return query ? `?${query}` : '';
};

export const getAdminStats = (range: AdminStatsRange = '30d'): Promise<AdminStats> =>
  apiClient<AdminStats>(`/admin/stats${buildQuery({ range })}`);

interface AdminRequestOptions {
  signal?: AbortSignal;
}

export const getAdminOrders = (
  params: AdminOrderFilters = {},
  { signal }: AdminRequestOptions = {}
): Promise<AdminOrdersResponse> =>
  apiClient<AdminOrdersResponse>(`/admin/orders${buildQuery(params)}`, {
    signal,
  });

export const getAdminRestaurants = (
  params: AdminRestaurantFilters = {},
  { signal }: AdminRequestOptions = {}
): Promise<AdminRestaurantsResponse> =>
  apiClient<AdminRestaurantsResponse>(`/admin/restaurants${buildQuery(params)}`, {
    signal,
  });

export const approveAdminRestaurant = (id: string): Promise<AdminRestaurant> =>
  apiClient<AdminRestaurant>(`/admin/restaurants/${id}/approve`, {
    method: 'POST',
  });

export const rejectAdminRestaurant = (id: string): Promise<AdminRestaurant> =>
  apiClient<AdminRestaurant>(`/admin/restaurants/${id}/reject`, {
    method: 'POST',
  });

export const deactivateAdminRestaurant = (id: string): Promise<AdminRestaurant> =>
  apiClient<AdminRestaurant>(`/admin/restaurants/${id}/deactivate`, {
    method: 'PUT',
  });

export const getAdminUsers = (
  params: AdminUserFilters = {},
  { signal }: AdminRequestOptions = {}
): Promise<AdminUsersResponse> =>
  apiClient<AdminUsersResponse>(`/users${buildQuery(params)}`, { signal });

export const updateAdminUser = (
  id: string,
  data: AdminUserUpdate
): Promise<AdminUser> =>
  apiClient<AdminUser>(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });

/**
 * Grant or revoke the admin role. Requires the acting admin's own password so a
 * stolen session alone cannot escalate privileges.
 */
export const updateAdminUserRole = (
  id: string,
  data: AdminUserRoleUpdate
): Promise<AdminUser> =>
  apiClient<AdminUser>(`/admin/users/${id}/role`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
