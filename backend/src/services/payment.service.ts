import mongoose from 'mongoose';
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
import { logger } from '../utils/logger.js';

export type PaymentOutcome = 'SUCCESS' | 'FAILED';

type TerminalPaymentStatus = PaymentOutcome | 'CANCELLED';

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
 *
 * A terminal payment that was claimed by the non-transaction fallback but never
 * finished (`finalizationState: 'APPLYING'`) is repaired before it is returned,
 * so polling the payment is itself a recovery path.
 */
export const getCustomerPayment = async (userId: string, paymentId: string) => {
  const payment = await Payment.findOne({ _id: paymentId, userId }).lean();
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  if (payment.finalizationState === 'APPLYING') {
    await reconcilePaymentFinalization(paymentId);
    const repaired = await Payment.findById(paymentId).lean();
    return loadPaymentResponse(repaired ?? payment);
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
 * Apply the order/cart side effects for a terminal payment. Every write is
 * idempotent so the operation can be retried after a crash:
 *
 * - `SUCCESS` moves `created` orders to `placed` and clears the cart.
 * - `FAILED`/`CANCELLED` moves `created` orders to `cancelled` and keeps the
 *   cart.
 *
 * The payment is marked `COMPLETE` last, so an interrupted run stays
 * `APPLYING` and is picked up by reconciliation.
 */
const applyFinalizationSideEffects = async (
  payment: {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    orderIds: mongoose.Types.ObjectId[];
  },
  status: TerminalPaymentStatus
): Promise<void> => {
  if (status === 'SUCCESS') {
    await Order.updateMany(
      { _id: { $in: payment.orderIds }, status: 'created' },
      { $set: { status: 'placed' } }
    );
    await Cart.updateOne({ userId: payment.userId }, { $set: { items: [] } });
  } else {
    await Order.updateMany(
      { _id: { $in: payment.orderIds }, status: 'created' },
      { $set: { status: 'cancelled' } }
    );
  }

  await Payment.updateOne(
    { _id: payment._id, finalizationState: 'APPLYING' },
    { $set: { finalizationState: 'COMPLETE' } }
  );
};

/**
 * Finish a payment whose non-transaction finalisation was interrupted after the
 * terminal status was claimed but before every order/cart write landed.
 *
 * Returns `true` when a payment was repaired. Safe to call repeatedly: the
 * side effects are idempotent and the claim is released only once the writes
 * succeed.
 */
export const reconcilePaymentFinalization = async (
  paymentId: string
): Promise<boolean> => {
  const payment = await Payment.findOne({
    _id: paymentId,
    status: { $in: ['SUCCESS', 'FAILED', 'CANCELLED'] },
    finalizationState: 'APPLYING',
  });

  if (!payment) {
    return false;
  }

  await applyFinalizationSideEffects(
    payment,
    payment.status as TerminalPaymentStatus
  );

  return true;
};

/**
 * Startup recovery for the standalone-MongoDB fallback. Finds every payment
 * left mid-finalisation and repairs it. Failures are logged and retried on the
 * next start (or lazily when the payment is read), never thrown at boot.
 */
export const reconcilePaymentFinalizations = async (): Promise<number> => {
  const stale = await Payment.find({
    status: { $in: ['SUCCESS', 'FAILED', 'CANCELLED'] },
    finalizationState: 'APPLYING',
  })
    .select('_id')
    .limit(100)
    .lean();

  let repaired = 0;

  for (const { _id } of stale) {
    try {
      if (await reconcilePaymentFinalization(String(_id))) {
        repaired += 1;
      }
    } catch (error) {
      logger.error('payments.reconcile_failed', {
        paymentId: String(_id),
        error,
      });
    }
  }

  return repaired;
};

/**
 * Development-only finalisation for standalone MongoDB deployments that do
 * not support transactions.
 *
 * The payment status and `finalizationState: 'APPLYING'` are claimed in one
 * atomic write. The order/cart writes are then applied idempotently and the
 * payment is marked `COMPLETE`. If the process dies in between, the payment
 * stays terminal with `finalizationState: 'APPLYING'`, and startup/lazy
 * reconciliation finishes the job instead of leaving orders behind.
 */
const finalizeWithoutTransaction = async (
  paymentId: string,
  status: PaymentOutcome
) => {
  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, status: 'PENDING' },
    { $set: { status, finalizationState: 'APPLYING' } },
    { new: true }
  );

  if (!payment) {
    const latest = await Payment.findById(paymentId).lean();
    if (!latest) {
      throw new AppError('Payment not found', 404);
    }

    if (latest.finalizationState === 'APPLYING') {
      await reconcilePaymentFinalization(paymentId);
      const repaired = await Payment.findById(paymentId).lean();
      return {
        ...(await loadPaymentResponse(repaired ?? latest)),
        alreadyProcessed: true,
      };
    }

    return { ...(await loadPaymentResponse(latest)), alreadyProcessed: true };
  }

  await applyFinalizationSideEffects(payment, status);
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
    if (existing.finalizationState === 'APPLYING') {
      await reconcilePaymentFinalization(paymentId);
      const repaired = await Payment.findById(paymentId).lean();
      return {
        ...(await loadPaymentResponse(repaired ?? existing)),
        alreadyProcessed: true,
      };
    }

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
      { $set: { status, finalizationState: 'COMPLETE' } },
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
