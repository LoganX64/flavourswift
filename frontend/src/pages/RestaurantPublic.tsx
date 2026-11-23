import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  Clock,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { DishCard } from '@/components/catalog/dish-card';
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogGridSkeleton,
} from '@/components/catalog/catalog-states';
import { CustomerOrderStatusBadge } from '@/components/user/orders/CustomerOrderStatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerOrders } from '@/hooks/useCustomerOrders';
import { usePublicRestaurant } from '@/hooks/usePublicRestaurant';
import { useReorder } from '@/hooks/useReorder';
import type { Order } from '@/api/order.api';
import {
  formatCurrency,
  formatDeliveryTime,
  restaurantPlaceholder,
} from '@/utils/catalog';
import {
  canReorderCustomerOrder,
  formatOrderDate,
  formatOrderId,
  getOrderRestaurantId,
} from '@/utils/order-status';

function RestaurantNotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-8 flex size-20 items-center justify-center rounded-full bg-primary/10">
        <AlertCircle className="size-10 text-primary" />
      </div>
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight lg:text-4xl">
        Restaurant not found
      </h1>
      <p className="mb-8 max-w-[42rem] text-base text-muted-foreground">
        This restaurant does not exist, is not approved yet, or is no longer
        available.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button asChild size="lg" className="rounded-full px-8">
          <Link to="/restaurants">Browse restaurants</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="rounded-full px-8">
          <Link to="/">Go to Homepage</Link>
        </Button>
      </div>
    </div>
  );
}

function RestaurantPageSkeleton() {
  return (
    <div className="min-h-screen bg-muted/10 pb-10">
      <Skeleton className="h-[180px] w-full rounded-none md:h-[240px]" />
      <div className="container mx-auto px-4 -mt-10 md:-mt-14">
        <div className="rounded-[1.25rem] border bg-card p-5 shadow-xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-start">
            <Skeleton className="size-16 rounded-xl" />
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-3.5 w-72" />
              <Skeleton className="h-3.5 w-52" />
            </div>
          </div>
          <Skeleton className="mt-4 h-16 w-full" />
        </div>
      </div>
      <div className="container mx-auto mt-6 px-4">
        <CatalogGridSkeleton count={6} />
      </div>
    </div>
  );
}

export default function RestaurantPublic() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { restaurant, menu, isLoading, error, notFound, retry } =
    usePublicRestaurant(id);

  const { user, isLoading: isAuthLoading } = useAuth();
  const isCustomer = user?.role === 'customer';
  const {
    orders: customerOrders,
    isLoading: isLoadingPreviousOrders,
    error: previousOrdersError,
  } = useCustomerOrders({
    enabled: !isAuthLoading && isCustomer,
    poll: false,
  });
  const { reorder, reorderingId } = useReorder();

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const previousOrders = useMemo(() => {
    if (!restaurant) return [];

    return customerOrders
      .filter((order) => getOrderRestaurantId(order) === restaurant._id)
      .slice(0, 3);
  }, [customerOrders, restaurant]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    menu.forEach((item) => {
      if (!item.category) return;
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [menu]);

  const filteredMenu = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return menu.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!query) return true;

      return [item.name, item.description, item.category, ...(item.tags ?? [])]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [menu, activeCategory, searchQuery]);

  const hasMenuFilters = searchQuery.trim().length > 0 || activeCategory !== 'all';

  if (isLoading) return <RestaurantPageSkeleton />;
  if (notFound) return <RestaurantNotFound />;

  if (error || !restaurant) {
    return (
      <div className="container mx-auto px-4 py-16">
        <CatalogErrorState
          message={error ?? 'This restaurant could not be loaded.'}
          onRetry={retry}
        />
        <div className="mt-4 text-center">
          <Button asChild variant="ghost" className="font-bold">
            <Link to="/restaurants">Browse restaurants</Link>
          </Button>
        </div>
      </div>
    );
  }

  const clearMenuFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
  };

  const handlePreviousOrderReorder = async (order: Order) => {
    const result = await reorder(order);
    if (result.addedCount > 0) {
      navigate('/cart');
    }
  };

  return (
    <div className="min-h-screen bg-muted/10 pb-10">
      {/* Cover */}
      <div className="relative h-[180px] w-full overflow-hidden bg-muted md:h-[240px]">
        <img
          src={restaurant.imageUrl || restaurantPlaceholder}
          alt={restaurant.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

        <div className="absolute left-3 top-3 z-10">
          <Button
            onClick={() => navigate(-1)}
            variant="secondary"
            size="icon"
            aria-label="Go back"
            className="size-8 rounded-full border-none bg-background/95 text-foreground shadow-lg backdrop-blur-sm transition-all hover:bg-primary hover:text-white"
          >
            <ChevronLeft className="size-4.5" />
          </Button>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-10">
          <h1 className="truncate text-xl font-extrabold tracking-tight text-white drop-shadow md:text-3xl">
            {restaurant.name}
          </h1>
          <p className="mt-1 truncate text-xs font-semibold text-white/85 md:text-sm">
            {restaurant.cuisines.length > 0
              ? restaurant.cuisines.join(' · ')
              : restaurant.city}
          </p>
        </div>
      </div>

      {/* Profile header */}
      <div className="container mx-auto px-4 -mt-10 md:-mt-14 relative z-20">
        <Card className="overflow-hidden rounded-[1.25rem] border-none bg-card/95 py-0 shadow-2xl backdrop-blur-md">
          <CardContent className="p-4 md:p-5">
            <div className="flex flex-col items-center justify-between gap-4 md:flex-row md:items-start">
              <div className="flex w-full flex-col items-center gap-4 text-center md:w-auto md:flex-row md:items-start md:text-left">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 shadow-inner md:size-16">
                  <Store className="size-7 text-primary" />
                </div>

                <div className="flex w-full flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                    <h2 className="text-xl font-extrabold tracking-tight text-foreground font-heading md:text-2xl">
                      {restaurant.name}
                    </h2>
                    {restaurant.rating <= 0 ? (
                      <Badge
                        variant="outline"
                        className="text-[9px] font-bold uppercase tracking-wider"
                      >
                        New
                      </Badge>
                    ) : null}
                  </div>

                  <p className="text-[11px] font-semibold text-muted-foreground md:text-xs">
                    {restaurant.cuisines.length > 0
                      ? restaurant.cuisines.join(', ')
                      : 'Cuisines not listed yet'}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-3.5 pt-0.5 text-[11px] font-bold text-muted-foreground/80 md:justify-start">
                    <div className="flex items-center gap-1">
                      <MapPin className="size-3.5 text-primary" />
                      <span>
                        {restaurant.addressLine}, {restaurant.city},{' '}
                        {restaurant.state} {restaurant.pincode}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid w-full shrink-0 grid-cols-3 justify-items-center gap-2 border-t border-muted pt-3.5 md:w-auto md:border-t-0 md:pt-0">
                <div className="flex w-[80px] flex-col items-center rounded-xl border border-muted/20 bg-muted/40 p-2 shadow-inner md:w-[85px]">
                  <div className="flex items-center gap-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 md:text-sm">
                    {restaurant.rating > 0 ? (
                      <>
                        {restaurant.rating.toFixed(1)}
                        <Star className="size-3.5 fill-current" />
                      </>
                    ) : (
                      'New'
                    )}
                  </div>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-muted-foreground">
                    Rating
                  </span>
                </div>

                <div className="flex w-[80px] flex-col items-center rounded-xl border border-muted/20 bg-muted/40 p-2 shadow-inner md:w-[85px]">
                  <div className="flex items-center gap-0.5 text-xs font-extrabold text-foreground md:text-sm">
                    <Clock className="size-3.5 text-primary" />
                    <span>{restaurant.estimatedDeliveryTime}</span>
                  </div>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-muted-foreground">
                    Minutes
                  </span>
                </div>

                <div className="flex w-[80px] flex-col items-center rounded-xl border border-muted/20 bg-muted/40 p-2 shadow-inner md:w-[85px]">
                  <div className="flex items-center gap-0.5 truncate text-xs font-extrabold text-foreground md:text-sm">
                    <Truck className="size-3.5 shrink-0 text-primary" />
                    <span>
                      {restaurant.deliveryFee === 0
                        ? 'Free'
                        : formatCurrency(restaurant.deliveryFee)}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-muted-foreground">
                    Delivery
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 max-w-4xl border-t border-muted pt-4 text-center text-[11px] leading-relaxed text-muted-foreground/90 md:text-left md:text-xs">
              {restaurant.description || 'No description provided yet.'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Menu workspace */}
      <div className="container mx-auto mt-5 px-4">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <Tabs value={activeCategory} onValueChange={setActiveCategory}>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-3">
                <TabsList className="h-11 w-full max-w-full flex-nowrap justify-start overflow-x-auto rounded-xl border bg-muted/50 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <TabsTrigger
                    value="all"
                    className="shrink-0 rounded-lg px-4 text-xs font-bold"
                  >
                    All ({menu.length})
                  </TabsTrigger>
                  {categories.map((category) => (
                    <TabsTrigger
                      key={category.name}
                      value={category.name}
                      className="shrink-0 rounded-lg px-4 text-xs font-bold"
                    >
                      {category.name} ({category.count})
                    </TabsTrigger>
                  ))}
                </TabsList>

                <div className="relative w-full sm:w-[220px]">
                  <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search dishes..."
                    className="h-9 rounded-lg border-muted-foreground/20 bg-card pl-9 text-xs focus-visible:ring-primary"
                    value={searchQuery}
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      setActiveCategory('all');
                    }}
                  />
                </div>
              </div>

              <TabsContent value={activeCategory} className="outline-none">
                {menu.length === 0 ? (
                  <CatalogEmptyState
                    title="No dishes available"
                    description="This restaurant has not published any available dishes yet."
                  />
                ) : filteredMenu.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredMenu.map((item) => (
                      <DishCard key={item._id} item={item} showRestaurant={false} />
                    ))}
                  </div>
                ) : (
                  <CatalogEmptyState
                    title="No dishes match"
                    description="Try a different search keyword or category."
                    actionLabel={hasMenuFilters ? 'Clear menu filters' : undefined}
                    onAction={hasMenuFilters ? clearMenuFilters : undefined}
                  />
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Right column: real delivery information only */}
          <div className="flex flex-col gap-6">
            <Card className="rounded-2xl border border-muted/50 bg-card py-0 shadow-sm">
              <CardContent className="flex flex-col gap-4 p-5">
                <h3 className="flex items-center gap-2 border-b pb-3 text-base font-extrabold text-foreground">
                  <MapPin className="size-5 text-primary" />
                  Delivery details
                </h3>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Address
                  </span>
                  <p className="text-xs font-bold leading-relaxed text-foreground">
                    {restaurant.addressLine}
                  </p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {restaurant.city}, {restaurant.state} {restaurant.pincode}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t pt-3 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                    <Clock className="size-3.5 text-primary" />
                    Estimated time
                  </span>
                  <span className="font-extrabold text-foreground">
                    {formatDeliveryTime(restaurant.estimatedDeliveryTime)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t pt-3 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                    <Truck className="size-3.5 text-primary" />
                    Delivery fee
                  </span>
                  <span className="font-extrabold text-foreground">
                    {restaurant.deliveryFee === 0
                      ? 'Free'
                      : formatCurrency(restaurant.deliveryFee)}
                  </span>
                </div>

                {restaurant.cuisines.length > 0 ? (
                  <div className="border-t pt-3">
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      Cuisines
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {restaurant.cuisines.map((cuisine) => (
                        <Badge
                          key={cuisine}
                          variant="secondary"
                          className="text-[9px] font-bold uppercase tracking-wide"
                        >
                          {cuisine}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-muted/50 bg-card py-0 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-5">
                <h3 className="text-base font-extrabold text-foreground">
                  Ordering
                </h3>
                <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
                  Add dishes from the menu to build your order. Review your cart
                  and complete checkout whenever you are ready.
                </p>
                <Button asChild className="w-full font-bold">
                  <Link to="/cart">View cart</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-muted/50 bg-card py-0 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-5">
                <h3 className="flex items-center gap-2 border-b pb-3 text-base font-extrabold text-foreground">
                  <ShoppingBag className="size-5 text-primary" />
                  Previous orders
                </h3>

                {isAuthLoading ||
                (isCustomer && isLoadingPreviousOrders) ? (
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-20 w-full rounded-xl" />
                    <Skeleton className="h-20 w-full rounded-xl" />
                  </div>
                ) : !isCustomer ? (
                  <>
                    <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
                      Sign in to see your previous orders from this restaurant
                      and reorder your favourites.
                    </p>
                    <Button asChild variant="outline" className="w-full font-bold">
                      <Link to="/login">Sign in</Link>
                    </Button>
                  </>
                ) : previousOrdersError ? (
                  <p className="text-xs font-semibold text-destructive">
                    {previousOrdersError}
                  </p>
                ) : previousOrders.length === 0 ? (
                  <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
                    You have not ordered from this restaurant yet. Your previous
                    orders will appear here.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {previousOrders.map((order) => (
                      <div
                        key={order._id}
                        className="rounded-xl border border-border bg-background p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {formatOrderId(order._id)}
                          </span>
                          <CustomerOrderStatusBadge status={order.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-semibold text-foreground">
                          {order.items
                            .map((item) => `${item.quantity}× ${item.name}`)
                            .join(', ')}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-dashed border-border pt-2 text-xs">
                          <span className="text-muted-foreground">
                            {formatOrderDate(order.createdAt)}
                          </span>
                          <span className="font-extrabold text-foreground">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </div>
                        {canReorderCustomerOrder(order.status) ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 w-full border-primary/20 font-bold text-primary hover:bg-primary/5"
                            onClick={() => void handlePreviousOrderReorder(order)}
                            disabled={reorderingId === order._id}
                          >
                            {reorderingId === order._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="size-3.5" />
                            )}
                            Reorder
                          </Button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-muted/50 bg-card py-0 shadow-sm">
              <CardContent className="p-5">
                <h3 className="text-sm font-extrabold text-foreground">
                  Menu summary
                </h3>
                <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs">
                  <span className="font-semibold text-muted-foreground">
                    Available dishes
                  </span>
                  <span className="font-extrabold text-foreground">
                    {menu.length}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t pt-3 text-xs">
                  <span className="font-semibold text-muted-foreground">
                    Categories
                  </span>
                  <span className="font-extrabold text-foreground">
                    {categories.length}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
