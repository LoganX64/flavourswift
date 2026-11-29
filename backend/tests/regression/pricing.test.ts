import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_DELIVERY_FEE_PER_RESTAURANT,
  DEFAULT_TAX_RATE,
  calculateOrderTotals,
  getConfiguredDeliveryFee,
  getConfiguredTaxRate,
  sumOrderTotals,
} from '../../src/utils/pricing.js';

/**
 * Money math is the single source of truth for cart quotes and checkout. These
 * are pure unit tests: no database, no HTTP.
 */
const originalTaxRate = process.env.TAX_RATE;
const originalDeliveryFee = process.env.DELIVERY_FEE_PER_RESTAURANT;

describe('order pricing', () => {
  afterEach(() => {
    // Restore whatever dotenv loaded instead of leaving the process env mutated
    // for the next test file.
    if (originalTaxRate === undefined) {
      delete process.env.TAX_RATE;
    } else {
      process.env.TAX_RATE = originalTaxRate;
    }

    if (originalDeliveryFee === undefined) {
      delete process.env.DELIVERY_FEE_PER_RESTAURANT;
    } else {
      process.env.DELIVERY_FEE_PER_RESTAURANT = originalDeliveryFee;
    }
  });

  it('applies 5% tax and the restaurant delivery fee with 2-decimal rounding', () => {
    expect(calculateOrderTotals(19.98, 2.99)).toEqual({
      subtotal: 19.98,
      deliveryFee: 2.99,
      taxAmount: 1,
      total: 23.97,
    });
  });

  it('rounds a repeating tax amount instead of truncating it', () => {
    // 13.5 * 0.05 = 0.675 -> 0.68, not 0.67.
    expect(calculateOrderTotals(13.5, 2.99)).toEqual({
      subtotal: 13.5,
      deliveryFee: 2.99,
      taxAmount: 0.68,
      total: 17.17,
    });
  });

  it('charges only the delivery fee for an empty subtotal', () => {
    expect(calculateOrderTotals(0, 2.99)).toEqual({
      subtotal: 0,
      deliveryFee: 2.99,
      taxAmount: 0,
      total: 2.99,
    });
  });

  it('clamps negative inputs to zero', () => {
    expect(calculateOrderTotals(-10, -5)).toEqual({
      subtotal: 0,
      deliveryFee: 0,
      taxAmount: 0,
      total: 0,
    });
  });

  it('honours valid environment overrides', () => {
    process.env.TAX_RATE = '0.1';
    process.env.DELIVERY_FEE_PER_RESTAURANT = '4.5';

    expect(getConfiguredTaxRate()).toBe(0.1);
    expect(getConfiguredDeliveryFee()).toBe(4.5);
    expect(calculateOrderTotals(10)).toEqual({
      subtotal: 10,
      deliveryFee: 4.5,
      taxAmount: 1,
      total: 15.5,
    });
  });

  it('falls back to defaults for invalid environment values', () => {
    process.env.TAX_RATE = '2';
    process.env.DELIVERY_FEE_PER_RESTAURANT = '-1';

    expect(getConfiguredTaxRate()).toBe(DEFAULT_TAX_RATE);
    expect(getConfiguredDeliveryFee()).toBe(DEFAULT_DELIVERY_FEE_PER_RESTAURANT);
  });

  it('falls back to defaults when the environment values are not numbers', () => {
    process.env.TAX_RATE = 'not-a-number';
    process.env.DELIVERY_FEE_PER_RESTAURANT = '';

    expect(getConfiguredTaxRate()).toBe(DEFAULT_TAX_RATE);
    expect(getConfiguredDeliveryFee()).toBe(DEFAULT_DELIVERY_FEE_PER_RESTAURANT);
  });

  it('sums split order totals and rounds floating-point drift away', () => {
    expect(
      sumOrderTotals([{ total: 23.97 }, { total: 17.17 }])
    ).toBe(41.14);
    expect(sumOrderTotals([{ total: 0.1 }, { total: 0.2 }])).toBe(0.3);
    expect(sumOrderTotals([])).toBe(0);
  });
});
