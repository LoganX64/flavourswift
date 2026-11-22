import type { AdminRestaurant, AdminUserRole } from '@/api/admin.api';

export type RestaurantStatus = 'pending' | 'approved' | 'inactive' | 'rejected';

/**
 * Pending and rejected restaurants are distinguished by the approval and
 * active flags because the Restaurant model has no deleted state.
 */
export const getRestaurantStatus = (
  restaurant: AdminRestaurant
): RestaurantStatus => {
  if (!restaurant.isApproved) {
    return restaurant.isActive ? 'pending' : 'rejected';
  }

  return restaurant.isActive ? 'approved' : 'inactive';
};

const ROLE_LABELS: Record<AdminUserRole, string> = {
  customer: 'Customer',
  restaurantOwner: 'Restaurant Owner',
  admin: 'Admin',
};

export const getRoleLabel = (role: AdminUserRole): string => ROLE_LABELS[role];
