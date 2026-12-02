import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ActivityIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  InboxIcon,
  MinusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DataTableSurface } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAdminStats } from "@/hooks/useAdminStats";
import { useAdminRestaurants } from "@/hooks/useAdminRestaurants";
import { useAdminOrders } from "@/hooks/useAdminOrders";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminFeedback";
import { AdminOrderStatusBadge } from "@/components/admin/AdminStatusBadge";
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
} from "@/utils/order-status";
import {
  TREND_BADGE_STYLES,
  formatTrendPercent,
  getTrendDirection,
  getTrendSummary,
  percentChange,
  type TrendDirection,
} from "@/utils/trend";

export function DashboardOverview() {
  const navigate = useNavigate();
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
    retry: retryStats,
  } = useAdminStats("30d");

  const {
    data: pendingData,
    isLoading: pendingLoading,
    error: pendingError,
    retry: retryPending,
  } = useAdminRestaurants({
    page: 1,
    limit: 5,
    isApproved: false,
    isActive: true,
  });

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
    retry: retryOrders,
  } = useAdminOrders({ page: 1, limit: 5 });

  const chartData = useMemo(() => {
    if (!stats) return [];

    return stats.series.slice(-7).map((point) => ({
      ...point,
      label: new Date(`${point.date}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
    }));
  }, [stats]);

  const rangeSummary = useMemo(() => {
    if (!stats) {
      return {
        orders: 0,
        revenue: 0,
        ordersChange: null as number | null,
        revenueChange: null as number | null,
      };
    }

    const last7 = stats.series.slice(-7);
    const previous7 = stats.series.slice(-14, -7);
    const sum = (points: typeof stats.series, key: "orders" | "revenue") =>
      points.reduce((total, point) => total + point[key], 0);

    return {
      orders: sum(last7, "orders"),
      revenue: sum(last7, "revenue"),
      ordersChange: percentChange(
        sum(last7, "orders"),
        sum(previous7, "orders"),
      ),
      revenueChange: percentChange(
        sum(last7, "revenue"),
        sum(previous7, "revenue"),
      ),
    };
  }, [stats]);

  const hasChartData = chartData.some(
    (point) => point.orders > 0 || point.revenue > 0,
  );

  if (statsLoading && !stats) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Skeleton className="h-8 w-52" />
          <Skeleton className="mt-2 h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-90 w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-75 w-full" />
          <Skeleton className="h-75 w-full" />
        </div>
      </div>
    );
  }

  const metrics = stats
    ? [
        {
          title: "Total Orders",
          value: stats.totals.orders.toLocaleString(),
          trend: rangeSummary.ordersChange,
          live: false,
          summary: getTrendSummary(rangeSummary.ordersChange),
          description: `${rangeSummary.orders.toLocaleString()} in the last 7 days`,
        },
        {
          title: "Total Revenue",
          value: formatCurrency(stats.totals.revenue),
          trend: rangeSummary.revenueChange,
          live: false,
          summary: getTrendSummary(rangeSummary.revenueChange),
          description: `${formatCurrency(rangeSummary.revenue)} delivered in the last 7 days`,
        },
        {
          title: "Total Users",
          value: stats.totals.users.toLocaleString(),
          trend: null,
          live: true,
          summary: `${stats.totals.pendingApprovals} restaurant approval${stats.totals.pendingApprovals === 1 ? "" : "s"} pending`,
          description: "Registered accounts",
        },
        {
          title: "Active Restaurants",
          value: stats.totals.activeRestaurants.toLocaleString(),
          trend: null,
          live: true,
          summary: "Approved and currently active",
          description: "Serving customers now",
        },
      ]
    : [];

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Dashboard
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          Platform health, approvals and the latest order activity.
        </p>
      </div>

      {statsError && !stats ? (
        <AdminErrorState message={statsError} onRetry={retryStats} />
      ) : null}

      {stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const direction: TrendDirection | "live" = metric.live
              ? "live"
              : getTrendDirection(metric.trend);
            const TrendIcon =
              direction === "down"
                ? TrendingDownIcon
                : direction === "live"
                  ? ActivityIcon
                  : direction === "flat"
                    ? MinusIcon
                    : TrendingUpIcon;
            const badgeClass =
              direction === "live"
                ? "border-border bg-muted/50 text-muted-foreground"
                : TREND_BADGE_STYLES[direction];

            return (
              <Card
                key={metric.title}
                className="gap-4 rounded-2xl py-5 shadow-sm"
              >
                <CardHeader>
                  <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {metric.title}
                  </CardDescription>
                  <CardTitle className="text-3xl font-extrabold tracking-tight tabular-nums">
                    {metric.value}
                  </CardTitle>
                  <CardAction>
                    <Badge
                      variant="outline"
                      className={cn("gap-1 font-semibold", badgeClass)}
                    >
                      <TrendIcon />
                      {metric.live ? "Live" : formatTrendPercent(metric.trend)}
                    </Badge>
                  </CardAction>
                </CardHeader>
                <CardFooter className="flex-col items-start gap-1.5">
                  <div
                    className={cn(
                      "flex items-center gap-2 text-sm font-semibold",
                      direction === "down"
                        ? "text-destructive"
                        : direction === "live"
                          ? "text-muted-foreground"
                          : "text-foreground",
                    )}
                  >
                    {metric.summary}
                    <TrendIcon className="size-4" />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {metric.description}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : null}

      {stats ? (
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">
                Revenue &amp; orders — last 7 days
              </CardTitle>
              <CardDescription className="text-xs">
                Daily order volume with delivered revenue.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link to="/admin/dashboard/analytics">
                Open analytics
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            {hasChartData ? (
              <div className="h-75ll">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    />
                    <YAxis
                      yAxisId="orders"
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      width={32}
                    />
                    <YAxis
                      yAxisId="revenue"
                      orientation="right"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      width={52}
                      tickFormatter={(value) => formatCurrency(Number(value))}
                    />
                    <Tooltip
                      formatter={(value, name) =>
                        name === "Revenue"
                          ? formatCurrency(Number(value))
                          : value
                      }
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "var(--popover-foreground)",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      yAxisId="orders"
                      dataKey="orders"
                      name="Orders"
                      fill="var(--chart-1)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                    <Line
                      yAxisId="revenue"
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="var(--chart-4)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <AdminEmptyState
                icon={InboxIcon}
                title="No activity in the last 7 days"
                description="Orders and delivered revenue will appear here as they happen."
              />
            )}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">
                Restaurant approval queue
              </CardTitle>
              <CardDescription className="text-xs">
                {pendingData
                  ? `${pendingData.total} pending request${pendingData.total === 1 ? "" : "s"}`
                  : "Pending requests that need attention."}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link to="/admin/dashboard/restaurants?status=pending">
                Manage
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-4">
            {pendingError ? (
              <AdminErrorState
                message={pendingError}
                onRetry={retryPending}
                className="border-0"
              />
            ) : pendingLoading && !pendingData ? (
              <div className="flex flex-col gap-3 py-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : pendingData && pendingData.restaurants.length === 0 ? (
              <AdminEmptyState
                icon={CheckCircle2Icon}
                title="No pending approvals"
                description="Every restaurant registration has been reviewed."
              />
            ) : (
              <DataTableSurface>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-4 py-3">Restaurant</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead className="hidden sm:table-cell">
                        Requested
                      </TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingData?.restaurants.map((restaurant) => (
                      <TableRow key={restaurant._id}>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">
                              {restaurant.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {restaurant.city}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">
                              {restaurant.ownerId?.name ?? "Unknown owner"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {restaurant.ownerId?.email ?? "No email"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground sm:table-cell">
                          {formatOrderDate(restaurant.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              navigate(
                                `/admin/dashboard/restaurants?status=pending&search=${encodeURIComponent(restaurant.name)}`,
                              )
                            }
                          >
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableSurface>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">
                Recent orders
              </CardTitle>
              <CardDescription className="text-xs">
                The newest paid orders across the platform.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link to="/admin/dashboard/orders">
                View all
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-4">
            {ordersError ? (
              <AdminErrorState
                message={ordersError}
                onRetry={retryOrders}
                className="border-0"
              />
            ) : ordersLoading && !ordersData ? (
              <div className="flex flex-col gap-3 py-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : ordersData && ordersData.orders.length === 0 ? (
              <AdminEmptyState
                icon={InboxIcon}
                title="No orders yet"
                description="Paid orders will appear here as customers check out."
              />
            ) : (
              <DataTableSurface>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-4 py-3">Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Total
                      </TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordersData?.orders.map((order) => (
                      <TableRow
                        key={order._id}
                        className="cursor-pointer"
                        onClick={() =>
                          navigate(
                            `/admin/dashboard/orders?search=${order._id}`,
                          )
                        }
                      >
                        <TableCell className="px-4 py-3 font-mono text-sm font-semibold">
                          {formatOrderId(order._id)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium">
                              {order.userId?.name ?? "Unknown customer"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {order.restaurantId?.name ?? "Unknown restaurant"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden text-sm font-semibold tabular-nums md:table-cell">
                          {formatCurrency(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <AdminOrderStatusBadge status={order.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableSurface>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
