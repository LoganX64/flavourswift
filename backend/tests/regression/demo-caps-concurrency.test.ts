import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Category } from '../../src/models/Category.js';
import { MenuItem } from '../../src/models/MenuItem.js';
import { Order } from '../../src/models/Order.js';
import { Restaurant } from '../../src/models/Restaurant.js';
import { User } from '../../src/models/User.js';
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

const originalLimits = { ...DEMO_LIMITS };

const statusesOf = (responses: Array<{ status: number }>) =>
  responses.map((response) => response.status).sort((a, b) => a - b);

const setupOwner = async (ip: string) => {
  const owner = await createTestUser({ role: 'restaurantOwner' });
  const signIn = await login(owner.email, TEST_PASSWORD, ip);
  return { owner, cookie: cookieHeader(signIn) };
};

const setupOwnerWithRestaurant = async (ip: string) => {
  const { owner, cookie } = await setupOwner(ip);
  const restaurant = await createTestRestaurant(owner._id);
  return { owner, cookie, restaurant };
};

const createCategory = (cookie: string, name: string) =>
  request(app).post('/api/categories').set('Cookie', cookie).send({ name });

const createMenuItem = (cookie: string, name: string) =>
  request(app)
    .post('/api/menus')
    .set('Cookie', cookie)
    .send({ name, price: 9.99, category: 'Concurrency' });

const createRestaurant = (cookie: string, name: string) =>
  request(app)
    .post('/api/restaurant')
    .set('Cookie', cookie)
    .send({
      name,
      addressLine: '1 Concurrent Street',
      city: 'Testville',
      state: 'TS',
      pincode: '123456',
    });

const registerCustomer = (ip: string, email: string) =>
  request(app)
    .post('/api/auth/register')
    .set('X-Forwarded-For', ip)
    .send({ name: 'Concurrent Customer', email, password: TEST_PASSWORD });

const setupCheckout = async (
  ip: string,
  restaurants: Array<{ restaurantId: string; menuItemId: string; name: string }>
) => {
  const customer = await createTestUser();
  const signIn = await login(customer.email, TEST_PASSWORD, ip);
  const address = await createTestAddress(customer._id);

  await createTestCart(
    customer._id,
    restaurants.map((entry) => ({
      menuItemId: entry.menuItemId,
      restaurantId: entry.restaurantId,
      name: entry.name,
      price: 9.99,
      quantity: 1,
    }))
  );

  return {
    customer,
    cookie: cookieHeader(signIn),
    addressId: String(address._id),
  };
};

const checkout = (cookie: string, addressId: string, ip: string) =>
  request(app)
    .post('/api/checkout')
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send({ addressId });

/**
 * M-16: every demo cap is a count-then-insert sequence, so concurrent requests
 * used to be able to exceed the limit. Each scope is now re-counted under a
 * per-scope transaction lock (or an in-process lock on standalone dev MongoDB).
 */
describe('demo cap concurrency (M-16)', () => {
  beforeEach(() => {
    Object.assign(DEMO_LIMITS, originalLimits);
  });

  afterEach(() => {
    Object.assign(DEMO_LIMITS, originalLimits);
  });

  it('never creates more categories than the cap under concurrent requests', async () => {
    DEMO_LIMITS.categoriesPerRestaurant = 3;
    const { cookie, restaurant } = await setupOwnerWithRestaurant(
      '198.51.100.231'
    );

    const responses = await Promise.all(
      ['A', 'B', 'C', 'D', 'E'].map((name) => createCategory(cookie, name))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 201, 409, 409]);
    expect(
      await Category.countDocuments({
        restaurantId: restaurant._id,
        isActive: true,
      })
    ).toBe(3);
  });

  it('never creates more menu items than the cap under concurrent requests', async () => {
    DEMO_LIMITS.menuItemsPerRestaurant = 3;
    const { cookie, restaurant } = await setupOwnerWithRestaurant(
      '198.51.100.232'
    );

    const responses = await Promise.all(
      ['A', 'B', 'C', 'D', 'E'].map((name) => createMenuItem(cookie, name))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 201, 409, 409]);
    expect(
      await MenuItem.countDocuments({
        restaurantId: restaurant._id,
        isDeleted: { $ne: true },
      })
    ).toBe(3);
  });

  it('never creates more restaurants than the cap under concurrent requests', async () => {
    DEMO_LIMITS.restaurants = 2;
    const owners = await Promise.all([
      setupOwner('198.51.100.233'),
      setupOwner('198.51.100.234'),
      setupOwner('198.51.100.235'),
      setupOwner('198.51.100.236'),
    ]);

    const responses = await Promise.all(
      owners.map((owner, index) =>
        createRestaurant(owner.cookie, `Concurrent Kitchen ${index}`)
      )
    );

    expect(statusesOf(responses)).toEqual([200, 200, 409, 409]);
    expect(await Restaurant.countDocuments({})).toBe(2);
  });

  it('never creates more customer accounts than the cap under concurrent requests', async () => {
    DEMO_LIMITS.customers = 3;

    const responses = await Promise.all(
      [1, 2, 3, 4, 5].map((index) =>
        registerCustomer(
          `198.51.100.${240 + index}`,
          `concurrent-${index}@example.com`
        )
      )
    );

    expect(statusesOf(responses)).toEqual([201, 201, 201, 409, 409]);
    expect(await User.countDocuments({ role: 'customer' })).toBe(3);
  });

  it('blocks a multi-restaurant checkout that would exceed the order cap', async () => {
    DEMO_LIMITS.ordersPerCustomer = 3;

    const [ownerA, ownerB] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
    ]);
    const [restaurantA, restaurantB] = await Promise.all([
      createTestRestaurant(ownerA._id),
      createTestRestaurant(ownerB._id),
    ]);
    const [itemA, itemB] = await Promise.all([
      createTestMenuItem(restaurantA._id),
      createTestMenuItem(restaurantB._id),
    ]);

    const { customer, cookie, addressId } = await setupCheckout(
      '198.51.100.247',
      [
        {
          restaurantId: String(restaurantA._id),
          menuItemId: String(itemA._id),
          name: itemA.name,
        },
        {
          restaurantId: String(restaurantB._id),
          menuItemId: String(itemB._id),
          name: itemB.name,
        },
      ]
    );

    // Two existing orders plus two new orders would reach four, above the cap.
    await Promise.all([
      createTestOrder(customer._id, restaurantA._id, { status: 'delivered' }),
      createTestOrder(customer._id, restaurantA._id, { status: 'cancelled' }),
    ]);

    const response = await checkout(cookie, addressId, '198.51.100.247');

    expect(response.status).toBe(409);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(2);
  });

  it('counts every order a multi-restaurant checkout creates', async () => {
    DEMO_LIMITS.ordersPerCustomer = 3;

    const [ownerA, ownerB] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
    ]);
    const [restaurantA, restaurantB] = await Promise.all([
      createTestRestaurant(ownerA._id),
      createTestRestaurant(ownerB._id),
    ]);
    const [itemA, itemB] = await Promise.all([
      createTestMenuItem(restaurantA._id),
      createTestMenuItem(restaurantB._id),
    ]);

    const { customer, cookie, addressId } = await setupCheckout(
      '198.51.100.248',
      [
        {
          restaurantId: String(restaurantA._id),
          menuItemId: String(itemA._id),
          name: itemA.name,
        },
        {
          restaurantId: String(restaurantB._id),
          menuItemId: String(itemB._id),
          name: itemB.name,
        },
      ]
    );

    await createTestOrder(customer._id, restaurantA._id, {
      status: 'delivered',
    });

    const response = await checkout(cookie, addressId, '198.51.100.248');

    expect(response.status).toBe(201);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(3);
  });

  it('serialises concurrent checkouts instead of inserting extra orders', async () => {
    DEMO_LIMITS.ordersPerCustomer = 3;

    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);
    const item = await createTestMenuItem(restaurant._id);

    const { customer, cookie, addressId } = await setupCheckout(
      '198.51.100.249',
      [
        {
          restaurantId: String(restaurant._id),
          menuItemId: String(item._id),
          name: item.name,
        },
      ]
    );

    await createTestOrder(customer._id, restaurant._id, {
      status: 'delivered',
    });

    const [first, second] = await Promise.all([
      checkout(cookie, addressId, '198.51.100.249'),
      checkout(cookie, addressId, '198.51.100.249'),
    ]);

    // One checkout creates the order; the other resumes its pending payment.
    expect(statusesOf([first, second])).toEqual([200, 201]);
    expect(await Order.countDocuments({ userId: customer._id })).toBe(2);
  });
});
