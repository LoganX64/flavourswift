import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { AdminOrderStatusBadge } from '@/components/admin/AdminStatusBadge';
import type { AdminOrder } from '@/api/admin.api';
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
} from '@/utils/order-status';

interface OrderDetailDialogProps {
  order: AdminOrder | null;
  onClose: () => void;
}

export function OrderDetailDialog({ order, onClose }: OrderDetailDialogProps) {
  return (
    <Dialog open={Boolean(order)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        {order ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                Order {formatOrderId(order._id)}
                <AdminOrderStatusBadge status={order.status} />
              </DialogTitle>
              <DialogDescription>
                Placed {formatOrderDate(order.createdAt)} · Read-only admin view
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Customer
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {order.userId?.name ?? 'Unknown customer'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {order.userId?.email ?? 'No email available'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {order.userId?.phone ?? 'No phone available'}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Restaurant
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {order.restaurantId?.name ?? 'Unknown restaurant'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {order.items.length} item{order.items.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className="rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="px-4">Item</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Line total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item, index) => (
                    <TableRow key={`${item.menuItemId}-${index}`}>
                      <TableCell className="px-4 font-medium">{item.name}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(item.priceAtOrder)}
                      </TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(item.priceAtOrder * item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-between border-t px-4 py-3">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-base font-bold">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Delivery address
              </p>
              <p className="mt-2 text-sm font-medium">
                {order.addressSnapshot.addressLine}
              </p>
              <p className="text-sm text-muted-foreground">
                {order.addressSnapshot.city} · {order.addressSnapshot.pincode}
              </p>
            </div>

            <Separator />

            <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
              <p>
                <span className="font-semibold text-foreground">Created:</span>{' '}
                {formatOrderDate(order.createdAt)}
              </p>
              <p>
                <span className="font-semibold text-foreground">Last updated:</span>{' '}
                {formatOrderDate(order.updatedAt)}
              </p>
            </div>

            {order.rejectionReason ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-destructive">
                  Rejection reason
                </p>
                <p className="mt-1 text-sm font-medium">{order.rejectionReason}</p>
                {order.rejectionNote ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.rejectionNote}
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
