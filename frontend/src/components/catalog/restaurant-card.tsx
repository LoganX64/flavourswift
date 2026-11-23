import { useNavigate } from 'react-router-dom';
import { Clock, Star, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { FoodCard } from '@/components/ui/food-card';
import type { PublicRestaurant } from '@/api/restaurant.api';
import { cn } from '@/lib/utils';
import {
  formatDeliveryFee,
  formatDeliveryTime,
  getRestaurantBadge,
  restaurantPlaceholder,
  type RestaurantBadge,
} from '@/utils/catalog';

interface RestaurantCardProps {
  restaurant: PublicRestaurant;
  className?: string;
}

const BADGE_LABELS: Record<Exclude<RestaurantBadge, null>, string> = {
  new: 'New',
  popular: 'Popular',
  'free-delivery': 'Free delivery',
};

const BADGE_CLASSES: Record<Exclude<RestaurantBadge, null>, string> = {
  new: 'bg-emerald-600 text-white',
  popular: 'bg-primary text-primary-foreground',
  'free-delivery': 'bg-primary text-primary-foreground',
};

/**
 * Typed public restaurant card. Every value on the card comes from the API;
 * a missing cover image uses the local placeholder.
 */
export function RestaurantCard({ restaurant, className }: RestaurantCardProps) {
  const navigate = useNavigate();
  const badge = getRestaurantBadge(restaurant);
  const subtitle =
    restaurant.cuisines.length > 0
      ? restaurant.cuisines.join(', ')
      : restaurant.city;

  const showNewLabel = restaurant.rating <= 0 && badge !== 'new';

  return (
    <FoodCard
      image={restaurant.imageUrl || restaurantPlaceholder}
      title={restaurant.name}
      subtitle={subtitle}
      onClick={() => navigate(`/restaurant/${restaurant._id}`)}
      className={cn(
        'border border-muted/50 hover:shadow-xl transition-all duration-300 rounded-2xl bg-card',
        className
      )}
      topLeftBadge={
        badge ? (
          <div
            className={cn(
              'text-[9px] uppercase tracking-wider font-extrabold px-2.5 py-1 rounded-br-lg shadow-md',
              BADGE_CLASSES[badge]
            )}
          >
            {BADGE_LABELS[badge]}
          </div>
        ) : undefined
      }
      contentRight={
        restaurant.rating > 0 ? (
          <div className="flex items-center gap-0.5 bg-emerald-700 text-white px-1.5 py-0.5 rounded text-[10px] font-extrabold shadow-sm shrink-0">
            {restaurant.rating.toFixed(1)}
            <Star className="size-2.5 fill-current" />
          </div>
        ) : showNewLabel ? (
          <Badge
            variant="outline"
            className="text-[9px] uppercase tracking-wider font-bold"
          >
            New
          </Badge>
        ) : undefined
      }
      footerFull={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-bold text-muted-foreground/80">
          <div className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-primary" />
            <span>{formatDeliveryTime(restaurant.estimatedDeliveryTime)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Truck className="size-3.5 text-primary" />
            <span>{formatDeliveryFee(restaurant.deliveryFee)}</span>
          </div>
        </div>
      }
    />
  );
}
