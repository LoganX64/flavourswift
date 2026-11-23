import restaurantPlaceholder from '@/assets/restaurant-placeholder.svg';
import dishPlaceholder from '@/assets/dish-placeholder.svg';

export { restaurantPlaceholder, dishPlaceholder };

/** Format a numeric price as USD (the catalog currency). */
export function formatCurrency(value: number): string {
  return `$${value.toFixed(2)}`;
}

/** Human-friendly delivery fee label; `0` means free delivery. */
export function formatDeliveryFee(value: number): string {
  return value === 0 ? 'Free delivery' : `${formatCurrency(value)} delivery`;
}

/** Human-friendly delivery estimate label. */
export function formatDeliveryTime(minutes: number): string {
  return `${minutes} min`;
}

/** True when a restaurant was created within the last 14 days. */
export function isRecentlyCreated(createdAt?: string): boolean {
  if (!createdAt) return false;

  const timestamp = new Date(createdAt).getTime();
  if (Number.isNaN(timestamp)) return false;

  return Date.now() - timestamp <= 14 * 24 * 60 * 60 * 1000;
}

export type RestaurantBadge = 'new' | 'popular' | 'free-delivery' | null;

/**
 * Derive a single honest badge from real catalog data. No invented flags:
 * "New" comes from the creation date, "Popular" from an existing rating and
 * "Free delivery" from a zero delivery fee.
 */
export function getRestaurantBadge(restaurant: {
  rating: number;
  deliveryFee: number;
  createdAt?: string;
}): RestaurantBadge {
  if (isRecentlyCreated(restaurant.createdAt)) return 'new';
  if (restaurant.rating >= 4.5) return 'popular';
  if (restaurant.deliveryFee === 0) return 'free-delivery';
  return null;
}
