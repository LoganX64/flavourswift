import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Order } from '../../src/models/Order.js';
import { DEMO_LIMITS } from '../../src/utils/demo-limits.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestAddress,
  createTestCart,
  createTestMenuItem,
  createTestOrder,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

const checkout = (cookie: string, addressId: string, ip: string) =>
  request(app)
    .post('/api/checkout')
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send({ addressId });

const ORIGINAL_ORDER_CAP = DEMO_LIMITS.ordersPerCustomer;

const setupCheckout = async (ip: string) => {
  const owner = await createTestUser({ role: 'restaurantOwner' });
  const restaurant = await createTestRestaurant(owner._id);
  const item = await createTestMenuItem(restaurant._id, { price: 9.99 });
  const customer = await createTestUser();
  const signIn = await login(customer.email, TEST_PASSWORD, ip);
  const address = await createTestAddress(customer._id);

  await createTestCart(customer._id, [
    {
      menuItemId: item._id,
      restaurantId: restaurant._id,
      name: item.name,
      price: 9.99,
      quantity: 1,
    },
  ]);

  return {
    restaurant,
    customer,
    cookie: cookieHeader(signIn),
    addressId: String(address._id),
  };
};

/**
 * M-15: the per-customer order cap is deliberately a lifetime cap. Cancelled and
 * rejected orders keep consuming a slot so the demo cap cannot be bypassed by
 * cancelling, and the `409` message says so.
 */
describe('per-customer order cap (M-15)', () => {
  beforeEach(() => {
    DEMO_LIMITS.ordersPerCustomer = 3;
  });

  afterEach(() => {
    DEMO_LIMITS.ordersPerCustomer = ORIGINAL_ORDER_CAP;
  });

  it('counts cancelled and rejected orders toward the cap', async () => {
    const { restaurant, customer, cookie, addressId } = await setupCheckout(
      '198.51.100.201'
    );

    await Promise.all([
      createTestOrder(customer._id, restaurant._id, { status: 'cancelled' }),
      createTestOrder(customer._id, restaurant._id, { status: 'rejected' }),
      createTestOrder(customer._id, restaurant._id, { status: 'delivered' }),
    ]);

    const response = await checkout(cookie, addressId, '198.51.100.201');

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      'Demo limit reached: at most 3 orders per customer (cancelled orders count toward the limit).'
    );
    expect(await Order.countDocuments({ userId: customer._id })).toBe(3);
  });

  it('allows checkout below the cap even when orders were cancelled', async () => {
    const { restaurant, customer, cookie, addressId } = await setupCheckout(
      '198.51.100.202'
    );

    await Promise.all([
      createTestOrder(customer._id, restaurant._id, { status: 'cancelled' }),
      createTestOrder(customer._id, restaurant._id, { status: 'cancelled' }),
    ]);

    const response = await checkout(cookie, addressId, '198.51.100.202');

    expect(response.status).toBe(201);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(3);
  });

  it('applies the cap per customer, not across accounts', async () => {
    const first = await setupCheckout('198.51.100.203');
    await Promise.all([
      createTestOrder(first.customer._id, first.restaurant._id, {
        status: 'cancelled',
      }),
      createTestOrder(first.customer._id, first.restaurant._id, {
        status: 'cancelled',
      }),
      createTestOrder(first.customer._id, first.restaurant._id, {
        status: 'cancelled',
      }),
    ]);

    const blocked = await checkout(
      first.cookie,
      first.addressId,
      '198.51.100.203'
    );
    expect(blocked.status).toBe(409);

    const second = await setupCheckout('198.51.100.204');
    const allowed = await checkout(
      second.cookie,
      second.addressId,
      '198.51.100.204'
    );

    expect(allowed.status).toBe(201);
    expect(
      await Order.countDocuments({ userId: second.customer._id })
    ).toBe(1);
  });
});
