import { useEffect, useState } from "react";
import {
  FileDownIcon,
  InboxIcon,
  Loader2Icon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableColumnToggle,
  DataTableFilters,
  DataTablePagination,
  DataTableSurface,
  DataTableToolbar,
} from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OrderStatusBadge } from "@/components/restaurant/OrderStatusBadge";
import { useRestaurantOrders } from "@/hooks/useRestaurantOrders";
import {
  getRestaurantOrders,
  type Order,
  type OrderStatus,
  type OwnerOrderStatus,
} from "@/api/restaurant.api";
import { getApiErrorMessage } from "@/utils/api-error";
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getCustomerName,
  getOrderStatusLabel,
} from "@/utils/order-status";

type HistoryFilter =
  | "all"
  | Extract<OrderStatus, "delivered" | "rejected" | "cancelled">;
type HistoryColumn = "date" | "customer" | "rejection";

/** Bounds for the CSV export so a huge history cannot stall the browser. */
const EXPORT_PAGE_SIZE = 50;
const MAX_EXPORT_PAGES = 20;

export function OrderHistory() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<HistoryFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<
    Record<HistoryColumn, boolean>
  >({
    date: true,
    customer: true,
    rejection: true,
  });

  // Debounce the search box so typing does not fire one request per keystroke.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const status =
    statusFilter === "all" ? undefined : (statusFilter as OwnerOrderStatus);

  const { orders, total, totalPages, isLoading } = useRestaurantOrders({
    polling: false,
    query: {
      group: "history",
      status,
      search: search || undefined,
      page,
      limit: pageSize,
    },
  });

  // Keep the page in range when a filter change shrinks the result set.
  // Adjusting during render converges after one extra render without an effect.
  if (totalPages > 0 && page > totalPages) {
    setPage(totalPages);
  }

  const pageOrderIds = orders.map((order) => order._id);
  const allOnPageSelected =
    pageOrderIds.length > 0 && pageOrderIds.every((id) => selectedIds.has(id));
  const someOnPageSelected = pageOrderIds.some((id) => selectedIds.has(id));

  const toggleAllOnPage = (checked: boolean | "indeterminate") => {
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
    checked: boolean | "indeterminate",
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

  const handleExport = async () => {
    if (total === 0 || isExporting) return;

    setIsExporting(true);

    try {
      const rowsToExport: Order[] = [];

      for (let exportPage = 1; exportPage <= MAX_EXPORT_PAGES; exportPage += 1) {
        const result = await getRestaurantOrders({
          group: "history",
          status,
          search: search || undefined,
          page: exportPage,
          limit: EXPORT_PAGE_SIZE,
        });

        rowsToExport.push(...result.orders);

        if (exportPage >= result.totalPages || result.orders.length === 0) {
          break;
        }
      }

      if (rowsToExport.length === 0) return;

      if (rowsToExport.length < total) {
        toast.info(
          `Exported the first ${rowsToExport.length} of ${total} matching orders.`,
        );
      }

      const header = [
        "Order ID",
        "Date",
        "Customer",
        "Items",
        "Total",
        "Status",
        "Rejection Reason",
        "Rejection Note",
      ];

      const rows = rowsToExport.map((order) => [
        formatOrderId(order._id),
        formatOrderDate(order.createdAt),
        getCustomerName(order),
        order.items.map((item) => `${item.quantity}x ${item.name}`).join("; "),
        order.totalAmount.toFixed(2),
        getOrderStatusLabel(order.status),
        order.rejectionReason || "",
        order.rejectionNote || "",
      ]);

      const csv = [header, ...rows]
        .map((row) =>
          row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
        )
        .join("\r\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `order-history-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to export order history"));
    } finally {
      setIsExporting(false);
    }
  };

  const renderRejection = (order: Order) => {
    if (!order.rejectionReason && !order.rejectionNote) {
      return <span className="text-muted-foreground">—</span>;
    }

    return (
      <div className="flex max-w-55 flex-col gap-0.5">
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
        <Skeleton className="h-105 w-full" />
      </div>
    );
  }

  const hasFilters = searchInput.trim().length > 0 || statusFilter !== "all";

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
            <div className="relative w-full sm:w-70">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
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
                  setSearchInput("");
                  setSearch("");
                  setStatusFilter("all");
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
                { id: "date", label: "Date", visible: visibleColumns.date },
                {
                  id: "customer",
                  label: "Customer",
                  visible: visibleColumns.customer,
                },
                {
                  id: "rejection",
                  label: "Rejection",
                  visible: visibleColumns.rejection,
                },
              ]}
              onToggle={toggleColumn}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2"
              onClick={() => void handleExport()}
              disabled={total === 0 || isExporting}
            >
              {isExporting ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <FileDownIcon className="size-4" />
              )}
              {isExporting ? "Exporting…" : "Export CSV"}
            </Button>
          </div>
        </DataTableToolbar>

        {total === 0 ? (
          <DataTableSurface>
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <InboxIcon className="size-7 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                {hasFilters
                  ? "No orders match your filters"
                  : "No order history yet"}
              </p>
              {hasFilters ? (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setStatusFilter("all");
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
                          (someOnPageSelected && "indeterminate")
                        }
                        onCheckedChange={toggleAllOnPage}
                        aria-label="Select all orders on this page"
                      />
                    </TableHead>
                    <TableHead className="w-27.5">Order</TableHead>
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
                  {orders.map((order) => (
                    <TableRow
                      key={order._id}
                      data-state={
                        selectedIds.has(order._id) ? "selected" : undefined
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
                        <p className="max-w-60 truncate text-sm text-muted-foreground">
                          {order.items
                            .map((item) => `${item.quantity}x ${item.name}`)
                            .join(", ")}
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
              page={page}
              totalPages={totalPages}
              total={total}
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
