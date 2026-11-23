import { roundCurrency } from './catalog.js';

/**
 * Fallback per-restaurant delivery fee. Restaurants normally define their own
 * `deliveryFee`; this value is used for legacy documents that predate the
 * field and as the environment-configured default.
 */
export const DEFAULT_DELIVERY_FEE_PER_RESTAURANT = 2.99;

/** Default tax rate (5%) applied to each restaurant order subtotal. */
export const DEFAULT_TAX_RATE = 0.05;

export interface OrderTotals {
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
}

const readConfiguredNumber = (value: string | undefined): number | undefined => {
  if (value === undefined || value.trim() === '') return undefined;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/**
 * The demo payment endpoint is opt-in. Only the literal value `true` enables
 * it so a missing or mistyped flag keeps the flow disabled.
 */
export const isDemoPaymentsEnabled = (): boolean =>
  process.env.ENABLE_DEMO_PAYMENTS === 'true';

export const getConfiguredDeliveryFee = (): number => {
  const configured = readConfiguredNumber(process.env.DELIVERY_FEE_PER_RESTAURANT);

  if (configured === undefined || configured < 0) {
    return DEFAULT_DELIVERY_FEE_PER_RESTAURANT;
  }

  return roundCurrency(configured);
};

export const getConfiguredTaxRate = (): number => {
  const configured = readConfiguredNumber(process.env.TAX_RATE);

  if (configured === undefined || configured < 0 || configured > 1) {
    return DEFAULT_TAX_RATE;
  }

  return configured;
};

/**
 * Single source of truth for cart and checkout money math.
 *
 * Each restaurant order carries its own delivery fee (taken from the
 * restaurant, falling back to `DELIVERY_FEE_PER_RESTAURANT`) and its own tax.
 * Totals are rounded to two decimals at the final step to avoid
 * floating-point drift.
 */
export const calculateOrderTotals = (
  subtotal: number,
  deliveryFee: number = getConfiguredDeliveryFee()
): OrderTotals => {
  const normalizedSubtotal = roundCurrency(Math.max(0, subtotal));
  const normalizedDeliveryFee = roundCurrency(Math.max(0, deliveryFee));
  const taxAmount = roundCurrency(normalizedSubtotal * getConfiguredTaxRate());

  return {
    subtotal: normalizedSubtotal,
    deliveryFee: normalizedDeliveryFee,
    taxAmount,
    total: roundCurrency(normalizedSubtotal + normalizedDeliveryFee + taxAmount),
  };
};

/** Grand total for a payment group (sum of the split restaurant orders). */
export const sumOrderTotals = (totals: { total: number }[]): number =>
  roundCurrency(totals.reduce((sum, entry) => sum + entry.total, 0));
