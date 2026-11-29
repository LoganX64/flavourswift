import { describe, expect, it } from 'vitest';
import { Payment } from '../../src/models/Payment.js';
import { Order } from '../../src/models/Order.js';
import { cancelCustomerOrder } from '../../src/services/order.service.js';
import { finalizePayment } from '../../src/services/payment.service.js';
import {
  createTestOrder,
  createTestPayment,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

/**
 * C-3 — cancellation and payment finalisation race on the same `PENDING`
 * payment. Whichever wins, payment and orders must agree.
 */
describe('C-3 cancellation vs payment finalisation race', () => {
  it('never commits a cancelled payment with placed orders (or vice versa)', async () => {
    for (let iteration = 0; iteration < 5; iteration += 1) {
      const [owner, customer] = await Promise.all([
        createTestUser({ role: 'restaurantOwner' }),
        createTestUser({ role: 'customer' }),
      ]);
      const restaurant = await createTestRestaurant(owner._id);
      const order = await createTestOrder(customer._id, restaurant._id, {
        status: 'created',
      });
      const payment = await createTestPayment(customer._id, [order._id], {
        status: 'PENDING',
      });

      await Order.updateOne({ _id: order._id }, { paymentId: payment._id });

      await Promise.allSettled([
        cancelCustomerOrder(String(customer._id), String(order._id)),
        finalizePayment(String(payment._id), 'SUCCESS'),
      ]);

      const [storedPayment, storedOrder] = await Promise.all([
        Payment.findById(payment._id).lean(),
        Order.findById(order._id).lean(),
      ]);

      expect(storedPayment?.status).not.toBe('PENDING');

      if (storedPayment?.status === 'SUCCESS') {
        expect(storedOrder?.status).toBe('placed');
      } else {
        expect(storedPayment?.status).toBe('CANCELLED');
        expect(storedOrder?.status).toBe('cancelled');
      }
    }
  });
});
