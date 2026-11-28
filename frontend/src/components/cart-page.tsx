import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Lock,
  LogIn,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDeleteDialog } from "@/components/ConfirmDeleteDialog";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { getApiErrorMessage } from "@/utils/api-error";
import { dishPlaceholder, formatCurrency } from "@/utils/catalog";
import { toast } from "sonner";
import type { CartGroup, CartItem } from "@/api/cart.api";

function CartSkeleton() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <Skeleton className="mb-3 h-12 w-64" />
      <Skeleton className="mb-8 h-4 w-80" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col gap-3 lg:col-span-7 xl:col-span-8">
          {[1, 2].map((group) => (
            <Card key={group} className="rounded-2xl shadow-sm">
              <CardContent className="flex flex-col gap-3 p-4">
                <Skeleton className="h-5 w-48" />
                {[1, 2].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <Skeleton className="size-16 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-8 w-28 rounded-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="space-y-3 p-4">
              <Skeleton className="h-6 w-40" />
              {[1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-4 w-full" />
              ))}
              <Skeleton className="h-12 w-full rounded-xl" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CartItemRow({
  item,
  groupName,
  disabled,
  busy,
  isLast,
  onQuantityChange,
  onRemove,
}: {
  item: CartItem;
  groupName: string;
  disabled: boolean;
  busy: boolean;
  isLast: boolean;
  onQuantityChange: (item: CartItem, quantity: number) => void;
  onRemove: (item: CartItem, groupName: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.22,
        ease: "easeInOut",
      }}
      className="overflow-hidden"
    >
      <div
        className={`flex items-start gap-2.5 py-3 sm:gap-3 ${
          isLast ? "pb-0" : "border-b border-dotted border-border"
        }`}
      >
        <img
          src={item.image || dishPlaceholder}
          alt={item.name}
          className="size-19 shrink-0 rounded-xl object-cover shadow-sm sm:size-20"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="line-clamp-1 text-sm font-bold text-foreground sm:text-base">
              {item.name}
            </h3>
            {!item.isAvailable ? (
              <Badge variant="destructive" className="text-[10px] uppercase">
                Unavailable
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatCurrency(item.price)} each
          </p>
          {!item.isAvailable ? (
            <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-destructive">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              Excluded from totals. Remove it or update your cart to continue.
            </p>
          ) : null}

          <div className="mt-1.5 flex items-center justify-between gap-3">
            {item.isAvailable ? (
              <div
                className={`flex items-center gap-2 rounded-full bg-primary/10 px-1 py-1 transition-opacity duration-150 ${
                  busy ? "opacity-70" : "opacity-100"
                }`}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 rounded-full text-primary hover:bg-primary/20 hover:text-primary"
                  disabled={disabled || busy}
                  onClick={() => onQuantityChange(item, item.quantity - 1)}
                  aria-label={`Decrease ${item.name} quantity`}
                >
                  <Minus className="size-3" />
                </Button>
                <span
                  className="relative flex h-5 w-5 items-center justify-center overflow-hidden text-sm font-bold text-primary tabular-nums"
                  aria-busy={busy}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={item.quantity}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.15,
                        ease: "easeOut",
                      }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      {item.quantity}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6 rounded-full text-primary hover:bg-primary/20 hover:text-primary"
                  disabled={disabled || busy || item.quantity >= 99}
                  onClick={() => onQuantityChange(item, item.quantity + 1)}
                  aria-label={`Increase ${item.name} quantity`}
                >
                  <Plus className="size-3" />
                </Button>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                Quantity: {item.quantity}
              </span>
            )}

            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-foreground">
                {item.isAvailable ? formatCurrency(item.lineTotal) : "—"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                disabled={disabled || busy}
                onClick={() => onRemove(item, groupName)}
                aria-label={`Remove ${item.name}`}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function CartGroupCard({
  group,
  disabled,
  busyItemId,
  onQuantityChange,
  onRemove,
}: {
  group: CartGroup;
  disabled: boolean;
  busyItemId: string | null;
  onQuantityChange: (item: CartItem, quantity: number) => void;
  onRemove: (item: CartItem, groupName: string) => void;
}) {
  const hasAvailableItems = group.items.some((item) => item.isAvailable);

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-sm">
      <CardHeader className="px-4 pb-1 pt-4">
        <CardTitle className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden="true">🍴</span>
          <Link
            to={`/restaurant/${group.restaurantId}`}
            className="hover:text-primary hover:underline"
          >
            {group.restaurantName}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-1">
        <div className="flex flex-col">
          <AnimatePresence initial={false}>
            {group.items.map((item, index) => (
              <CartItemRow
                key={item.menuItemId}
                item={item}
                groupName={group.restaurantName}
                disabled={disabled}
                busy={busyItemId === item.menuItemId}
                isLast={index === group.items.length - 1}
                onQuantityChange={onQuantityChange}
                onRemove={onRemove}
              />
            ))}
          </AnimatePresence>
        </div>

        <Separator className="my-3" />

        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="font-semibold text-foreground">
              {formatCurrency(group.subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Delivery</span>
            <span className="font-semibold text-foreground">
              {group.deliveryFee === 0
                ? "Free"
                : formatCurrency(group.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Tax</span>
            <span className="font-semibold text-foreground">
              {formatCurrency(group.taxAmount)}
            </span>
          </div>
          <div className="flex justify-between font-bold text-foreground">
            <span>Restaurant total</span>
            <span className="text-primary">{formatCurrency(group.total)}</span>
          </div>
        </div>
        {!hasAvailableItems ? (
          <p className="mt-3 text-xs font-medium text-destructive">
            No available items from this restaurant. Its totals are excluded.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    groups,
    summary,
    pendingPayment,
    isLoading,
    isMutating,
    error,
    refreshCart,
    updateItem,
    removeItem,
    clear,
  } = useCart();
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion() ?? false;

  const isGuest = !isAuthenticated;
  const isPending = Boolean(pendingPayment);
  const hasAvailableItems = groups.some((group) =>
    group.items.some((item) => item.isAvailable),
  );
  const isEmpty = groups.length === 0 || summary.itemCount === 0;
  const checkoutDisabled = !hasAvailableItems || isMutating;

  // Keep the cart mounted briefly after the last line disappears so the
  // AnimatePresence exit animation can finish before the empty state swaps in.
  const [emptyDelayPassed, setEmptyDelayPassed] = useState(isEmpty);
  const showEmpty = isEmpty && emptyDelayPassed;

  useEffect(() => {
    if (!isEmpty) {
      const resetTimer = window.setTimeout(() => setEmptyDelayPassed(false), 0);
      return () => window.clearTimeout(resetTimer);
    }

    const timer = window.setTimeout(() => setEmptyDelayPassed(true), 260);
    return () => window.clearTimeout(timer);
  }, [isEmpty]);

  const handleCheckout = () => {
    if (isGuest) {
      navigate("/login", { state: { from: { pathname: "/checkout" } } });
      return;
    }

    navigate("/checkout");
  };

  const handleQuantityChange = async (item: CartItem, nextQuantity: number) => {
    if (isPending) return;

    setBusyItemId(item.menuItemId);
    try {
      if (nextQuantity <= 0) {
        await removeItem(item.menuItemId);
        toast.success(`${item.name} removed from cart`);
      } else {
        await updateItem(item.menuItemId, nextQuantity);
      }
    } catch (caught) {
      toast.error("Could not update cart", {
        description: getApiErrorMessage(caught),
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (item: CartItem, groupName: string) => {
    if (isPending) return;

    setBusyItemId(item.menuItemId);
    try {
      await removeItem(item.menuItemId);
      toast.success(`${item.name} removed from ${groupName}`);
    } catch (caught) {
      toast.error("Could not remove item", {
        description: getApiErrorMessage(caught),
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    try {
      await clear();
      toast.success("Cart cleared");
    } catch (caught) {
      toast.error("Could not clear cart", {
        description: getApiErrorMessage(caught),
      });
    }
  };

  if (isLoading && isEmpty) {
    return <CartSkeleton />;
  }

  if (error && isEmpty) {
    return (
      <div className="container mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="size-8 text-destructive" />
        </div>
        <h2 className="mb-3 text-2xl font-bold">Could not load your cart</h2>
        <p className="mb-8 max-w-md text-muted-foreground">{error}</p>
        <Button onClick={() => void refreshCart()}>Try again</Button>
      </div>
    );
  }

  if (showEmpty) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.2,
          ease: "easeOut",
        }}
        className="container mx-auto flex flex-col items-center px-4 py-16 text-center"
      >
        <div className="mb-6 rounded-full bg-muted p-6">
          <ShoppingCart className="size-16 text-muted-foreground" />
        </div>
        <h2 className="mb-3 text-3xl font-bold">Your cart is empty</h2>
        <p className="mb-8 max-w-md text-muted-foreground">
          Explore restaurants and add your favourite dishes to get started.
        </p>
        <Button asChild size="lg" className="rounded-full px-8">
          <Link to="/restaurants">
            Browse restaurants <ArrowRight className="ml-2 size-5" />
          </Link>
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-6 pb-32 md:px-8 md:py-10 lg:pb-10">
        <div className="mb-6 text-center md:mb-8 md:text-left">
          <h1 className="mb-2 text-4xl font-black tracking-tight text-foreground md:text-5xl">
            Your Cart
          </h1>
          <p className="font-mono text-sm tracking-wider text-muted-foreground md:text-base">
            Review your items before proceeding to checkout.
          </p>
        </div>

        {isGuest ? (
          <Card className="mb-6 gap-0 rounded-2xl bg-primary/5 py-0 shadow-sm">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <LogIn className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-bold text-foreground">
                    You&apos;re shopping as a guest
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Your cart is saved on this device. Sign in to place your
                    order and we&apos;ll merge these items into your account.
                  </p>
                </div>
              </div>
              <Button asChild className="shrink-0">
                <Link to="/login" state={{ from: { pathname: "/checkout" } }}>
                  Sign in to checkout
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {isPending && pendingPayment ? (
          <Card className="mb-6 gap-0 rounded-2xl bg-primary/5 py-0 shadow-sm">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-bold text-foreground">Payment pending</p>
                  <p className="text-sm text-muted-foreground">
                    A demo payment of {formatCurrency(pendingPayment.amount)} is
                    waiting for confirmation. Complete it before changing your
                    cart.
                  </p>
                </div>
              </div>
              <Button asChild className="shrink-0">
                <Link to="/checkout">Complete payment</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {error ? (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2 font-medium text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              {error}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refreshCart()}
            >
              Retry
            </Button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="relative order-1 flex flex-col gap-3 lg:col-span-7 xl:col-span-8">
            <AnimatePresence initial={false} mode="popLayout">
              {groups.map((group) => (
                <motion.div
                  key={group.restaurantId}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.2,
                    ease: "easeOut",
                  }}
                >
                  <CartGroupCard
                    group={group}
                    disabled={isPending}
                    busyItemId={busyItemId}
                    onQuantityChange={handleQuantityChange}
                    onRemove={handleRemove}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="order-3 lg:order-2 lg:col-span-5 xl:col-span-4">
            <Card className="sticky top-24 gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
              <CardHeader className="border-b border-border px-4 pb-3 pt-4">
                <CardTitle className="text-lg font-bold">
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 px-4 pb-4 pt-4">
                <div className="flex flex-col gap-2.5 font-mono text-sm text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Items ({summary.itemCount})</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Delivery Fee</span>
                    <span className="font-medium text-foreground">
                      {summary.deliveryFee === 0
                        ? "Free"
                        : formatCurrency(summary.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Taxes & Fees</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(summary.taxAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-dotted border-border pt-4">
                  <span className="text-base font-bold text-foreground">
                    Total
                  </span>
                  <span className="text-2xl font-black tracking-tight text-primary">
                    {formatCurrency(summary.total)}
                  </span>
                </div>

                {!hasAvailableItems ? (
                  <p className="text-xs font-medium text-destructive">
                    Your cart has no available items. Remove unavailable items
                    and add something new before checking out.
                  </p>
                ) : null}
              </CardContent>

              <CardFooter className="hidden flex-col gap-2.5 px-4 pb-4 lg:flex">
                <Button
                  className="flex h-12 w-full items-center justify-between rounded-xl px-5 text-base font-bold shadow-md"
                  disabled={checkoutDisabled}
                  onClick={handleCheckout}
                >
                  <span>
                    {isGuest
                      ? "Sign in to Checkout"
                      : isPending
                        ? "Complete payment"
                        : "Proceed to Checkout"}
                  </span>
                  <ArrowRight className="size-5" />
                </Button>

                {isPending ? (
                  <Button variant="outline" className="w-full" disabled>
                    Cart editing is locked by the pending payment
                  </Button>
                ) : (
                  <ConfirmDeleteDialog
                    title="Clear your cart?"
                    description="This removes every item from your cart. This action cannot be undone."
                    confirmLabel="Clear cart"
                    onConfirm={() => void handleClear()}
                  >
                    <Button
                      variant="outline"
                      className="w-full text-destructive hover:text-destructive"
                      disabled={isMutating}
                    >
                      <Trash2 className="mr-2 size-4" />
                      Clear cart
                    </Button>
                  </ConfirmDeleteDialog>
                )}

                <p className="mt-2 text-center text-xs text-muted-foreground">
                  {isGuest
                    ? "Sign in to place your order. Your guest cart stays saved on this device."
                    : "By proceeding, you agree to our Terms of Service."}
                </p>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>

      <div className="fixed bottom-15 left-0 right-0 z-40 flex items-center justify-between border-t border-border bg-background p-4 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] md:bottom-0 lg:hidden">
        <div className="flex flex-col">
          <span className="font-mono text-xs font-medium tracking-wide text-muted-foreground">
            TOTAL
          </span>
          <span className="mt-1 text-2xl font-black leading-none text-primary">
            {formatCurrency(summary.total)}
          </span>
        </div>
        <Button
          className="flex h-14 items-center gap-2 rounded-2xl px-8 font-bold shadow-md"
          disabled={checkoutDisabled}
          onClick={handleCheckout}
        >
          {isGuest
            ? "Sign in to checkout"
            : isPending
              ? "Complete payment"
              : "Checkout"}
          <ArrowRight className="size-5" />
        </Button>
      </div>
    </div>
  );
}
