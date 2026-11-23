import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { MenuItem } from '../models/MenuItem.js';
import { Payment } from '../models/Payment.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { roundCurrency } from '../utils/catalog.js';
import { calculateOrderTotals } from '../utils/pricing.js';

const MAX_CART_QUANTITY = 99;

export const PENDING_PAYMENT_MESSAGE =
  'Complete or cancel the pending payment before changing the cart.';

interface EnrichedCartItem {
  menuItemId: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
}

interface EnrichedCartGroup {
  restaurantId: string;
  restaurantName: string;
  items: EnrichedCartItem[];
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
}

const getOrCreateCart = async (userId: string) => {
  const existing = await Cart.findOne({ userId });
  if (existing) return existing;

  return Cart.create({ userId, items: [] });
};

/**
 * Cart mutations are blocked while the customer has an uncompleted payment so
 * the pending order group cannot drift away from the cart it was created from.
 */
const assertNoPendingPayment = async (userId: string) => {
  const pending = await Payment.findOne({ userId, status: 'PENDING' })
    .select('_id')
    .lean();

  if (pending) {
    throw new AppError(PENDING_PAYMENT_MESSAGE, 409);
  }
};

const assertValidQuantity = (quantity: number) => {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_CART_QUANTITY) {
    throw new AppError(`Quantity must be between 0 and ${MAX_CART_QUANTITY}`, 400);
  }
};

/**
 * A menu item can only be added when it is available, not deleted and belongs
 * to a public (approved + active) restaurant.
 */
const getPurchasableMenuItem = async (menuItemId: string) => {
  const menuItem = await MenuItem.findOne({
    _id: menuItemId,
    isDeleted: { $ne: true },
  }).lean();

  if (!menuItem) {
    throw new AppError('Menu item not found', 404);
  }

  if (!menuItem.isAvailable) {
    throw new AppError('Menu item is currently unavailable', 400);
  }

  const restaurant = await Restaurant.findOne({
    _id: menuItem.restaurantId,
    isApproved: true,
    isActive: true,
  })
    .select('_id')
    .lean();

  if (!restaurant) {
    throw new AppError('This restaurant is not accepting orders right now', 400);
  }

  return menuItem;
};

/**
 * Backend-authoritative cart read. Display data is rehydrated from the current
 * menu item, unavailable lines stay visible but are excluded from totals, and
 * refreshed prices/names are persisted back to the cart document.
 */
export const getCart = async (userId: string) => {
  const cart = await getOrCreateCart(userId);

  const menuItemIds = cart.items.map((item) => item.menuItemId);
  const restaurantIds = cart.items.map((item) => item.restaurantId);

  const [menuItems, restaurants] = await Promise.all([
    menuItemIds.length
      ? MenuItem.find({ _id: { $in: menuItemIds } }).lean()
      : Promise.resolve([]),
    restaurantIds.length
      ? Restaurant.find({ _id: { $in: restaurantIds } })
          .select('name deliveryFee isApproved isActive')
          .lean()
      : Promise.resolve([]),
  ]);

  const menuById = new Map(menuItems.map((item) => [item._id.toString(), item]));
  const restaurantById = new Map(
    restaurants.map((restaurant) => [restaurant._id.toString(), restaurant])
  );

  const groups = new Map<string, EnrichedCartGroup>();
  let cartChanged = false;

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

    if (menuItem && (line.name !== menuItem.name || line.price !== menuItem.price)) {
      line.name = menuItem.name;
      line.price = menuItem.price;
      cartChanged = true;
    }

    const price = roundCurrency(
      typeof menuItem?.price === 'number' ? menuItem.price : line.price
    );

    const key = line.restaurantId.toString();
    const group =
      groups.get(key) ??
      ({
        restaurantId: key,
        restaurantName: restaurant?.name ?? 'Unavailable restaurant',
        items: [],
        subtotal: 0,
        deliveryFee: 0,
        taxAmount: 0,
        total: 0,
      } satisfies EnrichedCartGroup);

    group.items.push({
      menuItemId: line.menuItemId.toString(),
      name: menuItem?.name ?? line.name,
      image: menuItem?.image ?? null,
      price,
      quantity: line.quantity,
      lineTotal: roundCurrency(price * line.quantity),
      isAvailable,
    });

    groups.set(key, group);
  }

  if (cartChanged) {
    await cart.save();
  }

  const enrichedGroups = Array.from(groups.values()).map((group) => {
    const restaurant = restaurantById.get(group.restaurantId);
    const availableItems = group.items.filter((item) => item.isAvailable);

    if (availableItems.length === 0) {
      return { ...group, subtotal: 0, deliveryFee: 0, taxAmount: 0, total: 0 };
    }

    const subtotal = roundCurrency(
      availableItems.reduce((sum, item) => sum + item.lineTotal, 0)
    );
    const totals = calculateOrderTotals(subtotal, restaurant?.deliveryFee);

    return {
      ...group,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      taxAmount: totals.taxAmount,
      total: totals.total,
    };
  });

  const pendingPayment = await Payment.findOne({ userId, status: 'PENDING' })
    .sort({ createdAt: -1 })
    .select('_id amount createdAt')
    .lean();

  return {
    groups: enrichedGroups,
    summary: {
      itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: roundCurrency(
        enrichedGroups.reduce((sum, group) => sum + group.subtotal, 0)
      ),
      deliveryFee: roundCurrency(
        enrichedGroups.reduce((sum, group) => sum + group.deliveryFee, 0)
      ),
      taxAmount: roundCurrency(
        enrichedGroups.reduce((sum, group) => sum + group.taxAmount, 0)
      ),
      total: roundCurrency(
        enrichedGroups.reduce((sum, group) => sum + group.total, 0)
      ),
    },
    pendingPayment: pendingPayment
      ? {
          _id: pendingPayment._id.toString(),
          amount: roundCurrency(pendingPayment.amount),
          createdAt: pendingPayment.createdAt,
        }
      : null,
  };
};

export const addItemToCart = async (
  userId: string,
  menuItemId: string,
  quantity: number
) => {
  await assertNoPendingPayment(userId);
  assertValidQuantity(quantity);

  if (quantity < 1) {
    throw new AppError('Quantity must be at least 1', 400);
  }

  const menuItem = await getPurchasableMenuItem(menuItemId);

  const cart = await getOrCreateCart(userId);
  const existingItem = cart.items.find(
    (item) => item.menuItemId.toString() === menuItemId
  );

  if (existingItem) {
    const nextQuantity = existingItem.quantity + quantity;

    if (nextQuantity > MAX_CART_QUANTITY) {
      throw new AppError(`Quantity cannot exceed ${MAX_CART_QUANTITY}`, 400);
    }

    existingItem.quantity = nextQuantity;
    existingItem.name = menuItem.name;
    existingItem.price = menuItem.price;
  } else {
    cart.items.push({
      menuItemId: new mongoose.Types.ObjectId(menuItemId),
      restaurantId: menuItem.restaurantId,
      name: menuItem.name,
      price: menuItem.price,
      quantity,
    });
  }

  await cart.save();
  return getCart(userId);
};

export const updateCartItemQuantity = async (
  userId: string,
  menuItemId: string,
  quantity: number
) => {
  await assertNoPendingPayment(userId);
  assertValidQuantity(quantity);

  if (quantity === 0) {
    return removeItemFromCart(userId, menuItemId);
  }

  const cart = await Cart.findOne({ userId });
  if (!cart) {
    throw new AppError('Cart not found', 404);
  }

  const existingItem = cart.items.find(
    (item) => item.menuItemId.toString() === menuItemId
  );

  if (!existingItem) {
    throw new AppError('Item not in cart', 404);
  }

  existingItem.quantity = quantity;
  await cart.save();

  return getCart(userId);
};

export const removeItemFromCart = async (userId: string, menuItemId: string) => {
  await assertNoPendingPayment(userId);

  const cart = await Cart.findOne({ userId });
  if (cart) {
    cart.items = cart.items.filter(
      (item) => item.menuItemId.toString() !== menuItemId
    );
    await cart.save();
  }

  return getCart(userId);
};

export const clearCart = async (userId: string) => {
  await assertNoPendingPayment(userId);

  await Cart.findOneAndUpdate({ userId }, { items: [] });
  return getCart(userId);
};
