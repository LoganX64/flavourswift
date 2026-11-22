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
        'text-[10px] font-bold uppercase tracking-wider',
        getOrderStatusBadgeClass(status),
        className
      )}
    >
      {getOrderStatusLabel(status)}
    </Badge>
  );
}
