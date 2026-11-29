export const DEFAULT_DELIVERY_FEE = 2.99;
export const DEFAULT_DELIVERY_TIME = 30;

/**
 * Hard caps for the public search endpoint. Search is a discovery aid, not a
 * catalog dump: a broad query (for example a single character) must never
 * return every matching restaurant or menu item.
 */
export const SEARCH_RESTAURANT_LIMIT = 10;
export const SEARCH_MENU_ITEM_LIMIT = 20;

/**
 * Cuisine facets are a filter control, not a catalog dump. Cap the distinct
 * values so a large catalog cannot return an unbounded facet payload.
 */
export const CUISINE_FACET_LIMIT = 50;

/** Escape user-supplied text before building a RegExp. */
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const roundCurrency = (value: number) => Math.round(value * 100) / 100;

/** Fields every public restaurant response is allowed to expose. */
export const PUBLIC_RESTAURANT_FIELDS = [
  'name',
  'description',
  'cuisines',
  'imageUrl',
  'addressLine',
  'city',
  'state',
  'pincode',
  'rating',
  'deliveryFee',
  'estimatedDeliveryTime',
  'isApproved',
  'isActive',
  'createdAt',
].join(' ');

/** Aggregation projection matching `PUBLIC_RESTAURANT_FIELDS`. */
export const PUBLIC_RESTAURANT_PROJECTION = PUBLIC_RESTAURANT_FIELDS.split(' ').reduce<
  Record<string, 1>
>((projection, field) => {
  projection[field] = 1;
  return projection;
}, {});

export interface PublicRestaurantShape {
  _id: unknown;
  name: string;
  description: string;
  cuisines: string[];
  imageUrl: string | null;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  rating: number;
  deliveryFee: number;
  estimatedDeliveryTime: number;
  isApproved: boolean;
  isActive: boolean;
  createdAt?: Date;
}

/**
 * Normalise a lean restaurant document so documents created before the
 * catalog fields existed still return stable public defaults.
 */
export const toPublicRestaurant = (restaurant: any): PublicRestaurantShape => ({
  _id: restaurant._id,
  name: restaurant.name,
  description: restaurant.description ?? '',
  cuisines: Array.isArray(restaurant.cuisines) ? restaurant.cuisines : [],
  imageUrl: restaurant.imageUrl ?? null,
  addressLine: restaurant.addressLine,
  city: restaurant.city,
  state: restaurant.state,
  pincode: restaurant.pincode,
  rating: typeof restaurant.rating === 'number' ? restaurant.rating : 0,
  deliveryFee:
    typeof restaurant.deliveryFee === 'number'
      ? roundCurrency(restaurant.deliveryFee)
      : DEFAULT_DELIVERY_FEE,
  estimatedDeliveryTime:
    typeof restaurant.estimatedDeliveryTime === 'number'
      ? restaurant.estimatedDeliveryTime
      : DEFAULT_DELIVERY_TIME,
  isApproved: Boolean(restaurant.isApproved),
  isActive: Boolean(restaurant.isActive),
  createdAt: restaurant.createdAt,
});

export interface PublicMenuItemShape {
  _id: unknown;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  image: string | null;
  category: string;
  isVeg: boolean;
  tags: string[];
  restaurantName?: string;
  restaurantImageUrl?: string | null;
  isAvailable?: boolean;
}

interface PublicMenuItemOptions {
  restaurantName?: string;
  restaurantImageUrl?: string | null;
  includeAvailability?: boolean;
}

/**
 * Normalise a lean menu item document. Restaurant metadata is only attached
 * when the caller explicitly provides it (catalog/search responses).
 */
export const toPublicMenuItem = (
  item: any,
  options: PublicMenuItemOptions = {}
): PublicMenuItemShape => {
  const result: PublicMenuItemShape = {
    _id: item._id,
    restaurantId: String(item.restaurantId),
    name: item.name,
    description: item.description ?? '',
    price: roundCurrency(item.price),
    image: item.image ?? null,
    category: item.category,
    isVeg: item.isVeg === true,
    tags: Array.isArray(item.tags) ? item.tags : [],
  };

  if (typeof options.restaurantName === 'string') {
    result.restaurantName = options.restaurantName;
  }

  if (options.restaurantImageUrl !== undefined) {
    result.restaurantImageUrl = options.restaurantImageUrl ?? null;
  }

  if (options.includeAvailability) {
    result.isAvailable = item.isAvailable === true;
  }

  return result;
};
