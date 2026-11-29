import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Cart } from '../../src/models/Cart.js';
import { Order } from '../../src/models/Order.js';
import { Payment } from '../../src/models/Payment.js';
import { User } from '../../src/models/User.js';
import { PENDING_PAYMENT_MESSAGE } from '../../src/services/cart.service.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestAddress,
  createTestCart,
  createTestMenuItem,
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

const setupCustomer = async (ip: string) => {
  const customer = await createTestUser();
  const signIn = await login(customer.email, TEST_PASSWORD, ip);
  const address = await createTestAddress(customer._id);

  return {
    customer,
    cookie: cookieHeader(signIn),
    addressId: String(address._id),
  };
};

const addToCart = (cookie: string, menuItemId: string, ip: string) =>
  request(app)
    .post('/api/cart/add')
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send({ menuItemId, quantity: 1 });

/**
 * Checkout is the server-authoritative pricing boundary: every price, fee and
 * total is recalculated from the database, the cart splits per restaurant, and
 * a pending payment can be resumed without duplicating orders.
 */
describe('checkout pricing and cart locking', () => {
  it('recalculates prices from the database and ignores the cart price', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id, { deliveryFee: 2.99 });
    const item = await createTestMenuItem(restaurant._id, { price: 9.99 });
    const { customer, cookie, addressId } = await setupCustomer('198.51.100.101');

    await createTestCart(customer._id, [
      {
        menuItemId: item._id,
        restaurantId: restaurant._id,
        name: item.name,
        // Deliberately wrong: checkout must use the menu item price.
        price: 0.01,
        quantity: 2,
      },
    ]);

    const response = await checkout(cookie, addressId, '198.51.100.101');

    expect(response.status).toBe(201);
    expect(response.body.data.resumed).toBe(false);
    expect(response.body.data.payment).toMatchObject({
      status: 'PENDING',
      method: 'MOCK',
      amount: 23.97,
    });
    expect(response.body.data.orders).toHaveLength(1);
    expect(response.body.data.orders[0]).toMatchObject({
      subtotal: 19.98,
      deliveryFee: 2.99,
      taxAmount: 1,
      totalAmount: 23.97,
      status: 'created',
    });

    const stored = await Order.findById(response.body.data.orders[0]._id).lean();
    expect(stored?.items[0]).toMatchObject({
      priceAtOrder: 9.99,
      quantity: 2,
    });
    expect(stored?.paymentId?.toString()).toBe(response.body.data.payment._id);
  });

  it('splits a multi-restaurant cart into one order per restaurant and one payment', async () => {
    const [ownerA, ownerB] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
    ]);
    const restaurantA = await createTestRestaurant(ownerA._id, {
      name: 'Kitchen A',
      deliveryFee: 2.99,
    });
    const restaurantB = await createTestRestaurant(ownerB._id, {
      name: 'Kitchen B',
      deliveryFee: 1.5,
    });
    const [itemA, itemB] = await Promise.all([
      createTestMenuItem(restaurantA._id, { price: 9.99 }),
      createTestMenuItem(restaurantB._id, { price: 4.5 }),
    ]);
    const { customer, cookie, addressId } = await setupCustomer('198.51.100.102');

    await createTestCart(customer._id, [
      {
        menuItemId: itemA._id,
        restaurantId: restaurantA._id,
        name: itemA.name,
        price: 9.99,
        quantity: 1,
      },
      {
        menuItemId: itemB._id,
        restaurantId: restaurantB._id,
        name: itemB.name,
        price: 4.5,
        quantity: 3,
      },
    ]);

    const response = await checkout(cookie, addressId, '198.51.100.102');

    expect(response.status).toBe(201);

    const { payment, orders } = response.body.data;
    expect(orders).toHaveLength(2);
    expect(payment.orderIds).toHaveLength(2);
    // 9.99 + 2.99 + 0.50 = 13.48; 13.50 + 1.50 + 0.68 = 15.68.
    expect(payment.amount).toBe(29.16);

    const byRestaurant = new Map(
      orders.map((order: any) => [order.restaurantId.name, order])
    );
    expect(byRestaurant.get('Kitchen A')).toMatchObject({
      subtotal: 9.99,
      deliveryFee: 2.99,
      taxAmount: 0.5,
      totalAmount: 13.48,
    });
    expect(byRestaurant.get('Kitchen B')).toMatchObject({
      subtotal: 13.5,
      deliveryFee: 1.5,
      taxAmount: 0.68,
      totalAmount: 15.68,
    });

    expect(await Order.countDocuments({ userId: customer._id })).toBe(2);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(1);
  });

  it('resumes the pending payment instead of duplicating orders', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);
    const item = await createTestMenuItem(restaurant._id);
    const { customer, cookie, addressId } = await setupCustomer('198.51.100.103');

    await createTestCart(customer._id, [
      {
        menuItemId: item._id,
        restaurantId: restaurant._id,
        name: item.name,
        price: item.price,
        quantity: 1,
      },
    ]);

    const first = await checkout(cookie, addressId, '198.51.100.103');
    const second = await checkout(cookie, addressId, '198.51.100.103');

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.data.resumed).toBe(true);
    expect(second.body.data.payment._id).toBe(first.body.data.payment._id);

    expect(await Order.countDocuments({ userId: customer._id })).toBe(1);
    expect(await Payment.countDocuments({ userId: customer._id })).toBe(1);
  });

  it('rejects checkout when the cart is empty', async () => {
    const { cookie, addressId } = await setupCustomer('198.51.100.104');

    const response = await checkout(cookie, addressId, '198.51.100.104');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ success: false, message: 'Cart is empty' });
  });

  it('rejects an unavailable or deleted item with 409', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);
    const [unavailable, deleted] = await Promise.all([
      createTestMenuItem(restaurant._id, {
        name: 'Sold Out Dish',
        isAvailable: false,
      }),
      createTestMenuItem(restaurant._id, {
        name: 'Deleted Dish',
        isDeleted: true,
      }),
    ]);

    for (const item of [unavailable, deleted]) {
      const { customer, cookie, addressId } = await setupCustomer(
        '198.51.100.105'
      );
      await createTestCart(customer._id, [
        {
          menuItemId: item._id,
          restaurantId: restaurant._id,
          name: item.name,
          price: item.price,
          quantity: 1,
        },
      ]);

      const response = await checkout(cookie, addressId, '198.51.100.105');

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain(item.name);
      expect(await Payment.countDocuments({ userId: customer._id })).toBe(0);
    }
  });

  it('rejects items from an unapproved or inactive restaurant with 409', async () => {
    const [unapprovedOwner, inactiveOwner] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
    ]);
    const [unapproved, inactive] = await Promise.all([
      createTestRestaurant(unapprovedOwner._id, { isApproved: false }),
      createTestRestaurant(inactiveOwner._id, { isActive: false }),
    ]);

    for (const restaurant of [unapproved, inactive]) {
      const item = await createTestMenuItem(restaurant._id);
      const { customer, cookie, addressId } = await setupCustomer(
        '198.51.100.106'
      );
      await createTestCart(customer._id, [
        {
          menuItemId: item._id,
          restaurantId: restaurant._id,
          name: item.name,
          price: item.price,
          quantity: 1,
        },
      ]);

      const response = await checkout(cookie, addressId, '198.51.100.106');

      expect(response.status).toBe(409);
      expect(response.body.message).toContain(item.name);
    }
  });

  it('requires an active address owned by the customer', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);
    const item = await createTestMenuItem(restaurant._id);
    const { customer, cookie } = await setupCustomer('198.51.100.107');

    await createTestCart(customer._id, [
      {
        menuItemId: item._id,
        restaurantId: restaurant._id,
        name: item.name,
        price: item.price,
        quantity: 1,
      },
    ]);

    const otherCustomer = await createTestUser();
    const foreignAddress = await createTestAddress(otherCustomer._id);
    const inactiveAddress = await createTestAddress(customer._id, {
      isActive: false,
    });

    for (const address of [foreignAddress, inactiveAddress]) {
      const response = await checkout(
        cookie,
        String(address._id),
        '198.51.100.107'
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        message: 'Delivery address not found',
      });
    }
  });

  it('blocks cart mutations while a payment is pending', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);
    const item = await createTestMenuItem(restaurant._id);
    const { customer, cookie, addressId } = await setupCustomer('198.51.100.108');

    await createTestCart(customer._id, [
      {
        menuItemId: item._id,
        restaurantId: restaurant._id,
        name: item.name,
        price: item.price,
        quantity: 1,
      },
    ]);

    const first = await checkout(cookie, addressId, '198.51.100.108');
    expect(first.status).toBe(201);

    const mutation = await addToCart(cookie, String(item._id), '198.51.100.108');

    expect(mutation.status).toBe(409);
    expect(mutation.body).toEqual({
      success: false,
      message: PENDING_PAYMENT_MESSAGE,
    });

    // The cart itself is untouched until the payment resolves.
    const cart = await Cart.findOne({ userId: customer._id }).lean();
    expect(cart?.items).toHaveLength(1);
  });

  it('requires the customer profile name and phone before checkout', async () => {
    const { customer, cookie, addressId } = await setupCustomer('198.51.100.109');
    await User.updateOne({ _id: customer._id }, { $unset: { phone: 1 } });

    const response = await checkout(cookie, addressId, '198.51.100.109');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'Please add your name and phone number before checkout.',
    });
  });

  it('is restricted to customers', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const signIn = await login(owner.email, TEST_PASSWORD, '198.51.100.110');
    const address = await createTestAddress(owner._id);

    const response = await checkout(
      cookieHeader(signIn),
      String(address._id),
      '198.51.100.110'
    );

    expect(response.status).toBe(403);
  });
});
