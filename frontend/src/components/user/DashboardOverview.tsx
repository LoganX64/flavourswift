import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowRightIcon,
  ClockIcon,
  EyeIcon,
  MapPinIcon,
  ShoppingBagIcon,
} from "lucide-react"
import { addressApi, type Address } from "@/api/address.api"
import { PersonalInfo } from "./PersonalInfo"
import { CustomerOrderStatusBadge } from "./orders/CustomerOrderStatusBadge"
import { useCustomerOrders } from "@/hooks/useCustomerOrders"
import { restaurantPlaceholder } from "@/utils/catalog"
import {
  formatCurrency,
  formatOrderDate,
  getOrderRestaurantImage,
  getOrderRestaurantName,
} from "@/utils/order-status"

/** Flat house image used by the default-address card. */
const HOME_ILLUSTRATION = "/assets/Orange-Roofed%20Garden%20Home.png"

export function DashboardOverview({ onTabChange }: { onTabChange: (tab: string) => void }) {
  const [defaultAddress, setDefaultAddress] = useState<Address | null>(null)
  const [loadingAddress, setLoadingAddress] = useState(true)

  const { orders, isLoading: loadingOrders } = useCustomerOrders({
    poll: false,
    limit: 3,
  })
  const recentOrders = orders

  useEffect(() => {
    addressApi.getAll()
      .then((addresses) => {
        const def = addresses.find(a => a.isDefault) || addresses[0] || null;
        setDefaultAddress(def)
      })
      .catch((err) => console.error("Failed to load addresses", err))
      .finally(() => setLoadingAddress(false))
  }, [])

  return (
    <div className="flex flex-col gap-8">
      {/* Personal info + default address */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <PersonalInfo />

        {loadingAddress ? (
          <Skeleton className="h-full min-h-[260px] w-full rounded-2xl" />
        ) : defaultAddress ? (
          <div className="flex h-full flex-col rounded-2xl bg-card p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <MapPinIcon className="size-5 shrink-0 text-primary" />
              <h2 className="text-lg font-bold capitalize tracking-tight">
                {defaultAddress.label} Address
              </h2>
              {defaultAddress.isDefault ? (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  Default
                </span>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col items-center gap-4 py-5 sm:flex-row sm:gap-5">
              <img
                src={HOME_ILLUSTRATION}
                alt=""
                aria-hidden="true"
                className="h-24 w-32 shrink-0 object-contain sm:h-28 sm:w-36"
              />
              <div className="min-w-0 text-center sm:text-left">
                <p className="truncate text-lg font-bold tracking-tight">
                  {defaultAddress.addressLine}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {defaultAddress.city}, {defaultAddress.state} {defaultAddress.pincode}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              className="h-11 w-full gap-2 rounded-lg font-semibold"
              onClick={() => onTabChange("addresses")}
            >
              <MapPinIcon className="size-4" />
              Manage Addresses
            </Button>
          </div>
        ) : (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl bg-card p-6 text-center shadow-sm">
            <img
              src={HOME_ILLUSTRATION}
              alt=""
              aria-hidden="true"
              className="h-20 w-28 object-contain opacity-80"
            />
            <div>
              <p className="font-bold text-foreground">No default address</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add an address so we know where to deliver.
              </p>
            </div>
            <Button
              variant="outline"
              className="mt-1 h-10 gap-2 rounded-lg font-semibold"
              onClick={() => onTabChange("addresses")}
            >
              <MapPinIcon className="size-4" />
              Add an address
            </Button>
          </div>
        )}
      </div>

      {/* Recent orders */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBagIcon className="size-6 shrink-0 text-primary" />
            <h2 className="text-2xl font-extrabold tracking-tight">
              Recent Orders
            </h2>
          </div>
          <Button
            variant="ghost"
            className="h-9 gap-1.5 rounded-lg px-3 font-semibold text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => onTabChange("orders")}
          >
            View All Orders
            <ArrowRightIcon className="size-4" />
          </Button>
        </div>

        {loadingOrders ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-card py-12 text-center shadow-sm">
            <ShoppingBagIcon className="size-8 text-muted-foreground/60" />
            <p className="font-semibold text-foreground">No recent orders</p>
            <p className="text-sm text-muted-foreground">
              Your latest orders will show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {recentOrders.map((order) => {
              const image =
                getOrderRestaurantImage(order) || restaurantPlaceholder

              return (
                <div
                  key={order._id}
                  className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-sm sm:gap-4 sm:p-4"
                >
                  <img
                    src={image}
                    alt=""
                    className="size-14 shrink-0 rounded-xl object-cover sm:size-16"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-bold text-foreground">
                        {getOrderRestaurantName(order)}
                      </span>
                      <CustomerOrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ClockIcon className="size-3.5 shrink-0" />
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-base font-bold tracking-tight sm:text-lg">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-lg px-2.5 font-semibold"
                      onClick={() => onTabChange("orders")}
                    >
                      <EyeIcon className="size-3.5" />
                      View
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
