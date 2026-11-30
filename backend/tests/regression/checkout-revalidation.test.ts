import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { MenuItem } from '../../src/models/MenuItem.js';
import { Order } from '../../src/models/Order.js';
import { Payment } from '../../src/models/Payment.js';
import { Restaurant } from '../../src/models/Restaurant.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestAddress,
  createTestCart,
  createTestMenuItem,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

/**
 * Run a callback after the checkout pre-check has completed but before the
 * transaction starts. That is exactly the window M-17 closes: the callback
 * simulates another request changing the catalog between the two reads.
 */
const hooks = vi.hoisted(() => ({
  beforeTransaction: null as null | (() => Promise<void>),
}));

vi.mock('../../src/utils/transactions.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../src/utils/transactions.js')>();

  return {
    ...actual,
    startOptionalTransaction: async () => {
      const hook = hooks.beforeTransaction;
      hooks.beforeTransaction = null;
      if (hook) {
        await hook();
      }

      return actual.startOptionalTransaction();
    },
  };
});

const checkout = (cookie: string, addressId: string, ip: string) =>
  request(app)
    .post('/api/checkout')
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send({ addressId });

const setupCart = async (ip: string) => {
  const owner = await createTestUser({ role: 'restaurantOwner' });
  const restaurant = await createTestRestaurant(owner._id);
  const item = await createTestMenuItem(restaurant._id);
  const customer = await createTestUser();
  const signIn = await login(customer.email, TEST_PASSWORD, ip);
  const address = await createTestAddress(customer._id);

  await createTestCart(customer._id, [
    {
      menuItemId: item._id,
      restaurantId: restaurant._id,
      name: item.name,
      price: item.price,
      quantity: 1,
    },
  ]);

  return {
    customer,
    restaurant,
    item,
    cookie: cookieHeader(signIn),
    addressId: String(address._id),
  };
};

describe('M-17 checkout catalog revalidation', () => {
  beforeEach(() => {
    hooks.beforeTransaction = null;
  });

  it('creates the order when nothing changes', async () => {
    const { customer, cookie, addressId } = await setupCart('198.51.100.201');

    const response = await checkout(cookie, addressId, '198.51.100.201');

    expect(response.status).toBe(201);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(1);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(1);
  });

  it('aborts with 409 when an item becomes unavailable before the writes', async () => {
    const { customer, item, cookie, addressId } = await setupCart(
      '198.51.100.202'
    );

    hooks.beforeTransaction = async () => {
      await MenuItem.updateOne(
        { _id: item._id },
        { $set: { isAvailable: false } }
      );
    };

    const response = await checkout(cookie, addressId, '198.51.100.202');

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain(item.name);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(0);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(0);
  });

  it('aborts with 409 when an item price changes before the writes', async () => {
    const { customer, item, cookie, addressId } = await setupCart(
      '198.51.100.203'
    );

    hooks.beforeTransaction = async () => {
      await MenuItem.updateOne({ _id: item._id }, { $set: { price: 19.99 } });
    };

    const response = await checkout(cookie, addressId, '198.51.100.203');

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Prices changed');
    expect(response.body.message).toContain(item.name);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(0);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(0);
  });

  it('aborts with 409 when the restaurant is deactivated before the writes', async () => {
    const { customer, restaurant, item, cookie, addressId } = await setupCart(
      '198.51.100.204'
    );

    hooks.beforeTransaction = async () => {
      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $set: { isActive: false } }
      );
    };

    const response = await checkout(cookie, addressId, '198.51.100.204');

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain(item.name);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(0);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(0);
  });

  it('aborts with 409 when the delivery fee changes before the writes', async () => {
    const { customer, restaurant, cookie, addressId } = await setupCart(
      '198.51.100.205'
    );

    hooks.beforeTransaction = async () => {
      await Restaurant.updateOne(
        { _id: restaurant._id },
        { $set: { deliveryFee: 4.5 } }
      );
    };

    const response = await checkout(cookie, addressId, '198.51.100.205');

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Delivery fees changed');
    expect(await Order.countDocuments({ userId: customer._id })).toBe(0);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(0);
  });
});
