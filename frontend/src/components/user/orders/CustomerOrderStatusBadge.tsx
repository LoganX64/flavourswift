import { Badge } from '@/components/ui/badge';
import type { OrderStatus } from '@/api/restaurant.api';
import { cn } from '@/lib/utils';
import {
  getCustomerOrderStatusLabel,
  getOrderStatusBadgeClass,
} from '@/utils/order-status';

export function CustomerOrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(getOrderStatusBadgeClass(status), className)}
    >
      {getCustomerOrderStatusLabel(status)}
    </Badge>
  );
}
