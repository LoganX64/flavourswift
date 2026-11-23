import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, Plus, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { getApiErrorMessage } from '@/utils/api-error';
import { toast } from 'sonner';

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
 * Real add-to-cart control. Guests get an explicit sign-in/register prompt
 * with a return path; authenticated customers write through CartContext.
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
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { addItem } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const isCustomer = user?.role === 'customer';

  const handleAdd = async () => {
    setIsAdding(true);

    try {
      await addItem(menuItemId, quantity);
      toast.success(`${name} added to cart`, {
        icon: <ShoppingCart className="size-4 text-primary" />,
      });
    } catch (error) {
      toast.error('Could not add item', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setIsAdding(false);
    }
  };

  if (isAuthenticated && !isCustomer) {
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

  if (!isAuthenticated) {
    return (
      <>
        <Button
          type="button"
          size={size}
          variant={variant}
          className={className}
          disabled={disabled}
          onClick={() => setLoginPromptOpen(true)}
        >
          <Plus className="mr-1 size-3.5" />
          {label}
        </Button>

        <Dialog open={loginPromptOpen} onOpenChange={setLoginPromptOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Sign in to order</DialogTitle>
              <DialogDescription>
                Create a free customer account or sign in to add {name} to your
                cart. Your cart is saved to your account.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:justify-end">
              <Button variant="outline" asChild>
                <Link to="/register" state={{ from: location }}>
                  Create account
                </Link>
              </Button>
              <Button asChild>
                <Link to="/login" state={{ from: location }}>
                  Sign in
                </Link>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      disabled={disabled || isAdding}
      onClick={handleAdd}
    >
      {isAdding ? (
        <Loader2 className="mr-1 size-3.5 animate-spin" />
      ) : (
        <Plus className="mr-1 size-3.5" />
      )}
      {isAdding ? 'Adding...' : label}
    </Button>
  );
}
