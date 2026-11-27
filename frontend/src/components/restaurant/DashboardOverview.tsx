import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ActivityIcon,
  ArrowRightIcon,
  CheckIcon,
  CreditCardIcon,
  DollarSignIcon,
  InboxIcon,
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
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getRestaurantEarnings,
  type EarningsSummary,
} from '@/api/restaurant.api';
import { OrderStatusBadge } from '@/components/restaurant/OrderStatusBadge';
import { useRestaurantOrders } from '@/hooks/useRestaurantOrders';
import { getApiErrorMessage } from '@/utils/api-error';
import {
  ACTIVE_ORDER_STATUSES,
  formatCurrency,
  formatOrderDate,
  formatOrderId,
  getCustomerName,
} from '@/utils/order-status';

export function DashboardOverview() {
  const { orders, isLoading: ordersLoading } = useRestaurantOrders({
    polling: false,
  });
  const [earnings, setEarnings] = useState<EarningsSummary>({
    totalEarnings: 0,
    orderCount: 0,
  });
  const [earningsLoading, setEarningsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadEarnings = async () => {
      try {
        const data = await getRestaurantEarnings();
        if (!cancelled) setEarnings(data);
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Failed to load earnings'));
      } finally {
        if (!cancelled) setEarningsLoading(false);
      }
    };

    void loadEarnings();

    return () => {
      cancelled = true;
    };
  }, []);

  const isLoading = ordersLoading || earningsLoading;
  const deliveredOrders = orders.filter((order) => order.status === 'delivered');
  const activeOrders = orders.filter((order) =>
    ACTIVE_ORDER_STATUSES.includes(order.status)
  );
  const averageOrderValue =
    deliveredOrders.length > 0
      ? earnings.totalEarnings / deliveredOrders.length
      : 0;

  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return date;
    });

    return days.map((day) => {
      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);

      const dayOrders = orders.filter((order) => {
        const createdAt = new Date(order.createdAt);
        return (
          order.status !== 'created' &&
          createdAt >= day &&
          createdAt < nextDay
        );
      });

      return {
        date: day.toLocaleDateString('en-US', { weekday: 'short' }),
        orders: dayOrders.length,
        delivered: dayOrders.filter((order) => order.status === 'delivered')
          .length,
      };
    });
  }, [orders]);

  const hasChartData = chartData.some((day) => day.orders > 0);
  const recentOrders = orders.slice(0, 5);

  const stats = [
    {
      title: 'Total Revenue',
      value: formatCurrency(earnings.totalEarnings),
      description: `${earnings.orderCount} delivered order${earnings.orderCount === 1 ? '' : 's'}`,
      icon: DollarSignIcon,
    },
    {
      title: 'Delivered Orders',
      value: deliveredOrders.length.toString(),
      description: 'Completed and paid',
      icon: CheckIcon,
    },
    {
      title: 'Active Orders',
      value: activeOrders.length.toString(),
      description: 'Awaiting restaurant action',
      icon: ActivityIcon,
    },
    {
      title: 'Average Order Value',
      value: formatCurrency(averageOrderValue),
      description: 'Per delivered order',
      icon: CreditCardIcon,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Skeleton className="h-7 w-48" />
          <Skeleton className="mt-2 h-4 w-72" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[300px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Dashboard</h1>
        <p className="mt-1.5 text-muted-foreground">
          A snapshot of your restaurant's orders and revenue.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="rounded-2xl shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {stat.title}
              </CardTitle>
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                <stat.icon className="size-4" />
              </span>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold tracking-tight">
                {stat.value}
              </div>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base font-bold">
              Orders — last 7 days
            </CardTitle>
            <CardDescription className="text-xs">
              Daily orders received and delivered.
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5" asChild>
            <Link to="/restaurant/dashboard/orders">
              Live orders
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="px-2 pb-4">
          {hasChartData ? (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--primary)"
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--primary)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    width={28}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--popover)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--popover-foreground)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name="Orders"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#ordersFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="delivered"
                    name="Delivered"
                    stroke="var(--muted-foreground)"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-center">
              <InboxIcon className="size-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                No orders in the last 7 days
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base font-bold">Recent Orders</CardTitle>
            <CardDescription className="text-xs">
              The latest orders across every status.
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5" asChild>
            <Link to="/restaurant/dashboard/history">
              View history
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="text-[10px] uppercase text-muted-foreground hover:bg-transparent">
                <TableHead className="px-6 py-3">Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-32 text-center">
                    <p className="text-sm font-medium text-muted-foreground">
                      No orders yet. New orders will appear here.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                recentOrders.map((order) => (
                  <TableRow key={order._id} className="text-xs">
                    <TableCell className="px-6 py-3 font-mono font-bold">
                      {formatOrderId(order._id)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {getCustomerName(order)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                      {formatOrderDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="font-bold">
                      {formatCurrency(order.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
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
