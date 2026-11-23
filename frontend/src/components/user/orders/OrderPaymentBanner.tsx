import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type PaymentBannerStatus = 'success' | 'failed';

export function OrderPaymentBanner({
  status,
  onDismiss,
}: {
  status: PaymentBannerStatus;
  onDismiss: () => void;
}) {
  const isSuccess = status === 'success';

  return (
    <div
      role="status"
      className={`mb-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
        isSuccess
          ? 'border-emerald-500/30 bg-emerald-500/10'
          : 'border-destructive/30 bg-destructive/5'
      }`}
    >
      <div className="flex items-start gap-3">
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
        )}
        <div>
          <p
            className={`font-bold ${
              isSuccess
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-destructive'
            }`}
          >
            {isSuccess
              ? 'Payment successful — your order has been placed.'
              : 'Payment failed — your cart is still available.'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {isSuccess
              ? 'The restaurant has received your order. Track its progress below.'
              : 'No order was placed. You can review your cart and try again.'}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
        {!isSuccess ? (
          <Button asChild size="sm" variant="outline">
            <Link to="/cart">Back to cart</Link>
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label="Dismiss payment message"
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
