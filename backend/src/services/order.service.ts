import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Address } from '../models/Address.js';
import { Payment } from '../models/Payment.js';
import { MenuItem } from '../models/MenuItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { roundCurrency } from '../utils/catalog.js';
import {
  calculateOrderTotals,
  getConfiguredDeliveryFee,
} from '../utils/pricing.js';
import { DEMO_LIMITS, assertWithinDemoLimit, orderLimitMessage } from '../utils/demo-limits.js';
import {
  endOptionalTransaction,
  isTransientTransactionError,
  startOptionalTransaction,
} from '../utils/transactions.js';
import { notifyOrderEvent } from './order-notification.service.js';
import { reconcilePaymentFinalization } from './payment.service.js';

const MAX_DELIVERY_INSTRUCTIONS_LENGTH = 300;
const CUSTOMER_ORDER_RESTAURANT_FIELDS = 'name imageUrl';
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const isPendingPaymentConflict = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const databaseError = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
    message?: string;
  };

  return (
    databaseError.code === 11000 &&
    (databaseError.keyPattern?.userId === 1 ||
      databaseError.message?.includes('uniq_pending_payment_per_user') === true)
  );
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export type CustomerOrderGroup =
  | 'all'
  | 'active'
  | 'delivered'
  | 'closed'
  | 'past';

export interface CustomerOrderQuery {
  page: number;
  limit: number;
  group: CustomerOrderGroup;
  search?: string;
  restaurantId?: string;
}

const CUSTOMER_ORDER_GROUP_STATUSES: Record<
  Exclude<CustomerOrderGroup, 'all'>,
  string[]
> = {
  active: ['created', 'placed', 'accepted', 'preparing', 'out_for_delivery'],
  delivered: ['delivered'],
  closed: ['rejected', 'cancelled'],
  past: ['delivered', 'rejected', 'cancelled'],
};

interface ValidatedCartLine {
  menuItemId: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
}

interface RestaurantGroup {
  restaurantId: mongoose.Types.ObjectId;
  restaurantName: string;
  deliveryFee?: number;
  items: ValidatedCartLine[];
}

interface CheckoutCatalogSnapshot {
  menuById: Map<string, any>;
  restaurantById: Map<string, any>;
}

/**
 * Read the menu items and restaurants a checkout depends on. The same helper is
 * used for the initial pre-check and for the re-check inside the transaction
 * (M-17); passing a session makes the second read part of the transaction.
 */
const loadCheckoutCatalog = async (
  menuItemIds: mongoose.Types.ObjectId[],
  restaurantIds: mongoose.Types.ObjectId[],
  session: mongoose.ClientSession | null
): Promise<CheckoutCatalogSnapshot> => {
  const menuQuery = MenuItem.find({ _id: { $in: menuItemIds } });
  const restaurantQuery = Restaurant.find({ _id: { $in: restaurantIds } });

  if (session) {
    menuQuery.session(session);
    restaurantQuery.session(session);
  }

  // Sequential reads: when a session is passed, the first operation starts the
  // transaction. Two concurrent first operations would both send
  // `startTransaction` for the same transaction number, which MongoDB rejects.
  const menuItems = await menuQuery.lean();
  const restaurants = await restaurantQuery.lean();

  return {
    menuById: new Map(menuItems.map((item) => [item._id.toString(), item])),
    restaurantById: new Map(
      restaurants.map((restaurant) => [restaurant._id.toString(), restaurant])
    ),
  };
};

/**
 * Revalidate the catalog snapshot captured just before the order inserts.
 *
 * A restaurant can be deactivated or an item can be sold out, deleted or
 * repriced between the initial checkout check and the transaction. Because the
 * order snapshot is immutable, charging the stale price would be permanent, so
 * any drift aborts the checkout with `409` and nothing is written.
 */
const assertCheckoutCatalogUnchanged = (
  snapshot: CheckoutCatalogSnapshot,
  lines: ValidatedCartLine[],
  groups: Map<string, RestaurantGroup>
): void => {
  const unavailableNames = new Set<string>();
  const repricedNames = new Set<string>();

  for (const line of lines) {
    const menuItem = snapshot.menuById.get(line.menuItemId.toString());
    const restaurant = snapshot.restaurantById.get(line.restaurantId.toString());

    const stillAvailable = Boolean(
      menuItem &&
        menuItem.isAvailable === true &&
        menuItem.isDeleted !== true &&
        restaurant &&
        restaurant.isApproved === true &&
        restaurant.isActive === true
    );

    if (!stillAvailable) {
      unavailableNames.add(menuItem?.name ?? line.name);
      continue;
    }

    if (roundCurrency(menuItem.price) !== line.price) {
      repricedNames.add(menuItem.name ?? line.name);
    }
  }

  if (unavailableNames.size > 0) {
    throw new AppError(
      `Some items are no longer available: ${Array.from(unavailableNames).join(', ')}. Update your cart and try again.`,
      409
    );
  }

  if (repricedNames.size > 0) {
    throw new AppError(
      `Prices changed while checking out: ${Array.from(repricedNames).join(', ')}. Review your cart and try again.`,
      409
    );
  }

  for (const group of groups.values()) {
    const restaurant = snapshot.restaurantById.get(
      group.restaurantId.toString()
    );
    const currentFee = roundCurrency(
      restaurant?.deliveryFee ?? getConfiguredDeliveryFee()
    );
    const checkedFee = roundCurrency(
      group.deliveryFee ?? getConfiguredDeliveryFee()
    );

    if (currentFee !== checkedFee) {
      throw new AppError(
        'Delivery fees changed while checking out. Review your cart and try again.',
        409
      );
    }
  }
};

const toCheckoutOrder = (order: any) => {
  const restaurant = order.restaurantId;
  const populated =
    restaurant && typeof restaurant === 'object' && 'name' in restaurant;

  return {
    _id: order._id.toString(),
    restaurantId: {
      _id: populated ? String(restaurant._id) : String(restaurant),
      name: populated ? restaurant.name : '',
    },
    subtotal: roundCurrency(order.subtotal ?? order.totalAmount ?? 0),
    deliveryFee: roundCurrency(order.deliveryFee ?? 0),
    taxAmount: roundCurrency(order.taxAmount ?? 0),
    totalAmount: roundCurrency(order.totalAmount ?? 0),
    status: order.status,
  };
};

const toCheckoutPayment = (payment: any) => ({
  _id: payment._id.toString(),
  amount: roundCurrency(payment.amount),
  status: payment.status,
  method: payment.method,
  orderIds: (payment.orderIds ?? []).map((id: unknown) => String(id)),
});

const loadCheckoutResponse = async (payment: any, resumed: boolean) => {
  const orders = await Order.find({ _id: { $in: payment.orderIds } })
    .populate('restaurantId', 'name')
    .lean();

  return {
    payment: toCheckoutPayment(payment),
    orders: orders.map(toCheckoutOrder),
    resumed,
  };
};

/**
 * Create the customer's split orders and a single pending payment from the
 * current cart. Every price, fee and total is recalculated here; the cart is
 * only cleared after the payment succeeds.
 *
 * When the customer already has a pending payment the existing payment group
 * is returned unchanged (`resumed: true`) so reloads never duplicate orders.
 */
export const placeOrderFromCart = async (
  userId: string,
  addressId: string,
  deliveryInstructions?: string
) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('Authentication required', 401);
  }

  if (!user.name?.trim() || !user.phone?.trim()) {
    throw new AppError(
      'Please add your name and phone number before checkout.',
      400
    );
  }

  const address = await Address.findOne({
    _id: addressId,
    userId,
    isActive: true,
  }).lean();

  if (!address) {
    throw new AppError('Delivery address not found', 404);
  }

  const existingPayment = await Payment.findOne({ userId, status: 'PENDING' })
    .sort({ createdAt: -1 })
    .lean();

  if (existingPayment) {
    return loadCheckoutResponse(existingPayment, true);
  }

  const cart = await Cart.findOne({ userId }).lean();
  if (!cart || cart.items.length === 0) {
    throw new AppError('Cart is empty', 400);
  }

  const { menuById, restaurantById } = await loadCheckoutCatalog(
    cart.items.map((item) => item.menuItemId),
    cart.items.map((item) => item.restaurantId),
    null
  );

  const validatedLines: ValidatedCartLine[] = [];
  const unavailableNames = new Set<string>();

  for (const line of cart.items) {
    const menuItem = menuById.get(line.menuItemId.toString());
    const restaurant = restaurantById.get(line.restaurantId.toString());

    const isAvailable = Boolean(
      menuItem &&
        menuItem.isAvailable === true &&
        menuItem.isDeleted !== true &&
        restaurant &&
        restaurant.isApproved === true &&
        restaurant.isActive === true
    );

    if (!isAvailable || !menuItem || !restaurant) {
      unavailableNames.add(menuItem?.name ?? line.name);
      continue;
    }

    validatedLines.push({
      menuItemId: menuItem._id,
      restaurantId: restaurant._id,
      name: menuItem.name,
      price: roundCurrency(menuItem.price),
      quantity: line.quantity,
    });
  }

  if (unavailableNames.size > 0) {
    throw new AppError(
      `Some items are no longer available: ${Array.from(unavailableNames).join(', ')}. Update your cart and try again.`,
      409
    );
  }

  if (validatedLines.length === 0) {
    throw new AppError('Cart has no available items', 400);
  }

  const groups = new Map<string, RestaurantGroup>();
  for (const line of validatedLines) {
    const key = line.restaurantId.toString();
    const restaurant = restaurantById.get(key);

    const group: RestaurantGroup =
      groups.get(key) ??
      {
        restaurantId: line.restaurantId,
        restaurantName: restaurant?.name ?? '',
        deliveryFee: restaurant?.deliveryFee,
        items: [],
      };

    group.items.push(line);
    groups.set(key, group);
  }

  // Lifetime cap (M-15): every order counts, including cancelled and rejected
  // ones. A checkout inserts one order per restaurant, so account for every
  // order it is about to create. Concurrent checkouts for the same customer are
  // serialised by the unique pending-payment index
  // (`uniq_pending_payment_per_user`): the loser's transaction aborts and it
  // resumes the winner's payment instead of inserting extra orders (M-16).
  const orderCount = await Order.countDocuments({ userId });
  assertWithinDemoLimit(
    orderCount + groups.size - 1,
    DEMO_LIMITS.ordersPerCustomer,
    orderLimitMessage()
  );

  const addressSnapshot = {
    addressLine: address.addressLine,
    city: address.city,
    pincode: address.pincode,
  };

  const trimmedInstructions = deliveryInstructions?.trim();
  const instructions = trimmedInstructions
    ? trimmedInstructions.slice(0, MAX_DELIVERY_INSTRUCTIONS_LENGTH)
    : undefined;

  const session = await startOptionalTransaction();
  const paymentId = new mongoose.Types.ObjectId();
  const createdOrderIds: mongoose.Types.ObjectId[] = [];
  let paymentDocument: any;

  try {
    // M-17: re-read the catalog inside the transaction and revalidate before
    // any order is written. The pre-check above is only a fast fail; a
    // restaurant or item can change between that check and the inserts.
    const freshCatalog = await loadCheckoutCatalog(
      validatedLines.map((line) => line.menuItemId),
      Array.from(groups.values()).map((group) => group.restaurantId),
      session
    );
    assertCheckoutCatalogUnchanged(freshCatalog, validatedLines, groups);

    const orderDocuments = [];
    let grandTotal = 0;

    for (const group of groups.values()) {
      const subtotal = roundCurrency(
        group.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
      );
      const totals = calculateOrderTotals(subtotal, group.deliveryFee);
      grandTotal = roundCurrency(grandTotal + totals.total);

      const orderId = new mongoose.Types.ObjectId();
      createdOrderIds.push(orderId);

      orderDocuments.push({
        _id: orderId,
        userId: new mongoose.Types.ObjectId(userId),
        restaurantId: group.restaurantId,
        paymentId,
        items: group.items.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          priceAtOrder: item.price,
          quantity: item.quantity,
        })),
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        taxAmount: totals.taxAmount,
        totalAmount: totals.total,
        deliveryInstructions: instructions,
        status: 'created',
        addressSnapshot,
      });
    }

    await Order.insertMany(
      orderDocuments,
      session ? { session } : {}
    );

    [paymentDocument] = await Payment.create(
      [
        {
          _id: paymentId,
          userId,
          orderIds: createdOrderIds,
          amount: grandTotal,
          status: 'PENDING',
          method: 'MOCK',
        },
      ],
      session ? { session } : {}
    );

    if (session) {
      await session.commitTransaction();
    }
  } catch (error) {
    if (session?.inTransaction()) {
      await session.abortTransaction();
    }

    // Development-only compensation for the standalone-MongoDB fallback.
    if (!session) {
      await Promise.all([
        Order.deleteMany({ _id: { $in: createdOrderIds } }),
        Payment.deleteOne({ _id: paymentId }),
      ]).catch(() => undefined);
    }

    if (isPendingPaymentConflict(error) || isTransientTransactionError(error)) {
      const concurrentPayment = await Payment.findOne({
        userId,
        status: 'PENDING',
      })
        .sort({ createdAt: -1 })
        .lean();

      if (concurrentPayment) {
        return loadCheckoutResponse(concurrentPayment, true);
      }
    }

    throw error;
  } finally {
    endOptionalTransaction(session);
  }

  return loadCheckoutResponse(paymentDocument.toObject(), false);
};

/**
 * Normalise a customer order so the list and detail endpoints always return
 * a populated restaurant and the breakdown fields. Orders created before the
 * breakdown fields existed fall back to safe values.
 */
const toCustomerOrder = (order: any) => {
  const restaurant = order.restaurantId;
  const populated =
    restaurant && typeof restaurant === 'object' && 'name' in restaurant;

  return {
    _id: String(order._id),
    userId: order.userId ? String(order.userId) : undefined,
    restaurantId: {
      _id: populated ? String(restaurant._id) : String(restaurant ?? ''),
      name: populated ? restaurant.name : 'Restaurant',
      imageUrl: populated ? restaurant.imageUrl ?? null : null,
    },
    items: (order.items ?? []).map((item: any) => ({
      menuItemId: String(item.menuItemId),
      name: item.name,
      priceAtOrder: roundCurrency(item.priceAtOrder ?? 0),
      quantity: item.quantity,
    })),
    subtotal: roundCurrency(order.subtotal ?? order.totalAmount ?? 0),
    deliveryFee: roundCurrency(order.deliveryFee ?? 0),
    taxAmount: roundCurrency(order.taxAmount ?? 0),
    totalAmount: roundCurrency(order.totalAmount ?? 0),
    deliveryInstructions: order.deliveryInstructions,
    status: order.status,
    rejectionReason: order.rejectionReason,
    rejectionNote: order.rejectionNote,
    addressSnapshot: order.addressSnapshot,
    paymentId: order.paymentId ? String(order.paymentId) : undefined,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};

const loadCancellationOrders = async (
  userId: string,
  orderIds: mongoose.Types.ObjectId[]
): Promise<ReturnType<typeof toCustomerOrder>[]> => {
  const orders = await Order.find({ _id: { $in: orderIds }, userId })
    .populate('restaurantId', CUSTOMER_ORDER_RESTAURANT_FIELDS)
    .sort({ createdAt: -1 })
    .lean();

  return orders.map(toCustomerOrder);
};

/**
 * Get a paginated page of orders for a customer, newest first, with the
 * restaurant populated. `group` maps the UI filter groups to status sets;
 * `search` matches the restaurant name or a full order id.
 */
export const getCustomerOrders = async (
  userId: string,
  query: Partial<CustomerOrderQuery> = {}
) => {
  const page = query.page ?? 1;
  const limit = query.limit ?? 5;
  const group = query.group ?? 'all';
  const { search, restaurantId } = query;

  const filter: Record<string, unknown> = { userId };

  if (group !== 'all') {
    filter.status = { $in: CUSTOMER_ORDER_GROUP_STATUSES[group] };
  }

  let restaurantScope: mongoose.Types.ObjectId[] | undefined;
  if (restaurantId) {
    restaurantScope = [new mongoose.Types.ObjectId(restaurantId)];
  }

  if (search) {
    if (OBJECT_ID_PATTERN.test(search)) {
      filter._id = search;
    } else {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matches = await Restaurant.find({ name: regex }).select('_id').lean();
      const matchedIds = matches.map((match) => match._id);

      restaurantScope = restaurantScope
        ? restaurantScope.filter((id) =>
            matchedIds.some((match) => String(match) === String(id))
          )
        : matchedIds;
    }
  }

  if (restaurantScope) {
    filter.restaurantId = { $in: restaurantScope };
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('restaurantId', CUSTOMER_ORDER_RESTAURANT_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders: orders.map(toCustomerOrder),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get a single order for a customer. Orders owned by another customer are
 * indistinguishable from missing orders.
 */
export const getOrderDetails = async (userId: string, orderId: string) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new AppError('Invalid order ID', 400);
  }

  const order = await Order.findOne({ _id: orderId, userId })
    .populate('restaurantId', CUSTOMER_ORDER_RESTAURANT_FIELDS)
    .lean();

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  return toCustomerOrder(order);
};

/**
 * Cancel an unpaid (`created`) customer order.
 *
 * - Only the owner can cancel.
 * - Cancelling one order in a split payment group cancels every order in that
 *   group that is still `created` and marks the payment `CANCELLED`.
 * - Paid or in-progress orders are rejected with `409`.
 * - Repeating the request for an already-cancelled order is idempotent and
 *   never duplicates notifications.
 */
export const cancelCustomerOrder = async (userId: string, orderId: string) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new AppError('Invalid order ID', 400);
  }

  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) {
    throw new AppError('Order not found', 404);
  }

  const payment = order.paymentId
    ? await Payment.findOne({ _id: order.paymentId, userId }).lean()
    : null;

  if (order.status !== 'created') {
    // A failed payment cancels its orders too, so both terminal payment
    // statuses count as an already-cancelled order.
    const idempotent =
      order.status === 'cancelled' &&
      (!payment ||
        payment.status === 'CANCELLED' ||
        payment.status === 'FAILED');

    if (!idempotent) {
      throw new AppError('Order can no longer be cancelled.', 409);
    }

    const currentOrders = await loadCancellationOrders(
      userId,
      payment ? payment.orderIds : [order._id]
    );

    return {
      orders: currentOrders,
      payment: payment
        ? { _id: String(payment._id), status: payment.status }
        : null,
      alreadyCancelled: true,
    };
  }

  if (payment?.status === 'SUCCESS') {
    throw new AppError('Order can no longer be cancelled.', 409);
  }

  const groupOrders = payment
    ? await Order.find({ _id: { $in: payment.orderIds }, userId }).lean()
    : [order];

  const cancellableIds = groupOrders
    .filter((candidate) => candidate.status === 'created')
    .map((candidate) => candidate._id);

  // The target was read as `created`; keep it in the set even if a concurrent
  // change made the group read stale.
  if (!cancellableIds.some((id) => String(id) === String(order._id))) {
    cancellableIds.push(order._id);
  }

  const session = await startOptionalTransaction();
  const sessionOptions = session ? { session } : {};
  const cancelledIds: string[] = [];
  let paymentClaimed = false;
  let sideEffectsApplied = false;

  try {
    // Claim the payment with a compare-and-set so finalisation cannot succeed
    // concurrently. If another request already changed it, fall through to
    // the committed state instead of overwriting it.
    if (payment) {
      const claimed = await Payment.findOneAndUpdate(
        { _id: payment._id, userId, status: 'PENDING' },
        {
          $set: {
            status: 'CANCELLED',
            // The transaction commits the order writes with the claim. The
            // fallback marks completion after its order writes land.
            finalizationState: session ? 'COMPLETE' : 'APPLYING',
          },
        },
        { new: true, ...sessionOptions }
      );

      if (!claimed) {
        if (session) {
          await session.abortTransaction();
        }

        const latestPayment = await Payment.findById(payment._id).lean();

        if (
          latestPayment &&
          (latestPayment.status === 'CANCELLED' ||
            latestPayment.status === 'FAILED')
        ) {
          // A previous non-atomic path may have been interrupted before every
          // order was cancelled; finish it before reporting the terminal state.
          if (latestPayment.finalizationState === 'APPLYING') {
            await reconcilePaymentFinalization(String(latestPayment._id));
          }

          // Repair any order the previous non-atomic path left in `created`.
          await Order.updateMany(
            {
              _id: { $in: latestPayment.orderIds },
              userId,
              status: 'created',
            },
            { $set: { status: 'cancelled' } }
          );

          const repairedPayment = await Payment.findById(payment._id).lean();

          return {
            orders: await loadCancellationOrders(
              userId,
              latestPayment.orderIds
            ),
            payment: {
              _id: String(latestPayment._id),
              status: repairedPayment?.status ?? latestPayment.status,
            },
            alreadyCancelled: true,
          };
        }

        throw new AppError('Order can no longer be cancelled.', 409);
      }

      paymentClaimed = true;
    }

    // Cancel each order with a compare-and-set and remember only the orders
    // this request actually transitioned, so notifications are never emitted
    // for an order another request already handled.
    for (const id of cancellableIds) {
      const cancelled = await Order.findOneAndUpdate(
        { _id: id, userId, status: 'created' },
        { $set: { status: 'cancelled' } },
        { new: true, ...sessionOptions }
      );

      if (cancelled) {
        cancelledIds.push(String(cancelled._id));
      }
    }

    sideEffectsApplied = true;

    if (session) {
      await session.commitTransaction();
    } else if (payment) {
      // Release the resumable claim only after every order write landed.
      await Payment.updateOne(
        { _id: payment._id, finalizationState: 'APPLYING' },
        { $set: { finalizationState: 'COMPLETE' } }
      );
    }
  } catch (error) {
    if (session?.inTransaction()) {
      await session.abortTransaction();
    }

    let recovered = false;

    if (!session && paymentClaimed && payment) {
      if (sideEffectsApplied) {
        // Orders are cancelled but the completion marker failed. Finish the
        // claim instead of rolling back an already-applied cancellation.
        recovered = await reconcilePaymentFinalization(
          String(payment._id)
        ).catch(() => false);
      } else {
        // The order writes failed before completing. Take the claim back
        // before touching orders so a concurrent reconciler cannot finish the
        // cancellation midway through the rollback.
        try {
          const released = await Payment.updateOne(
            {
              _id: payment._id,
              status: 'CANCELLED',
              finalizationState: 'APPLYING',
            },
            { $set: { status: 'PENDING', finalizationState: 'NONE' } }
          );

          if (released.matchedCount === 0) {
            // A reconciler completed the cancellation first; keep its result.
            const latest = await Payment.findById(payment._id).lean();
            recovered =
              latest?.status === 'CANCELLED' &&
              latest.finalizationState === 'COMPLETE';
          } else if (cancelledIds.length > 0) {
            await Order.updateMany(
              { _id: { $in: cancelledIds }, status: 'cancelled' },
              { $set: { status: 'created' } }
            );
          }
        } catch {
          // Hand the claim back so reconciliation can finish the cancellation.
          await Payment.updateOne(
            { _id: payment._id, status: 'PENDING' },
            { $set: { status: 'CANCELLED', finalizationState: 'APPLYING' } }
          ).catch(() => undefined);
        }
      }
    }

    if (!recovered) {
      if (isTransientTransactionError(error)) {
        throw new AppError(
          'Order is being updated by another request. Please try again.',
          409
        );
      }

      throw error;
    }
  } finally {
    endOptionalTransaction(session);
  }

  const updatedOrders = await loadCancellationOrders(
    userId,
    payment ? payment.orderIds : [order._id]
  );
  const updatedPayment = payment
    ? await Payment.findById(payment._id).lean()
    : null;

  // Notifications run after the transition commits and are best-effort. Only
  // orders transitioned by this request are notified.
  const cancelledSet = new Set(cancelledIds);
  await Promise.allSettled(
    updatedOrders
      .filter((candidate) => cancelledSet.has(candidate._id))
      .map((candidate) => notifyOrderEvent(userId, candidate, 'cancelled'))
  );

  return {
    orders: updatedOrders,
    payment: updatedPayment
      ? { _id: String(updatedPayment._id), status: updatedPayment.status }
      : null,
    alreadyCancelled: cancelledIds.length === 0,
  };
};
