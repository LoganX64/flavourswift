import { Badge } from '@/components/ui/badge';
import type {
  AdminOrderStatus,
  AdminRestaurant,
  AdminUserRole,
} from '@/api/admin.api';
import {
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '@/utils/order-status';
import {
  getRestaurantStatus,
  getRoleLabel,
  type RestaurantStatus,
} from '@/utils/admin-status';

const RESTAURANT_STATUS_LABELS: Record<RestaurantStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  inactive: 'Inactive',
  rejected: 'Rejected',
};

const RESTAURANT_STATUS_CLASSES: Record<RestaurantStatus, string> = {
  pending: 'bg-secondary text-secondary-foreground border-border',
  approved: 'bg-primary/10 text-primary border-primary/20',
  inactive: 'bg-muted text-muted-foreground border-border',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
};

export function RestaurantStatusBadge({ restaurant }: { restaurant: AdminRestaurant }) {
  const status = getRestaurantStatus(restaurant);

  return (
    <Badge variant="outline" className={RESTAURANT_STATUS_CLASSES[status]}>
      {RESTAURANT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AdminOrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  return (
    <Badge variant="outline" className={getOrderStatusBadgeClass(status)}>
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

export function UserStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      variant="outline"
      className={
        isActive
          ? 'bg-primary/10 text-primary border-primary/20'
          : 'bg-muted text-muted-foreground border-border'
      }
    >
      {isActive ? 'Active' : 'Inactive'}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: AdminUserRole }) {
  const className =
    role === 'admin'
      ? 'bg-primary text-primary-foreground border-transparent'
      : role === 'restaurantOwner'
        ? 'bg-secondary text-secondary-foreground border-border'
        : 'border-border text-foreground';

  return (
    <Badge variant="outline" className={className}>
      {getRoleLabel(role)}
    </Badge>
  );
}
