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
  className?: string;
}

/**
 * Typed public dish card. Only real menu fields are rendered; dish ratings do
 * not exist in the data model and are never shown.
 */
export function DishCard({
  item,
  showRestaurant = true,
  className,
}: DishCardProps) {
  const visibleTags = item.tags.slice(0, 2);
  const extraTagCount = item.tags.length - visibleTags.length;

  return (
    <FoodCard
      image={item.image || dishPlaceholder}
      title={item.name}
      subtitle={item.description || item.category}
      subtitleLines={2}
      imageAspectClass="aspect-[3/2]"
      footerAlign="bottom"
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
      bottomLeftBadge={
        showRestaurant && item.restaurantName ? (
          <Link
            to={`/restaurant/${item.restaurantId}`}
            className="inline-flex max-w-full items-center rounded-full bg-background/95 px-2.5 py-1 text-[10px] font-bold leading-3 text-foreground backdrop-blur-sm hover:text-primary"
          >
            <span className="min-w-0 truncate">{item.restaurantName}</span>
          </Link>
        ) : undefined
      }
      footerFull={
        <div className="flex flex-col gap-2">
          <div className="flex min-h-5 flex-nowrap items-center gap-1 overflow-hidden">
            {visibleTags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="shrink-0 text-[9px] font-bold uppercase tracking-wide"
              >
                {tag}
              </Badge>
            ))}
            {extraTagCount > 0 ? (
              <Badge
                variant="secondary"
                className="shrink-0 text-[9px] font-bold"
              >
                +{extraTagCount}
              </Badge>
            ) : null}
          </div>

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
