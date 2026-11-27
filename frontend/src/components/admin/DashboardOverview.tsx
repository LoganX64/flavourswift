import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  DollarSignIcon,
  InboxIcon,
  ShoppingBagIcon,
  StoreIcon,
  UsersIcon,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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
} from 'recharts';
import { useAdminStats } from '@/hooks/useAdminStats';
import { useAdminRestaurants } from '@/hooks/useAdminRestaurants';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { AdminEmptyState, AdminErrorState } from '@/components/admin/AdminFeedback';
import { AdminOrderStatusBadge } from '@/components/admin/AdminStatusBadge';
import {
  formatCurrency,
  formatOrderDate,
  formatOrderId,
} from '@/utils/order-status';

export function DashboardOverview() {
  const navigate = useNavigate();
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
    retry: retryStats,
  } = useAdminStats('7d');

  const {
    data: pendingData,
    isLoading: pendingLoading,
    error: pendingError,
    retry: retryPending,
  } = useAdminRestaurants({ page: 1, limit: 5, isApproved: false, isActive: true });

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
    retry: retryOrders,
  } = useAdminOrders({ page: 1, limit: 5 });

  const chartData = useMemo(() => {
    if (!stats) return [];

    return stats.series.map((point) => ({
      ...point,
      label: new Date(`${point.date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
    }));
  }, [stats]);

  const hasChartData = chartData.some(
    (point) => point.orders > 0 || point.revenue > 0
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
        <Skeleton className="h-[360px] w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  const metrics = stats
    ? [
        {
          title: 'Total Orders',
          value: stats.totals.orders.toLocaleString(),
          description: `${stats.rangeTotals.orders} in the last 7 days`,
          icon: ShoppingBagIcon,
        },
        {
          title: 'Total Revenue',
          value: formatCurrency(stats.totals.revenue),
          description: `${formatCurrency(stats.rangeTotals.revenue)} delivered in 7 days`,
          icon: DollarSignIcon,
        },
        {
          title: 'Total Users',
          value: stats.totals.users.toLocaleString(),
          description: `${stats.totals.pendingApprovals} restaurant approval${stats.totals.pendingApprovals === 1 ? '' : 's'} pending`,
          icon: UsersIcon,
        },
        {
          title: 'Active Restaurants',
          value: stats.totals.activeRestaurants.toLocaleString(),
          description: 'Approved and currently active',
          icon: StoreIcon,
        },
      ]
    : [];

  return (
    <div className="flex animate-in flex-col gap-6 fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Dashboard</h1>
        <p className="mt-1.5 text-muted-foreground">
          Platform health, approvals and the latest order activity.
        </p>
      </div>

      {statsError && !stats ? (
        <AdminErrorState message={statsError} onRetry={retryStats} />
      ) : null}

      {stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <Card key={metric.title} className="rounded-2xl shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {metric.title}
                </CardTitle>
                <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <metric.icon className="size-4" />
                </span>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tracking-tight">
                  {metric.value}
                </div>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {metric.description}
                </p>
              </CardContent>
            </Card>
          ))}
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
              <div className="h-[300px] w-full">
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
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    />
                    <YAxis
                      yAxisId="orders"
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      width={32}
                    />
                    <YAxis
                      yAxisId="revenue"
                      orientation="right"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      width={52}
                      tickFormatter={(value) => formatCurrency(Number(value))}
                    />
                    <Tooltip
                      formatter={(value, name) =>
                        name === 'Revenue'
                          ? formatCurrency(Number(value))
                          : value
                      }
                      contentStyle={{
                        backgroundColor: 'var(--popover)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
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
                  ? `${pendingData.total} pending request${pendingData.total === 1 ? '' : 's'}`
                  : 'Pending requests that need attention.'}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link to="/admin/dashboard/restaurants?status=pending">
                Manage
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {pendingError ? (
              <AdminErrorState
                message={pendingError}
                onRetry={retryPending}
                className="m-4 border-0"
              />
            ) : pendingLoading && !pendingData ? (
              <div className="flex flex-col gap-3 p-4">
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
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                    <TableHead className="px-4 py-3">Restaurant</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="hidden sm:table-cell">Requested</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingData?.restaurants.map((restaurant) => (
                    <TableRow key={restaurant._id} className="text-xs">
                      <TableCell className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="font-semibold">{restaurant.name}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {restaurant.city}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {restaurant.ownerId?.name ?? 'Unknown owner'}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {restaurant.ownerId?.email ?? 'No email'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                        {formatOrderDate(restaurant.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigate(
                              `/admin/dashboard/restaurants?status=pending&search=${encodeURIComponent(restaurant.name)}`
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
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">Recent orders</CardTitle>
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
          <CardContent className="p-0">
            {ordersError ? (
              <AdminErrorState
                message={ordersError}
                onRetry={retryOrders}
                className="m-4 border-0"
              />
            ) : ordersLoading && !ordersData ? (
              <div className="flex flex-col gap-3 p-4">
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
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                    <TableHead className="px-4 py-3">Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="hidden md:table-cell">Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ordersData?.orders.map((order) => (
                    <TableRow
                      key={order._id}
                      className="cursor-pointer text-xs"
                      onClick={() =>
                        navigate(`/admin/dashboard/orders?search=${order._id}`)
                      }
                    >
                      <TableCell className="px-4 py-3 font-mono font-bold">
                        {formatOrderId(order._id)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {order.userId?.name ?? 'Unknown customer'}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {order.restaurantId?.name ?? 'Unknown restaurant'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden font-semibold md:table-cell">
                        {formatCurrency(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <AdminOrderStatusBadge status={order.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
