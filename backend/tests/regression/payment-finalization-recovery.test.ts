import { beforeEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { Cart } from '../../src/models/Cart.js';
import { Order } from '../../src/models/Order.js';
import { Payment } from '../../src/models/Payment.js';
import { cancelCustomerOrder } from '../../src/services/order.service.js';
import {
  finalizePayment,
  getCustomerPayment,
  reconcilePaymentFinalization,
  reconcilePaymentFinalizations,
} from '../../src/services/payment.service.js';
import {
  createTestCart,
  createTestOrder,
  createTestPayment,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

/**
 * Force the standalone-MongoDB path (no transaction) for the fallback tests.
 * The rest of the file uses the real replica-set transaction.
 */
const control = vi.hoisted(() => ({ fallback: false }));

vi.mock('../../src/utils/transactions.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../src/utils/transactions.js')>();

  return {
    ...actual,
    startOptionalTransaction: async () =>
      control.fallback ? null : actual.startOptionalTransaction(),
  };
});

const createPendingGroup = async () => {
  const [owner, customer] = await Promise.all([
    createTestUser({ role: 'restaurantOwner' }),
    createTestUser({ role: 'customer' }),
  ]);
  const restaurant = await createTestRestaurant(owner._id);
  const order = await createTestOrder(customer._id, restaurant._id, {
    status: 'created',
    totalAmount: 13.48,
  });
  const payment = await createTestPayment(customer._id, [order._id], {
    status: 'PENDING',
    amount: 13.48,
  });

  await Order.updateOne({ _id: order._id }, { paymentId: payment._id });
  await createTestCart(customer._id, [
    {
      menuItemId: new mongoose.Types.ObjectId(),
      restaurantId: restaurant._id,
      name: 'Cart Dish',
      price: 9.99,
      quantity: 1,
    },
  ]);

  return { customer, order, payment, restaurant };
};

const crashAfterClaim = async (
  paymentId: mongoose.Types.ObjectId,
  status: 'SUCCESS' | 'FAILED' | 'CANCELLED'
) => {
  await Payment.updateOne(
    { _id: paymentId },
    { $set: { status, finalizationState: 'APPLYING' } }
  );
};

describe('M-18 payment finalisation recovery', () => {
  beforeEach(() => {
    control.fallback = false;
  });

  it('marks a transactional finalisation COMPLETE atomically', async () => {
    const { customer, order, payment } = await createPendingGroup();

    const result = await finalizePayment(String(payment._id), 'SUCCESS');

    expect(result.alreadyProcessed).toBe(false);

    const [storedPayment, storedOrder, storedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(storedPayment?.status).toBe('SUCCESS');
    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);
  });

  it('marks the standalone SUCCESS fallback COMPLETE', async () => {
    control.fallback = true;
    const { customer, order, payment } = await createPendingGroup();

    const result = await finalizePayment(String(payment._id), 'SUCCESS');

    expect(result.alreadyProcessed).toBe(false);

    const [storedPayment, storedOrder, storedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(storedPayment?.status).toBe('SUCCESS');
    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);
  });

  it('marks the standalone FAILED fallback COMPLETE and keeps the cart', async () => {
    control.fallback = true;
    const { customer, order, payment } = await createPendingGroup();

    await finalizePayment(String(payment._id), 'FAILED');

    const [storedPayment, storedOrder, storedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(storedPayment?.status).toBe('FAILED');
    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect(storedOrder?.status).toBe('cancelled');
    expect(storedCart?.items).toHaveLength(1);
  });

  it('leaves a resumable claim when a fallback write fails and repairs it later', async () => {
    control.fallback = true;
    const { customer, order, payment } = await createPendingGroup();

    const updateMany = vi
      .spyOn(Order, 'updateMany')
      .mockRejectedValueOnce(new Error('simulated order write failure'));

    await expect(
      finalizePayment(String(payment._id), 'SUCCESS')
    ).rejects.toThrow('simulated order write failure');

    updateMany.mockRestore();

    const interrupted = await Payment.findById(payment._id).lean();
    expect(interrupted?.status).toBe('SUCCESS');
    expect(interrupted?.finalizationState).toBe('APPLYING');
    expect((await Order.findById(order._id).lean())?.status).toBe('created');

    expect(await reconcilePaymentFinalization(String(payment._id))).toBe(true);

    const [repairedPayment, repairedOrder, repairedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(repairedPayment?.finalizationState).toBe('COMPLETE');
    expect(repairedOrder?.status).toBe('placed');
    expect(repairedCart?.items).toEqual([]);
  });

  it('repairs a SUCCESS payment interrupted between the claim and the writes', async () => {
    const { customer, order, payment } = await createPendingGroup();
    await crashAfterClaim(payment._id, 'SUCCESS');

    expect(await reconcilePaymentFinalization(String(payment._id))).toBe(true);

    const [storedPayment, storedOrder, storedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(storedPayment?.status).toBe('SUCCESS');
    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);

    // Re-running is a no-op and never re-applies the side effects.
    expect(await reconcilePaymentFinalization(String(payment._id))).toBe(false);
    expect((await Order.findById(order._id).lean())?.status).toBe('placed');
  });

  it.each(['FAILED', 'CANCELLED'] as const)(
    'repairs an interrupted %s payment without clearing the cart',
    async (status) => {
      const { customer, order, payment } = await createPendingGroup();
      await crashAfterClaim(payment._id, status);

      expect(await reconcilePaymentFinalization(String(payment._id))).toBe(
        true
      );

      const [storedPayment, storedOrder, storedCart] = await Promise.all([
        Payment.findById(payment._id).lean(),
        Order.findById(order._id).lean(),
        Cart.findOne({ userId: customer._id }).lean(),
      ]);

      expect(storedPayment?.status).toBe(status);
      expect(storedPayment?.finalizationState).toBe('COMPLETE');
      expect(storedOrder?.status).toBe('cancelled');
      expect(storedCart?.items).toHaveLength(1);
    }
  );

  it('scans every interrupted payment and ignores completed ones', async () => {
    const first = await createPendingGroup();
    const second = await createPendingGroup();
    const third = await createPendingGroup();

    await crashAfterClaim(first.payment._id, 'SUCCESS');
    await crashAfterClaim(second.payment._id, 'FAILED');
    // A terminal payment from the transaction path must be left alone.
    await Payment.updateOne(
      { _id: third.payment._id },
      { $set: { status: 'SUCCESS', finalizationState: 'COMPLETE' } }
    );

    expect(await reconcilePaymentFinalizations()).toBe(2);

    const [firstOrder, secondOrder, thirdOrder] = await Promise.all([
      Order.findById(first.order._id).lean(),
      Order.findById(second.order._id).lean(),
      Order.findById(third.order._id).lean(),
    ]);

    expect(firstOrder?.status).toBe('placed');
    expect(secondOrder?.status).toBe('cancelled');
    expect(thirdOrder?.status).toBe('created');
  });

  it('repairs an interrupted payment when finalisation is replayed', async () => {
    const { customer, order, payment } = await createPendingGroup();
    await crashAfterClaim(payment._id, 'SUCCESS');

    const result = await finalizePayment(String(payment._id), 'SUCCESS');

    expect(result.alreadyProcessed).toBe(true);
    expect(result.payment.status).toBe('SUCCESS');

    const [storedPayment, storedOrder, storedCart] = await Promise.all([
      Payment.findById(payment._id).lean(),
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);

    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);
  });

  it('repairs an interrupted payment when the customer polls it', async () => {
    const { customer, order, payment } = await createPendingGroup();
    await crashAfterClaim(payment._id, 'FAILED');

    const result = await getCustomerPayment(
      String(customer._id),
      String(payment._id)
    );

    expect(result.payment.status).toBe('FAILED');
    expect(result.orders[0]?.status).toBe('cancelled');

    const storedPayment = await Payment.findById(payment._id).lean();
    expect(storedPayment?.finalizationState).toBe('COMPLETE');
    expect((await Order.findById(order._id).lean())?.status).toBe('cancelled');
  });

  it('cancellation fallback marks CANCELLED COMPLETE and repairs an interrupted claim', async () => {
    control.fallback = true;

    const first = await createPendingGroup();
    await cancelCustomerOrder(
      String(first.customer._id),
      String(first.order._id)
    );

    const firstPayment = await Payment.findById(first.payment._id).lean();
    expect(firstPayment?.status).toBe('CANCELLED');
    expect(firstPayment?.finalizationState).toBe('COMPLETE');

    const second = await createPendingGroup();
    await crashAfterClaim(second.payment._id, 'CANCELLED');

    const result = await cancelCustomerOrder(
      String(second.customer._id),
      String(second.order._id)
    );

    expect(result.alreadyCancelled).toBe(true);

    const [secondPayment, secondOrder] = await Promise.all([
      Payment.findById(second.payment._id).lean(),
      Order.findById(second.order._id).lean(),
    ]);

    expect(secondPayment?.status).toBe('CANCELLED');
    expect(secondPayment?.finalizationState).toBe('COMPLETE');
    expect(secondOrder?.status).toBe('cancelled');
  });
});
