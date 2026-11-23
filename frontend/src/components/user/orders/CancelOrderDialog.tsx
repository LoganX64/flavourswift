import { AlertTriangle, Loader2 } from 'lucide-react';
import type { Order } from '@/api/order.api';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  formatCurrency,
  formatOrderId,
  getOrderRestaurantName,
} from '@/utils/order-status';

interface CancelOrderDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isCancelling?: boolean;
}

export function CancelOrderDialog({
  order,
  open,
  onOpenChange,
  onConfirm,
  isCancelling = false,
}: CancelOrderDialogProps) {
  return (
    <Dialog
      open={open && Boolean(order)}
      onOpenChange={(nextOpen) => {
        if (!isCancelling) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5" />
            Cancel this order?
          </DialogTitle>
          <DialogDescription className="pt-1">
            You can only cancel before payment. Once the order is placed, it
            cannot be cancelled.
          </DialogDescription>
        </DialogHeader>

        {order ? (
          <div className="rounded-2xl border border-border bg-muted/40 p-4 text-sm">
            <p className="font-bold text-foreground">
              {getOrderRestaurantName(order)}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {formatOrderId(order._id)}
            </p>
            <p className="mt-2 font-semibold text-foreground">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
        ) : null}

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isCancelling}
          >
            Keep order
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isCancelling}
          >
            {isCancelling ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Cancel order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
