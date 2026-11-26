import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { Loader2, Minus, Plus, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { getApiErrorMessage } from '@/utils/api-error';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const MAX_QUANTITY = 99;

interface AddToCartButtonProps {
  menuItemId: string;
  name: string;
  quantity?: number;
  label?: string;
  className?: string;
  size?: React.ComponentProps<typeof Button>['size'];
  variant?: React.ComponentProps<typeof Button>['variant'];
  disabled?: boolean;
}

/**
 * Add-to-cart control. Guests write to a localStorage cart priced by the
 * backend quote endpoint; customers write through the authenticated cart.
 * Once an item is in the cart the button becomes a persistent quantity
 * stepper so shoppers can see and adjust what they have added.
 * Ordering itself always requires a customer session.
 */
export function AddToCartButton({
  menuItemId,
  name,
  quantity = 1,
  label = 'Add',
  className,
  size = 'sm',
  variant = 'default',
  disabled = false,
}: AddToCartButtonProps) {
  const { user } = useAuth();
  const { groups, addItem, updateItem } = useCart();
  const [pending, setPending] = useState<'add' | 'increment' | 'decrement' | null>(
    null
  );
  const shouldReduceMotion = useReducedMotion() ?? false;

  const isCustomer = user?.role === 'customer';
  const isBlockedRole = Boolean(user) && !isCustomer;

  const cartQuantity = groups.reduce((total, group) => {
    const line = group.items.find((item) => item.menuItemId === menuItemId);
    return total + (line?.quantity ?? 0);
  }, 0);

  const isBusy = pending !== null;
  const isInCart = cartQuantity > 0;

  const enterTransition: Transition = {
    duration: shouldReduceMotion ? 0 : 0.2,
    delay: shouldReduceMotion ? 0 : 0.06,
    ease: 'easeOut',
  };

  const exitTransition: Transition = {
    duration: shouldReduceMotion ? 0 : 0.12,
    ease: 'easeIn',
  };

  const handleAdd = async () => {
    setPending('add');

    try {
      await addItem(menuItemId, quantity);
      toast.success(`${name} added to cart`, {
        description: !user ? 'Sign in to place order' : undefined,
        icon: <ShoppingCart className="size-4 text-primary" />,
      });
    } catch (error) {
      toast.error('Could not add item', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setPending(null);
    }
  };

  const handleIncrement = async () => {
    if (cartQuantity >= MAX_QUANTITY) return;

    setPending('increment');

    try {
      await updateItem(menuItemId, cartQuantity + 1);
    } catch (error) {
      toast.error('Could not update cart', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setPending(null);
    }
  };

  const handleDecrement = async () => {
    setPending('decrement');

    try {
      // Quantity 0 removes the line for both guest and customer carts.
      await updateItem(menuItemId, cartQuantity - 1);
    } catch (error) {
      toast.error('Could not update cart', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setPending(null);
    }
  };

  if (isBlockedRole) {
    return (
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        disabled
        title="Only customer accounts can place orders."
      >
        Customers only
      </Button>
    );
  }

  return (
    <div className="relative h-8 w-[88px]">
      <AnimatePresence initial={false}>
        {isInCart ? (
          <motion.div
            key="stepper"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: enterTransition }}
            exit={{ opacity: 0, y: -6, transition: exitTransition }}
            className={cn(
              'absolute inset-0 flex items-center justify-between rounded-full bg-primary/10 px-1.5',
              className
            )}
            title={disabled ? 'This item is currently unavailable' : undefined}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 rounded-full text-primary hover:bg-primary/20 hover:text-primary"
              disabled={isBusy}
              onClick={handleDecrement}
              aria-label={`Decrease ${name} quantity`}
            >
              {pending === 'decrement' ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Minus className="size-3" />
              )}
            </Button>

            <span
              className="relative flex h-5 w-5 items-center justify-center overflow-hidden text-sm font-bold text-primary tabular-nums"
              aria-live="polite"
              aria-label={`${cartQuantity} in cart`}
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={cartQuantity}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.15,
                    ease: 'easeOut',
                  }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  {cartQuantity}
                </motion.span>
              </AnimatePresence>
            </span>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 rounded-full text-primary hover:bg-primary/20 hover:text-primary"
              disabled={isBusy || disabled || cartQuantity >= MAX_QUANTITY}
              onClick={handleIncrement}
              aria-label={`Increase ${name} quantity`}
            >
              {pending === 'increment' ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Plus className="size-3" />
              )}
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="add"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: enterTransition }}
            exit={{ opacity: 0, y: -6, transition: exitTransition }}
            className="absolute inset-0"
          >
            <Button
              type="button"
              size={size}
              variant={variant}
              className={cn('h-full w-full rounded-full', className)}
              disabled={disabled || isBusy}
              onClick={handleAdd}
            >
              {pending === 'add' ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : !disabled ? (
                <Plus className="mr-1 size-3.5" />
              ) : null}
              {pending === 'add' ? 'Adding...' : label}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
