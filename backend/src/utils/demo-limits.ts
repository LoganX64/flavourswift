import { AppError } from './AppError.js';

/**
 * Demo dataset caps keep a shared demo installation from growing unbounded.
 * Each value can be overridden through an environment variable; invalid,
 * non-integer or non-positive values fall back to the documented default.
 */
const readLimit = (raw: string | undefined, fallback: number): number => {
  if (raw === undefined || raw.trim() === '') return fallback;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) return fallback;

  return parsed;
};

export const DEMO_LIMITS = {
  restaurants: readLimit(process.env.DEMO_MAX_RESTAURANTS, 10),
  categoriesPerRestaurant: readLimit(
    process.env.DEMO_MAX_CATEGORIES_PER_RESTAURANT,
    10
  ),
  menuItemsPerRestaurant: readLimit(
    process.env.DEMO_MAX_MENU_ITEMS_PER_RESTAURANT,
    10
  ),
  ordersPerCustomer: readLimit(process.env.DEMO_MAX_ORDERS_PER_CUSTOMER, 20),
  customers: readLimit(process.env.DEMO_MAX_CUSTOMERS, 20),
  owners: readLimit(process.env.DEMO_MAX_OWNERS, 20),
  addressesPerUser: readLimit(process.env.DEMO_MAX_ADDRESSES_PER_USER, 5),
  paymentMethodsPerUser: readLimit(
    process.env.DEMO_MAX_PAYMENT_METHODS_PER_USER,
    5
  ),
  notificationsPerUser: readLimit(process.env.DEMO_MAX_NOTIFICATIONS_PER_USER, 50),
};

/**
 * Throws the documented `409` cap error when the current count has already
 * reached the limit. Updates are never capped; only creates pass through here.
 */
export const assertWithinDemoLimit = (
  count: number,
  limit: number,
  message: string
): void => {
  if (count >= limit) {
    throw new AppError(message, 409);
  }
};

export const restaurantLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.restaurants} restaurants are allowed.`;

export const categoryLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.categoriesPerRestaurant} categories per restaurant.`;

export const menuItemLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.menuItemsPerRestaurant} menu items per restaurant.`;

/**
 * The order cap is a lifetime cap: every order the customer has ever placed
 * counts, including `cancelled` and `rejected` ones. This is intentional (M-15)
 * so the demo cap cannot be bypassed by cancelling orders, and the message says
 * so to avoid confusion at checkout.
 */
export const orderLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.ordersPerCustomer} orders per customer (cancelled orders count toward the limit).`;

export const customerLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.customers} customer accounts are allowed.`;

export const ownerLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.owners} restaurant owner accounts are allowed.`;

export const addressLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.addressesPerUser} addresses per account are allowed.`;

export const paymentMethodLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.paymentMethodsPerUser} payment methods per account are allowed.`;

export const notificationLimitMessage = (): string =>
  `Demo limit reached: at most ${DEMO_LIMITS.notificationsPerUser} notifications per account are allowed.`;
