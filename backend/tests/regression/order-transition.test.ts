import { beforeEach, describe, expect, it } from 'vitest';
import { Order } from '../../src/models/Order.js';
import { Notification } from '../../src/models/Notification.js';
import { updateOrderStatus } from '../../src/services/restaurant.service.js';
import {
  createTestOrder,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

/**
 * H-7 — owner status transitions are a compare-and-set. Two concurrent
 * requests may only advance the order once and must emit one notification.
 */
describe('H-7 atomic owner status transition', () => {
  let orderId: string;
  let restaurantId: string;
  let customerId: string;

  beforeEach(async () => {
    const [owner, customer] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'customer' }),
    ]);
    const restaurant = await createTestRestaurant(owner._id, { isApproved: true });
    const order = await createTestOrder(customer._id, restaurant._id, {
      status: 'accepted',
    });

    orderId = String(order._id);
    restaurantId = String(restaurant._id);
    customerId = String(customer._id);
  });

  it('lets exactly one concurrent accepted -> preparing request win', async () => {
    const results = await Promise.allSettled([
      updateOrderStatus(orderId, restaurantId, 'preparing'),
      updateOrderStatus(orderId, restaurantId, 'preparing'),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const failure = rejected[0] as PromiseRejectedResult;
    expect((failure.reason as { statusCode?: number }).statusCode).toBe(409);

    const stored = await Order.findById(orderId).lean();
    expect(stored?.status).toBe('preparing');

    const notifications = await Notification.countDocuments({ userId: customerId });
    expect(notifications).toBe(1);
  });

  it('rejects an invalid forward transition with 409', async () => {
    await expect(
      updateOrderStatus(orderId, restaurantId, 'delivered')
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('returns 404 for an order that does not belong to the restaurant', async () => {
    const otherOwner = await createTestUser({ role: 'restaurantOwner' });
    const otherRestaurant = await createTestRestaurant(otherOwner._id);

    await expect(
      updateOrderStatus(orderId, String(otherRestaurant._id), 'preparing')
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
