import { useMemo, useState } from 'react';
import {
  FileDownIcon,
  InboxIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DataTableColumnToggle,
  DataTableFilters,
  DataTablePagination,
  DataTableSurface,
  DataTableToolbar,
} from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
type HistoryColumn = 'date' | 'customer' | 'rejection';

export function OrderHistory() {
  const { orders, isLoading } = useRestaurantOrders({ polling: false });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<HistoryFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleColumns, setVisibleColumns] = useState<
    Record<HistoryColumn, boolean>
  >({
    date: true,
    customer: true,
    rejection: true,
  });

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

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedHistory = useMemo(
    () =>
      filteredHistory.slice(
        (safePage - 1) * pageSize,
        (safePage - 1) * pageSize + pageSize
      ),
    [filteredHistory, pageSize, safePage]
  );

  const pageOrderIds = pagedHistory.map((order) => order._id);
  const allOnPageSelected =
    pageOrderIds.length > 0 &&
    pageOrderIds.every((id) => selectedIds.has(id));
  const someOnPageSelected = pageOrderIds.some((id) => selectedIds.has(id));

  const toggleAllOnPage = (checked: boolean | 'indeterminate') => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const id of pageOrderIds) {
        if (checked === true) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  };

  const toggleRowSelection = (
    orderId: string,
    checked: boolean | 'indeterminate'
  ) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked === true) {
        next.add(orderId);
      } else {
        next.delete(orderId);
      }
      return next;
    });
  };

  const toggleColumn = (columnId: string) => {
    setVisibleColumns((current) => ({
      ...current,
      [columnId as HistoryColumn]: !current[columnId as HistoryColumn],
    }));
  };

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
          <span className="text-xs font-medium text-destructive">
            {order.rejectionReason}
          </span>
        )}
        {order.rejectionNote && (
          <span className="text-[11px] text-muted-foreground">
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

  const hasFilters = searchQuery.trim().length > 0 || statusFilter !== 'all';

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Order History</h1>
        <p className="text-sm text-muted-foreground">
          Completed, rejected and cancelled orders.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <DataTableToolbar>
          <DataTableFilters>
            <div className="relative w-full sm:w-[280px]">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by order, customer or item…"
                className="h-9 w-full pl-9"
                aria-label="Search order history"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as HistoryFilter);
                setPage(1);
              }}
            >
              <SelectTrigger
                className="h-9 w-full sm:w-40"
                aria-label="Filter by status"
              >
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPage(1);
                }}
                className="h-9 gap-1.5 text-muted-foreground"
              >
                Reset
                <XIcon className="size-3.5" />
              </Button>
            ) : null}
          </DataTableFilters>

          <div className="flex items-center gap-2">
            <DataTableColumnToggle
              columns={[
                { id: 'date', label: 'Date', visible: visibleColumns.date },
                {
                  id: 'customer',
                  label: 'Customer',
                  visible: visibleColumns.customer,
                },
                {
                  id: 'rejection',
                  label: 'Rejection',
                  visible: visibleColumns.rejection,
                },
              ]}
              onToggle={toggleColumn}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2"
              onClick={handleExport}
              disabled={filteredHistory.length === 0}
            >
              <FileDownIcon className="size-4" />
              Export CSV
            </Button>
          </div>
        </DataTableToolbar>

        {filteredHistory.length === 0 ? (
          <DataTableSurface>
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <InboxIcon className="size-7 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                {history.length === 0
                  ? 'No order history yet'
                  : 'No orders match your filters'}
              </p>
              {hasFilters ? (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          </DataTableSurface>
        ) : (
          <>
            <DataTableSurface>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={
                          allOnPageSelected ||
                          (someOnPageSelected && 'indeterminate')
                        }
                        onCheckedChange={toggleAllOnPage}
                        aria-label="Select all orders on this page"
                      />
                    </TableHead>
                    <TableHead className="w-[110px]">Order</TableHead>
                    {visibleColumns.date ? <TableHead>Date</TableHead> : null}
                    {visibleColumns.customer ? (
                      <TableHead>Customer</TableHead>
                    ) : null}
                    <TableHead>Items</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    {visibleColumns.rejection ? (
                      <TableHead>Rejection</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedHistory.map((order) => (
                    <TableRow
                      key={order._id}
                      data-state={
                        selectedIds.has(order._id) ? 'selected' : undefined
                      }
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(order._id)}
                          onCheckedChange={(checked) =>
                            toggleRowSelection(order._id, checked)
                          }
                          aria-label={`Select order ${formatOrderId(order._id)}`}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm font-semibold">
                        {formatOrderId(order._id)}
                      </TableCell>
                      {visibleColumns.date ? (
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatOrderDate(order.createdAt)}
                        </TableCell>
                      ) : null}
                      {visibleColumns.customer ? (
                        <TableCell className="text-sm font-medium">
                          {getCustomerName(order)}
                        </TableCell>
                      ) : null}
                      <TableCell>
                        <p className="max-w-[240px] truncate text-sm text-muted-foreground">
                          {order.items
                            .map((item) => `${item.quantity}x ${item.name}`)
                            .join(', ')}
                        </p>
                      </TableCell>
                      <TableCell className="text-right text-sm font-semibold tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={order.status} />
                      </TableCell>
                      {visibleColumns.rejection ? (
                        <TableCell>{renderRejection(order)}</TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableSurface>

            <DataTablePagination
              page={safePage}
              totalPages={totalPages}
              total={filteredHistory.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              itemLabel="order"
              selectedCount={selectedIds.size}
            />
          </>
        )}
      </div>
    </div>
  );
}
