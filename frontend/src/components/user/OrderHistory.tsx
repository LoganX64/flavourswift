import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { SearchIcon, ShoppingBagIcon } from "lucide-react";
import type { CustomerOrderGroup, Order } from "@/api/order.api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CancelOrderDialog } from "@/components/user/orders/CancelOrderDialog";
import { CustomerOrderCard } from "@/components/user/orders/CustomerOrderCard";
import { OrderDetailsDialog } from "@/components/user/orders/OrderDetailsDialog";
import { OrderPagination } from "@/components/user/orders/OrderPagination";
import { useCustomerOrders } from "@/hooks/useCustomerOrders";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";

type OrderFilter = "All" | "Active" | "Delivered" | "Cancelled";

const FILTER_GROUPS: Record<OrderFilter, CustomerOrderGroup> = {
  All: "all",
  Active: "active",
  Delivered: "delivered",
  Cancelled: "closed",
};

const PAGE_SIZE = 5;

export function OrderHistory() {
  const navigate = useNavigate();

  const [filter, setFilter] = useState<OrderFilter>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const {
    orders,
    page: currentPage,
    totalPages,
    isLoading,
    isPaging,
    error,
    cancellingId,
    reorderingId,
    retry,
    cancelOrder,
    reorder,
  } = useCustomerOrders({
    page,
    limit: PAGE_SIZE,
    group: FILTER_GROUPS[filter],
    search: debouncedSearch || undefined,
  });

  const reduceMotion = useReducedMotion();
  const isUnfilteredEmpty = filter === "All" && debouncedSearch.length === 0;

  const resultsState =
    isLoading && orders.length === 0
      ? "loading"
      : error && orders.length === 0
        ? "error"
        : orders.length === 0
          ? "empty"
          : "list";

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: reduceMotion ? 0 : 0.18,
        staggerChildren: reduceMotion ? 0 : 0.05,
      },
    },
    exit: { opacity: 0, transition: { duration: reduceMotion ? 0 : 0.12 } },
  };

  const cardVariants: Variants = {
    hidden: reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.22, ease: "easeOut" },
    },
    exit: { opacity: 0, transition: { duration: reduceMotion ? 0 : 0.1 } },
  };

  const resultsClassName =
    resultsState === "list"
      ? "flex flex-col gap-4"
      : resultsState === "loading"
        ? "flex flex-col gap-3"
        : undefined;

  const detailsOrder = detailsOrderId
    ? (orders.find((order) => order._id === detailsOrderId) ?? null)
    : null;

  const handleReorder = async (order: Order) => {
    const result = await reorder(order);
    if (result.addedCount > 0) {
      navigate("/cart");
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await cancelOrder(cancelTarget._id);
    setCancelTarget(null);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Card className="w-full rounded-2xl">
      <CardHeader>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <CardTitle className="text-2xl font-bold">Order History</CardTitle>
            <CardDescription>
              Track and manage your previous orders
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <SearchIcon className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search orders…"
                className="w-full pl-8 sm:w-50 lg:w-65"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Button variant="outline" asChild>
              <Link to="/orders">View all orders</Link>
            </Button>
          </div>
        </div>
        <div className="mt-4">
          <Tabs
            value={filter}
            onValueChange={(value) => {
              setFilter(value as OrderFilter);
              setPage(1);
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 lg:w-105">
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value="Active">Active</TabsTrigger>
              <TabsTrigger value="Delivered">Delivered</TabsTrigger>
              <TabsTrigger value="Cancelled">Cancelled</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent>
        {error && orders.length > 0 ? (
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-destructive">{error}</span>
            <Button variant="outline" size="sm" onClick={() => void retry()}>
              Retry
            </Button>
          </div>
        ) : null}

        <div ref={listTopRef} className="scroll-mt-24">
          <div
            className={cn(
              "transition-opacity duration-200",
              isPaging && "pointer-events-none opacity-60",
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${filter}:${resultsState}`}
                className={resultsClassName}
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {resultsState === "loading" ? (
                  [1, 2, 3].map((index) => (
                    <motion.div key={index} variants={cardVariants}>
                      <Skeleton className="h-28 w-full rounded-2xl" />
                    </motion.div>
                  ))
                ) : resultsState === "error" ? (
                  <div className="flex flex-col items-center gap-4 py-16 text-center">
                    <p className="font-semibold text-destructive">{error}</p>
                    <Button onClick={() => void retry()}>Try again</Button>
                  </div>
                ) : resultsState === "empty" ? (
                  <div className="flex flex-col items-center gap-4 py-20 text-center text-muted-foreground">
                    <div className="flex size-16 items-center justify-center rounded-full bg-muted">
                      <ShoppingBagIcon className="size-8" />
                    </div>
                    <div>
                      <p className="font-medium">
                        {isUnfilteredEmpty
                          ? "No orders yet"
                          : "No orders found"}
                      </p>
                      <p className="mt-1 text-sm">
                        {isUnfilteredEmpty
                          ? "Your order history will appear here once you place an order."
                          : "Try a different tab or clear your search."}
                      </p>
                    </div>
                    {isUnfilteredEmpty ? (
                      <Button asChild>
                        <Link to="/restaurants">Browse restaurants</Link>
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setFilter("All");
                          setSearch("");
                          setPage(1);
                        }}
                      >
                        Clear filters
                      </Button>
                    )}
                  </div>
                ) : (
                  <div
                    key={currentPage}
                    className="flex animate-in flex-col gap-4 fade-in duration-200"
                  >
                    {orders.map((order) => (
                      <motion.div key={order._id} variants={cardVariants}>
                        <CustomerOrderCard
                          order={order}
                          onViewDetails={(selected) =>
                            setDetailsOrderId(selected._id)
                          }
                          onTrackOrder={(selected) =>
                            setDetailsOrderId(selected._id)
                          }
                          onCancel={setCancelTarget}
                          onReorder={(selected) => void handleReorder(selected)}
                          isCancelling={cancellingId === order._id}
                          isReordering={reorderingId === order._id}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {resultsState === "list" ? (
          <OrderPagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        ) : null}
      </CardContent>

      <OrderDetailsDialog
        order={detailsOrder}
        open={Boolean(detailsOrder)}
        onOpenChange={(open) => {
          if (!open) setDetailsOrderId(null);
        }}
        onCancel={(order) => setCancelTarget(order)}
        onReorder={(order) => void handleReorder(order)}
        isCancelling={Boolean(
          detailsOrder && cancellingId === detailsOrder._id,
        )}
        isReordering={Boolean(
          detailsOrder && reorderingId === detailsOrder._id,
        )}
      />

      <CancelOrderDialog
        order={cancelTarget}
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onConfirm={() => void handleConfirmCancel()}
        isCancelling={Boolean(
          cancelTarget && cancellingId === cancelTarget._id,
        )}
      />
    </Card>
  );
}
