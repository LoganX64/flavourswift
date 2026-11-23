import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Circle,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Wallet,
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCheckout } from "@/hooks/useCheckout";
import { dishPlaceholder, formatCurrency } from "@/utils/catalog";

function CheckoutSkeleton() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <Skeleton className="mb-3 h-12 w-56" />
      <Skeleton className="mb-10 h-4 w-80" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8">
          {[1, 2].map((card) => (
            <Card key={card} className="rounded-3xl">
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <Card className="rounded-3xl">
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-7 w-40" />
              {[1, 2, 3, 4, 5].map((row) => (
                <Skeleton key={row} className="h-5 w-full" />
              ))}
              <Skeleton className="h-14 w-full rounded-2xl" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PaymentOption({
  id,
  icon: Icon,
  title,
  description,
  selected,
  onSelect,
}: {
  id: string;
  icon: typeof CreditCard;
  title: string;
  description: string;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      aria-pressed={selected}
      className={`flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
        selected
          ? 'border-primary bg-primary/5'
          : 'border-muted bg-background hover:border-primary/50'
      }`}
    >
      <div className="mt-0.5 shrink-0">
        {selected ? (
          <CheckCircle2 className="size-5 text-primary" />
        ) : (
          <Circle className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1">
        <div className="mb-1 flex items-center gap-2">
          <Icon
            className={`size-5 ${selected ? 'text-primary' : 'text-muted-foreground'}`}
          />
          <span
            className={`font-semibold ${selected ? 'text-primary' : 'text-foreground'}`}
          >
            {title}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </button>
  );
}

export function CheckoutPage() {
  const {
    profileComplete,
    hasName,
    hasPhone,
    hasAddress,
    addresses,
    isLoadingData,
    addressError,
    reloadAddresses,
    activeAddressId,
    setSelectedAddressId,
    instructions,
    setInstructions,
    groups,
    summary,
    pendingPayment,
    isCartLoading,
    cartError,
    hasAvailableItems,
    hasUnavailableItems,
    isSubmitting,
    paymentSession,
    isPaymentOpen,
    setIsPaymentOpen,
    payingOutcome,
    successState,
    failureState,
    placeOrder,
    confirmPayment,
    resumePendingPayment,
    retryPayment,
    refreshCart,
  } = useCheckout();

  const [paymentMethod, setPaymentMethod] = useState('card');

  if (successState) {
    return (
      <div className="container mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-12">
        <Card className="w-full rounded-3xl text-center shadow-lg">
          <CardContent className="flex flex-col items-center gap-4 p-8 sm:p-12">
            <div className="flex size-20 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="size-11 text-primary" />
            </div>
            <h1 className="text-3xl font-black tracking-tight">Payment successful</h1>
            <p className="max-w-md text-muted-foreground">
              Your demo payment was confirmed and{' '}
              {successState.orderCount}{' '}
              {successState.orderCount === 1 ? 'order was' : 'orders were'} placed
              with the restaurant.
            </p>
            <div className="w-full rounded-2xl bg-muted p-4 text-sm">
              <div className="flex justify-between gap-4 py-1">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold">{formatCurrency(successState.amount)}</span>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <span className="text-muted-foreground">Orders</span>
                <span className="font-bold">{successState.orderCount}</span>
              </div>
              <div className="flex flex-col gap-1 border-t pt-2 text-left sm:flex-row sm:items-center sm:justify-between">
                <span className="text-muted-foreground">Payment ID</span>
                <span className="break-all font-mono text-xs font-semibold">
                  {successState.paymentId}
                </span>
              </div>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild>
                <Link to="/profile?tab=orders">View orders</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/restaurants">Continue shopping</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (failureState) {
    return (
      <div className="container mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-12">
        <Card className="w-full rounded-3xl text-center shadow-lg">
          <CardContent className="flex flex-col items-center gap-4 p-8 sm:p-12">
            <div className="flex size-20 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="size-11 text-destructive" />
            </div>
            <h1 className="text-3xl font-black tracking-tight">Payment failed</h1>
            <p className="max-w-md text-muted-foreground">
              The demo payment did not go through. Your cart is unchanged and no
              order was placed.
            </p>
            <div className="w-full rounded-2xl bg-muted p-4 text-sm">
              <div className="flex justify-between gap-4 py-1">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold">{formatCurrency(failureState.amount)}</span>
              </div>
              <div className="flex flex-col gap-1 border-t pt-2 text-left sm:flex-row sm:items-center sm:justify-between">
                <span className="text-muted-foreground">Payment ID</span>
                <span className="break-all font-mono text-xs font-semibold">
                  {failureState.paymentId}
                </span>
              </div>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <Button onClick={() => void retryPayment()} disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : null}
                Try payment again
              </Button>
              <Button variant="outline" asChild>
                <Link to="/cart">Back to cart</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoadingData || (isCartLoading && groups.length === 0)) {
    return <CheckoutSkeleton />;
  }

  if (cartError && groups.length === 0) {
    return (
      <div className="container mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="size-8 text-destructive" />
        </div>
        <h1 className="mb-3 text-2xl font-bold">Could not load your cart</h1>
        <p className="mb-8 max-w-md text-muted-foreground">{cartError}</p>
        <Button onClick={() => void refreshCart()}>Try again</Button>
      </div>
    );
  }

  if (groups.length === 0 || summary.itemCount === 0) {
    return (
      <div className="container mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-6 rounded-full bg-muted p-6">
          <ShoppingBag className="size-14 text-muted-foreground" />
        </div>
        <h1 className="mb-3 text-3xl font-bold">Your cart is empty</h1>
        <p className="mb-8 max-w-md text-muted-foreground">
          Add some dishes from a restaurant before checking out.
        </p>
        <Button asChild>
          <Link to="/restaurants">Browse restaurants</Link>
        </Button>
      </div>
    );
  }

  const primaryDisabled =
    isSubmitting ||
    !profileComplete ||
    !activeAddressId ||
    (!pendingPayment && (!hasAvailableItems || hasUnavailableItems));

  const handlePrimaryAction = () => {
    if (paymentSession) {
      setIsPaymentOpen(true);
      return;
    }
    if (pendingPayment) {
      resumePendingPayment();
      return;
    }
    void placeOrder();
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-8 pb-32 md:px-8 md:py-12 lg:pb-12">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="-ml-2 shrink-0 rounded-full hover:bg-muted" asChild>
              <Link to="/cart" aria-label="Back to cart">
                <ArrowLeft className="size-6" />
              </Link>
            </Button>
            <div>
              <h1 className="mb-2 text-4xl font-black tracking-tight text-foreground md:text-5xl">
                Checkout
              </h1>
              <p className="font-mono text-sm tracking-wider text-muted-foreground md:text-base">
                Confirm your delivery details and demo payment.
              </p>
            </div>
          </div>
        </div>

        {pendingPayment && !paymentSession ? (
          <Card className="mb-8 border-primary/30 bg-primary/5">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-bold">A payment is already pending</p>
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(pendingPayment.amount)} is waiting for demo
                    confirmation. Resume it instead of creating a second order.
                  </p>
                </div>
              </div>
              <Button className="shrink-0" onClick={resumePendingPayment}>
                Resume payment
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8">
            {!profileComplete ? (
              <Card className="rounded-3xl border-destructive/30 bg-destructive/5">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg text-destructive">
                    <AlertTriangle className="size-5" />
                    Complete your profile to check out
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    The backend requires a name, phone number and a saved
                    delivery address before an order can be placed.
                  </p>
                  <div className="flex flex-col gap-2 text-sm">
                    <span className={hasName ? 'text-muted-foreground' : 'font-semibold text-destructive'}>
                      {hasName ? '✓ Name saved' : '• Add your name'}
                    </span>
                    <span className={hasPhone ? 'text-muted-foreground' : 'font-semibold text-destructive'}>
                      {hasPhone ? '✓ Phone number saved' : '• Add a phone number'}
                    </span>
                    <span className={hasAddress ? 'text-muted-foreground' : 'font-semibold text-destructive'}>
                      {hasAddress ? '✓ Delivery address saved' : '• Add a delivery address'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    {!hasName || !hasPhone ? (
                      <Button asChild size="sm">
                        <Link to="/profile?tab=personal">Update profile</Link>
                      </Button>
                    ) : null}
                    {!hasAddress ? (
                      <Button asChild size="sm" variant={!hasName || !hasPhone ? 'outline' : 'default'}>
                        <Link to="/profile?tab=addresses">Add an address</Link>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <Card className="overflow-hidden rounded-3xl border-border shadow-sm">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2 text-xl font-bold">
                    <MapPin className="size-5 text-primary" /> Delivery details
                  </CardTitle>
                  <Button variant="ghost" size="sm" asChild className="h-8 rounded-full px-3 text-primary hover:bg-primary/10">
                    <Link to="/profile?tab=addresses">
                      <Plus className="mr-2 size-4" /> Add address
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-6 pt-6">
                {addressError ? (
                  <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-medium text-destructive">{addressError}</span>
                    <Button variant="outline" size="sm" onClick={() => void reloadAddresses()}>
                      Retry
                    </Button>
                  </div>
                ) : null}

                {addresses.length > 0 ? (
                  <div className="flex flex-col gap-3" role="radiogroup" aria-label="Delivery address">
                    {addresses.map((address) => {
                      const selected = activeAddressId === address._id;
                      return (
                        <button
                          key={address._id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setSelectedAddressId(address._id)}
                          className={`flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
                            selected
                              ? 'border-primary bg-primary/5'
                              : 'border-muted bg-background hover:border-primary/50'
                          }`}
                        >
                          <div className="mt-0.5 shrink-0">
                            {selected ? (
                              <CheckCircle2 className="size-5 text-primary" />
                            ) : (
                              <Circle className="size-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                              <span className="font-bold capitalize">{address.label}</span>
                              {address.isDefault ? (
                                <Badge variant="secondary" className="text-[10px] uppercase">
                                  Default
                                </Badge>
                              ) : null}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {address.addressLine}
                              <br />
                              {address.city}, {address.state} {address.pincode}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : !addressError ? (
                  <p className="text-sm text-muted-foreground">
                    No saved addresses yet. Add one from your profile to continue.
                  </p>
                ) : null}

                <div className="flex flex-col gap-2">
                  <Label htmlFor="delivery-instructions">
                    Delivery instructions (optional)
                  </Label>
                  <Textarea
                    id="delivery-instructions"
                    placeholder="E.g., leave at the door, ring the bell..."
                    className="min-h-24 rounded-xl border-muted bg-muted/40"
                    maxLength={300}
                    value={instructions}
                    onChange={(event) => setInstructions(event.target.value)}
                  />
                  <span className="self-end text-xs text-muted-foreground">
                    {instructions.length}/300
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-3xl border-border shadow-sm">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <CardTitle className="flex items-center gap-2 text-xl font-bold">
                  <Wallet className="size-5 text-primary" /> Payment method
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 pt-6">
                <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-bold">Demo payment — no real charge</p>
                    <p className="text-xs text-muted-foreground">
                      The selected label is for display only. The server records a
                      mock payment and waits for demo confirmation.
                    </p>
                  </div>
                </div>

                <PaymentOption
                  id="card"
                  icon={CreditCard}
                  title="Credit / Debit Card"
                  description="Demo card payment — no card details are collected or charged."
                  selected={paymentMethod === 'card'}
                  onSelect={setPaymentMethod}
                />
                <PaymentOption
                  id="cash"
                  icon={Banknote}
                  title="Cash on Delivery"
                  description="Demo flow only. The order is still confirmed through the demo payment step."
                  selected={paymentMethod === 'cash'}
                  onSelect={setPaymentMethod}
                />
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <Card className="sticky top-28 overflow-hidden rounded-3xl border-0 bg-card shadow-lg">
              <CardHeader className="border-b bg-muted/30 pb-5">
                <CardTitle className="text-xl font-bold">Order summary</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-6 px-6 pt-6">
                <div className="no-scrollbar flex max-h-[300px] flex-col gap-4 overflow-y-auto pr-2">
                  {groups.flatMap((group) =>
                    group.items.map((item) => (
                      <div key={item.menuItemId} className="flex items-center gap-3">
                        <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                          <img
                            src={item.image || dishPlaceholder}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="line-clamp-1 text-sm font-semibold">{item.name}</p>
                            {!item.isAvailable ? (
                              <Badge variant="destructive" className="text-[9px] uppercase">
                                Unavailable
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {group.restaurantName} · Qty {item.quantity}
                          </p>
                        </div>
                        <div className="shrink-0 text-sm font-bold">
                          {item.isAvailable ? formatCurrency(item.lineTotal) : '—'}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <Separator />

                <div className="flex flex-col gap-3 font-mono text-sm text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Subtotal ({summary.itemCount} items)</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Delivery fee</span>
                    <span className="font-medium text-foreground">
                      {summary.deliveryFee === 0
                        ? 'Free'
                        : formatCurrency(summary.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Taxes & fees</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(summary.taxAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-dotted pt-4">
                  <span className="text-lg font-bold text-foreground">Total</span>
                  <span className="text-3xl font-black tracking-tight text-primary">
                    {formatCurrency(summary.total)}
                  </span>
                </div>

                {hasUnavailableItems && !pendingPayment ? (
                  <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-xs font-medium text-destructive">
                    Your cart contains unavailable items. Remove them from the{' '}
                    <Link to="/cart" className="underline">
                      cart
                    </Link>{' '}
                    before placing this order.
                  </div>
                ) : null}

                {!hasAvailableItems ? (
                  <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-xs font-medium text-destructive">
                    Your cart has no available items.
                  </div>
                ) : null}
              </CardContent>

              <CardFooter className="hidden flex-col gap-3 px-6 pb-6 lg:flex">
                <Button
                  className="h-14 w-full rounded-2xl text-lg font-bold shadow-md"
                  disabled={primaryDisabled}
                  onClick={handlePrimaryAction}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 size-5 animate-spin" />
                      Placing order...
                    </>
                  ) : pendingPayment ? (
                    'Complete pending payment'
                  ) : (
                    `Place order • ${formatCurrency(summary.total)}`
                  )}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  By placing your order, you agree to our Terms of Service and
                  Privacy Policy.
                </p>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>

      <div className="fixed bottom-[60px] left-0 right-0 z-40 border-t border-border bg-background p-4 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] md:bottom-0 lg:hidden">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="text-2xl font-black text-primary">
            {formatCurrency(summary.total)}
          </span>
        </div>
        <Button
          className="h-14 w-full rounded-2xl text-base font-bold shadow-md"
          disabled={primaryDisabled}
          onClick={handlePrimaryAction}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 size-5 animate-spin" />
              Placing order...
            </>
          ) : pendingPayment ? (
            'Complete pending payment'
          ) : (
            `Place order • ${formatCurrency(summary.total)}`
          )}
        </Button>
      </div>

      <Dialog
        open={isPaymentOpen}
        onOpenChange={(open) => {
          if (!payingOutcome) setIsPaymentOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Demo payment</DialogTitle>
            <DialogDescription>
              This simulates a server-side payment confirmation. No real card is
              charged.
            </DialogDescription>
          </DialogHeader>

          {paymentSession ? (
            <div className="flex flex-col gap-4 py-2">
              <div className="rounded-2xl bg-muted p-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Amount due
                </p>
                <p className="mt-1 text-4xl font-black tracking-tight text-primary">
                  {formatCurrency(paymentSession.amount)}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {paymentSession.orderCount}{' '}
                  {paymentSession.orderCount === 1 ? 'restaurant order' : 'restaurant orders'} · Mock
                  payment
                </p>
              </div>
              <p className="break-all rounded-xl border bg-background p-3 font-mono text-[10px] text-muted-foreground">
                Payment ID: {paymentSession.paymentId}
              </p>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              variant="outline"
              disabled={Boolean(payingOutcome)}
              onClick={() => void confirmPayment('FAILED')}
            >
              {payingOutcome === 'FAILED' ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              Simulate failure
            </Button>
            <Button
              disabled={Boolean(payingOutcome)}
              onClick={() => void confirmPayment('SUCCESS')}
            >
              {payingOutcome === 'SUCCESS' ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              Pay now (demo)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
