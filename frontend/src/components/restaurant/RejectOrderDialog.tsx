import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { formatOrderId } from '@/utils/order-status';

const REJECTION_REASONS = [
  'Restaurant is too busy',
  'Items are out of stock',
  'Cannot deliver to this address',
  'Closing soon',
  'Other',
];

interface RejectOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId?: string;
  isSubmitting?: boolean;
  onConfirm: (payload: { reason: string; note?: string }) => void | Promise<void>;
}

interface RejectOrderFormProps {
  orderId?: string;
  isSubmitting: boolean;
  onConfirm: (payload: { reason: string; note?: string }) => void | Promise<void>;
  onClose: () => void;
}

function RejectOrderForm({
  orderId,
  isSubmitting,
  onConfirm,
  onClose,
}: RejectOrderFormProps) {
  const [reason, setReason] = useState(REJECTION_REASONS[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!reason) {
      setError('Please select a reason.');
      return;
    }

    if (reason === 'Other' && !note.trim()) {
      setError('Please add a note explaining the rejection.');
      return;
    }

    setError('');
    await onConfirm({
      reason: reason === 'Other' ? note.trim() : reason,
      note: note.trim() || undefined,
    });
  };

  return (
    <DialogContent className="sm:max-w-[480px]">
      <DialogHeader>
        <DialogTitle>Reject order {orderId ? formatOrderId(orderId) : ''}</DialogTitle>
        <DialogDescription>
          Tell the customer why this order cannot be fulfilled. The reason is
          saved with the order.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-2">
        <div className="grid gap-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Reason
          </Label>
          <div className="grid gap-1.5">
            {REJECTION_REASONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setReason(option);
                  setError('');
                }}
                className={cn(
                  'rounded-md border px-3 py-2 text-left text-sm font-medium transition-colors',
                  reason === option
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:bg-muted'
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <Label
            htmlFor="rejection-note"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Note {reason === 'Other' ? '(required)' : '(optional)'}
          </Label>
          <Textarea
            id="rejection-note"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setError('');
            }}
            placeholder="Add any extra details for the customer..."
            className="min-h-[90px] resize-none bg-muted/40"
            maxLength={500}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <DialogFooter className="gap-2">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          Reject Order
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

export function RejectOrderDialog({
  open,
  onOpenChange,
  orderId,
  isSubmitting = false,
  onConfirm,
}: RejectOrderDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <RejectOrderForm
          key={orderId ?? 'new'}
          orderId={orderId}
          isSubmitting={isSubmitting}
          onConfirm={onConfirm}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </Dialog>
  );
}
