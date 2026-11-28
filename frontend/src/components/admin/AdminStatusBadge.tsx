import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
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

const STATUS_BADGE_CLASS =
  'h-6 gap-1.5 rounded-full px-2.5 text-[11px] font-semibold';

const StatusDot = () => (
  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
);

const RESTAURANT_STATUS_LABELS: Record<RestaurantStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  inactive: 'Inactive',
  rejected: 'Rejected',
};

const RESTAURANT_STATUS_CLASSES: Record<RestaurantStatus, string> = {
  pending: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
  inactive: 'bg-muted text-muted-foreground border-border',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
};

export function RestaurantStatusBadge({ restaurant }: { restaurant: AdminRestaurant }) {
  const status = getRestaurantStatus(restaurant);

  return (
    <Badge
      variant="outline"
      className={cn(STATUS_BADGE_CLASS, RESTAURANT_STATUS_CLASSES[status])}
    >
      <StatusDot />
      {RESTAURANT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AdminOrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(STATUS_BADGE_CLASS, getOrderStatusBadgeClass(status))}
    >
      <StatusDot />
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

export function UserStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        STATUS_BADGE_CLASS,
        isActive
          ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20'
          : 'bg-muted text-muted-foreground border-border'
      )}
    >
      <StatusDot />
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
        : 'border-border bg-background text-foreground';

  return (
    <Badge
      variant="outline"
      className={cn('h-6 rounded-full px-2.5 text-[11px] font-semibold', className)}
    >
      {getRoleLabel(role)}
    </Badge>
  );
}
