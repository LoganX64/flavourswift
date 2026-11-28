import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { OrderStatus } from '@/api/restaurant.api';
import {
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '@/utils/order-status';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'h-6 gap-1.5 rounded-full px-2.5 text-[11px] font-semibold uppercase tracking-wide',
        getOrderStatusBadgeClass(status),
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {getOrderStatusLabel(status)}
    </Badge>
  );
}
