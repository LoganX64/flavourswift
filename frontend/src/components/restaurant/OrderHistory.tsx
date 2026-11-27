import { useMemo, useState } from 'react';
import { FileDownIcon, InboxIcon, SearchIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { OrderStatusBadge } from '@/components/restaurant/OrderStatusBadge';
import { useRestaurantOrders } from '@/hooks/useRestaurantOrders';
import type { Order, OrderStatus } from '@/api/restaurant.api';
import {
  HISTORY_ORDER_STATUSES,
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getCustomerName,
  getOrderStatusLabel,
} from '@/utils/order-status';

type HistoryFilter = 'all' | Extract<OrderStatus, 'delivered' | 'rejected' | 'cancelled'>;

export function OrderHistory() {
  const { orders, isLoading } = useRestaurantOrders({ polling: false });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<HistoryFilter>('all');

  const history = useMemo(
    () => orders.filter((order) => HISTORY_ORDER_STATUSES.includes(order.status)),
    [orders]
  );

  const filteredHistory = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return history.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const matchesCustomer = getCustomerName(order).toLowerCase().includes(query);
      const matchesId = order._id.toLowerCase().includes(query);
      const matchesItems = order.items.some((item) =>
        item.name.toLowerCase().includes(query)
      );

      return matchesCustomer || matchesId || matchesItems;
    });
  }, [history, searchQuery, statusFilter]);

  const handleExport = () => {
    if (filteredHistory.length === 0) return;

    const header = [
      'Order ID',
      'Date',
      'Customer',
      'Items',
      'Total',
      'Status',
      'Rejection Reason',
      'Rejection Note',
    ];

    const rows = filteredHistory.map((order) => [
      formatOrderId(order._id),
      formatOrderDate(order.createdAt),
      getCustomerName(order),
      order.items.map((item) => `${item.quantity}x ${item.name}`).join('; '),
      order.totalAmount.toFixed(2),
      getOrderStatusLabel(order.status),
      order.rejectionReason || '',
      order.rejectionNote || '',
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `order-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderRejection = (order: Order) => {
    if (!order.rejectionReason && !order.rejectionNote) {
      return <span className="text-muted-foreground">—</span>;
    }

    return (
      <div className="flex max-w-[220px] flex-col gap-0.5">
        {order.rejectionReason && (
          <span className="text-[11px] font-medium text-destructive">
            {order.rejectionReason}
          </span>
        )}
        {order.rejectionNote && (
          <span className="text-[10px] text-muted-foreground">
            {order.rejectionNote}
          </span>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Skeleton className="h-7 w-44" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-full max-w-md" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Order History</h1>
        <p className="text-sm text-muted-foreground">
          Completed, rejected and cancelled orders.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by order, customer or item..."
            className="h-9 bg-muted/40 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as HistoryFilter)}
          >
            <SelectTrigger className="h-9 w-[160px] bg-muted/40">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            className="h-9 gap-2"
            onClick={handleExport}
            disabled={filteredHistory.length === 0}
          >
            <FileDownIcon className="size-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="border-b bg-muted/20 px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-sm font-bold uppercase tracking-tight">
                Order History
              </CardTitle>
              <CardDescription className="text-xs">
                Log of completed, rejected and cancelled orders.
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-background text-xs font-bold">
              {filteredHistory.length} Total
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                <TableHead className="px-6 py-3">Order</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead className="hidden lg:table-cell">Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden xl:table-cell">Rejection</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHistory.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <InboxIcon className="size-7 text-muted-foreground/50" />
                      <p className="text-sm font-medium text-muted-foreground">
                        {history.length === 0
                          ? 'No order history yet'
                          : 'No orders match your filters'}
                      </p>
                      {(searchQuery || statusFilter !== 'all') && (
                        <Button
                          variant="link"
                          size="sm"
                          onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                          }}
                        >
                          Clear filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredHistory.map((order) => (
                  <TableRow
                    key={order._id}
                    className="text-xs transition-colors hover:bg-muted/30"
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold uppercase tracking-wide">
                          {formatOrderId(order._id)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {getCustomerName(order)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-[11px] text-muted-foreground md:table-cell">
                      {formatOrderDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="hidden text-[11px] font-medium lg:table-cell">
                      {getCustomerName(order)}
                    </TableCell>
                    <TableCell>
                      <p className="max-w-[240px] truncate text-[11px] text-foreground/80">
                        {order.items
                          .map((item) => `${item.quantity}x ${item.name}`)
                          .join(', ')}
                      </p>
                    </TableCell>
                    <TableCell className="font-bold">
                      {formatCurrency(order.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {renderRejection(order)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
