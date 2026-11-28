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
import {
  ChartBarIcon,
  DollarSignIcon,
  ShoppingBagIcon,
  StoreIcon,
  TrendingUpIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { DataTableSurface } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminFeedback";
import { AdminOrderStatusBadge } from "@/components/admin/AdminStatusBadge";
import { useAdminStats } from "@/hooks/useAdminStats";
import type { AdminStatsRange } from "@/api/admin.api";
import { formatCurrency } from "@/utils/order-status";

const RANGE_OPTIONS: Array<{ value: AdminStatsRange; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

const formatChartDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function AnalyticsView() {
  const { range, setRange, data, isLoading, error, retry } =
    useAdminStats("30d");

  const chartData =
    data?.series.map((point) => ({
      ...point,
      label: formatChartDate(point.date),
    })) ?? [];

  const hasRangeActivity = Boolean(
    data && (data.rangeTotals.orders > 0 || data.rangeTotals.revenue > 0),
  );

  const totalStatusCount =
    data?.statusBreakdown.reduce((sum, entry) => sum + entry.count, 0) ?? 0;

  const deliveredCount =
    data?.statusBreakdown.find((entry) => entry.status === "delivered")
      ?.count ?? 0;

  const averageDeliveredOrderValue =
    data && deliveredCount > 0 ? data.rangeTotals.revenue / deliveredCount : 0;

  const metrics = data
    ? [
        {
          title: "Orders in range",
          value: data.rangeTotals.orders.toLocaleString(),
          description: RANGE_OPTIONS.find((option) => option.value === range)
            ?.label,
          icon: ShoppingBagIcon,
        },
        {
          title: "Delivered revenue",
          value: formatCurrency(data.rangeTotals.revenue),
          description: "Only delivered orders are counted",
          icon: DollarSignIcon,
        },
        {
          title: "Average delivered order",
          value: formatCurrency(averageDeliveredOrderValue),
          description: "Delivered revenue per delivered order",
          icon: TrendingUpIcon,
        },
        {
          title: "Active restaurants",
          value: data.totals.activeRestaurants.toLocaleString(),
          description: "Approved and currently active",
          icon: StoreIcon,
        },
      ]
    : [];

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Revenue, order trends and restaurant performance for the selected
            period.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Range
          </span>
          <Select
            value={range}
            onValueChange={(value) => setRange(value as AdminStatsRange)}
          >
            <SelectTrigger className="h-9 w-40" aria-label="Analytics range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && !data ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : isLoading ? (
        <div className="flex flex-col gap-6">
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
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <Card key={metric.title} className="border shadow-none">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {metric.title}
                  </CardTitle>
                  <metric.icon className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold tracking-tight">
                    {metric.value}
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    {metric.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border shadow-none">
            <CardHeader>
              <CardTitle className="text-sm font-bold">
                Revenue &amp; order trend
              </CardTitle>
              <CardDescription className="text-xs">
                Daily order volume with delivered revenue for the selected
                range.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 pb-4">
              {hasRangeActivity ? (
                <div className="h-80 w-full">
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
                        tick={{
                          fontSize: 11,
                          fill: "var(--muted-foreground)",
                        }}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        yAxisId="orders"
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fill: "var(--muted-foreground)",
                        }}
                        width={32}
                      />
                      <YAxis
                        yAxisId="revenue"
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 11,
                          fill: "var(--muted-foreground)",
                        }}
                        width={56}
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
                        maxBarSize={36}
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
                  icon={ChartBarIcon}
                  title="No activity in this range"
                  description="Orders and delivered revenue will appear here as they happen."
                />
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border shadow-none">
              <CardHeader>
                <CardTitle className="text-sm font-bold">
                  Order status breakdown
                </CardTitle>
                <CardDescription className="text-xs">
                  Distribution of paid orders in the selected range.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.statusBreakdown.length === 0 ? (
                  <AdminEmptyState
                    icon={ShoppingBagIcon}
                    title="No orders to break down"
                    description="Status totals will appear once orders are placed."
                    className="py-8"
                  />
                ) : (
                  <div className="flex flex-col gap-4">
                    {data.statusBreakdown.map((entry) => (
                      <div key={entry.status} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <AdminOrderStatusBadge status={entry.status} />
                          <span className="text-xs font-semibold">
                            {entry.count.toLocaleString()}
                          </span>
                        </div>
                        <Progress
                          value={
                            totalStatusCount > 0
                              ? (entry.count / totalStatusCount) * 100
                              : 0
                          }
                          className="h-1.5"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border shadow-none">
              <CardHeader>
                <CardTitle className="text-sm font-bold">
                  Top restaurants by revenue
                </CardTitle>
                <CardDescription className="text-xs">
                  Highest delivered revenue in the selected range.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-4">
                {data.topRestaurants.length === 0 ? (
                  <AdminEmptyState
                    icon={StoreIcon}
                    title="No delivered revenue yet"
                    description="Restaurant rankings appear after orders are delivered."
                    className="py-8"
                  />
                ) : (
                  <DataTableSurface>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="px-4 py-3">
                            Restaurant
                          </TableHead>
                          <TableHead className="text-right">Orders</TableHead>
                          <TableHead className="text-right">Revenue</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.topRestaurants.map((restaurant, index) => (
                          <TableRow key={restaurant.restaurantId}>
                            <TableCell className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                                  {index + 1}
                                </span>
                                <span className="text-sm font-medium">
                                  {restaurant.name}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                              {restaurant.orders.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right text-sm font-semibold tabular-nums">
                              {formatCurrency(restaurant.revenue)}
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
        </>
      ) : null}
    </div>
  );
}
