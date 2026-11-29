import { Payment } from '../models/Payment.js';
import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { AppError } from '../utils/AppError.js';
import { roundCurrency } from '../utils/catalog.js';
import { isDemoPaymentsEnabled } from '../utils/pricing.js';
import {
  endOptionalTransaction,
  isTransientTransactionError,
  startOptionalTransaction,
} from '../utils/transactions.js';
import { notifyOrderEvent } from './order-notification.service.js';

export type PaymentOutcome = 'SUCCESS' | 'FAILED';

const toOrderSummary = (order: any) => {
  const restaurant = order.restaurantId;
  const populated =
    restaurant && typeof restaurant === 'object' && 'name' in restaurant;

  return {
    _id: order._id.toString(),
    restaurantId: {
      _id: populated ? String(restaurant._id) : String(restaurant),
      name: populated ? restaurant.name : '',
    },
    status: order.status,
    totalAmount: roundCurrency(order.totalAmount ?? 0),
  };
};

const toPaymentSummary = (payment: any) => ({
  _id: payment._id.toString(),
  amount: roundCurrency(payment.amount),
  status: payment.status,
  method: payment.method,
  createdAt: payment.createdAt,
  orderIds: (payment.orderIds ?? []).map((id: unknown) => String(id)),
});

const loadPaymentResponse = async (payment: any) => {
  const orders = await Order.find({ _id: { $in: payment.orderIds } })
    .populate('restaurantId', 'name')
    .lean();

  return {
    payment: toPaymentSummary(payment),
    orders: orders.map(toOrderSummary),
  };
};

/**
 * Owner-scoped payment read used to resume or poll the demo payment flow.
 * Payments owned by another customer are indistinguishable from missing ones.
 */
export const getCustomerPayment = async (userId: string, paymentId: string) => {
  const payment = await Payment.findOne({ _id: paymentId, userId }).lean();
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  return loadPaymentResponse(payment);
};

/**
 * Create the customer-facing notifications for a committed payment outcome.
 * A failed payment is one notification per payment group; a successful
 * payment notifies per restaurant order. Failures are swallowed by
 * `notifyOrderEvent`, so they can never affect the payment transition.
 */
const notifyPaymentOutcome = async (
  payment: any,
  status: PaymentOutcome
): Promise<void> => {
  const orders = await Order.find({ _id: { $in: payment.orderIds } })
    .populate('restaurantId', 'name')
    .lean();

  if (status === 'SUCCESS') {
    await Promise.allSettled(
      orders.map((order) => notifyOrderEvent(payment.userId, order, 'placed'))
    );
    return;
  }

  if (orders.length > 0) {
    await notifyOrderEvent(payment.userId, orders[0], 'payment_failed');
  }
};

/**
 * Development-only finalisation for standalone MongoDB deployments that do
 * not support transactions. The payment status is claimed atomically, then
 * order/cart updates are applied with compensating rollback on failure.
 */
const finalizeWithoutTransaction = async (
  paymentId: string,
  status: PaymentOutcome
) => {
  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, status: 'PENDING' },
    { $set: { status } },
    { new: true }
  );

  if (!payment) {
    const latest = await Payment.findById(paymentId).lean();
    if (!latest) {
      throw new AppError('Payment not found', 404);
    }

    return { ...(await loadPaymentResponse(latest)), alreadyProcessed: true };
  }

  const orderStatus = status === 'SUCCESS' ? 'placed' : 'cancelled';

  try {
    await Order.updateMany(
      { _id: { $in: payment.orderIds }, status: 'created' },
      { status: orderStatus }
    );

    if (status === 'SUCCESS') {
      await Cart.updateOne({ userId: payment.userId }, { items: [] });
    }
  } catch (error) {
    await Promise.all([
      Payment.updateOne({ _id: paymentId, status }, { status: 'PENDING' }),
      Order.updateMany(
        { _id: { $in: payment.orderIds }, status: orderStatus },
        { status: 'created' }
      ),
    ]).catch(() => undefined);

    throw error;
  }

  await notifyPaymentOutcome(payment, status);

  return {
    ...(await loadPaymentResponse(payment.toObject())),
    alreadyProcessed: false,
  };
};

/**
 * Shared finalisation used by the demo-confirm endpoint and the mock webhook.
 *
 * - `SUCCESS` marks the payment successful, moves the linked orders to
 *   `placed` and clears the customer's cart.
 * - `FAILED` marks the payment failed, cancels the linked `created` orders and
 *   keeps the cart intact.
 * - Already-processed payments are returned unchanged with
 *   `alreadyProcessed: true`; the transition is never applied twice.
 */
export const finalizePayment = async (
  paymentId: string,
  status: PaymentOutcome
) => {
  const existing = await Payment.findById(paymentId).lean();
  if (!existing) {
    throw new AppError('Payment not found', 404);
  }

  if (existing.status !== 'PENDING') {
    return { ...(await loadPaymentResponse(existing)), alreadyProcessed: true };
  }

  const session = await startOptionalTransaction();

  if (!session) {
    return finalizeWithoutTransaction(paymentId, status);
  }

  try {
    // Compare-and-set the payment status inside the transaction. Only one of
    // cancellation/finalisation can claim a `PENDING` payment, so the two can
    // never commit divergent states.
    const payment = await Payment.findOneAndUpdate(
      { _id: paymentId, status: 'PENDING' },
      { $set: { status } },
      { new: true, session }
    );

    if (!payment) {
      await session.abortTransaction();

      const latest = await Payment.findById(paymentId).lean();
      if (!latest) {
        throw new AppError('Payment not found', 404);
      }

      return {
        ...(await loadPaymentResponse(latest)),
        alreadyProcessed: true,
      };
    }

    await Order.updateMany(
      { _id: { $in: payment.orderIds }, status: 'created' },
      { status: status === 'SUCCESS' ? 'placed' : 'cancelled' },
      { session }
    );

    if (status === 'SUCCESS') {
      await Cart.updateOne(
        { userId: payment.userId },
        { items: [] },
        { session }
      );
    }

    await session.commitTransaction();

    await notifyPaymentOutcome(payment, status);

    return {
      ...(await loadPaymentResponse(payment.toObject())),
      alreadyProcessed: false,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    // A concurrent cancellation claimed the payment first; report the
    // committed state instead of a transient write conflict.
    if (isTransientTransactionError(error)) {
      const latest = await Payment.findById(paymentId).lean();
      if (latest && latest.status !== 'PENDING') {
        return {
          ...(await loadPaymentResponse(latest)),
          alreadyProcessed: true,
        };
      }
    }

    throw error;
  } finally {
    endOptionalTransaction(session);
  }
};

/**
 * Demo-only payment confirmation. The backend owns the transition; the
 * frontend never writes order statuses directly.
 */
export const demoConfirmPayment = async (
  userId: string,
  paymentId: string,
  outcome: PaymentOutcome
) => {
  if (!isDemoPaymentsEnabled()) {
    throw new AppError('Demo payments are disabled', 404);
  }

  const payment = await Payment.findOne({ _id: paymentId, userId }).lean();
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  if (payment.method !== 'MOCK') {
    throw new AppError('Only demo payments can be confirmed here', 400);
  }

  return finalizePayment(paymentId, outcome);
};
