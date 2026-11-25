import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { FoodCard } from '@/components/ui/food-card';
import type { PublicMenuItem } from '@/api/menu.api';
import { cn } from '@/lib/utils';
import { dishPlaceholder, formatCurrency } from '@/utils/catalog';
import { AddToCartButton } from '@/components/cart/add-to-cart-button';

interface DishCardProps {
  item: PublicMenuItem;
  showRestaurant?: boolean;
  subtitleLines?: 1 | 2 | 3;
  footerAlign?: 'bottom' | 'content';
  className?: string;
}

/**
 * Typed public dish card. Only real menu fields are rendered; dish ratings do
 * not exist in the data model and are never shown.
 */
export function DishCard({
  item,
  showRestaurant = true,
  subtitleLines = 1,
  footerAlign = 'bottom',
  className,
}: DishCardProps) {
  return (
    <FoodCard
      image={item.image || dishPlaceholder}
      title={item.name}
      subtitle={item.description || item.category}
      subtitleLines={subtitleLines}
      footerAlign={footerAlign}
      className={cn('rounded-2xl bg-card', className)}
      topLeftBadge={
        <div className="bg-background/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider text-foreground">
          {item.category}
        </div>
      }
      topRightBadge={
        <div className="bg-background/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[9px] font-bold flex items-center gap-1.5">
          <span
            className={cn(
              'size-1.5 rounded-full',
              item.isVeg ? 'bg-emerald-500' : 'bg-red-500'
            )}
          />
          {item.isVeg ? 'Veg' : 'Non-Veg'}
        </div>
      }
      footerFull={
        <div className="flex flex-col gap-3">
          {showRestaurant && item.restaurantName ? (
            <Link
              to={`/restaurant/${item.restaurantId}`}
              className="inline-flex w-fit max-w-full items-center truncate text-[11px] font-bold text-primary hover:underline"
            >
              {item.restaurantName}
            </Link>
          ) : null}

          {item.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {item.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="text-[9px] font-bold uppercase tracking-wide"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <span className="text-lg font-extrabold text-foreground">
              {formatCurrency(item.price)}
            </span>
            <AddToCartButton
              menuItemId={item._id}
              name={item.name}
              disabled={item.isAvailable === false}
              label={item.isAvailable === false ? 'Unavailable' : 'Add'}
              className="text-[10px]"
            />
          </div>
        </div>
      }
    />
  );
}
