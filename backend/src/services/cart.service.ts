import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { MenuItem } from '../models/MenuItem.js';
import { Payment } from '../models/Payment.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { roundCurrency } from '../utils/catalog.js';
import { calculateOrderTotals } from '../utils/pricing.js';

const MAX_CART_QUANTITY = 99;
const MAX_GUEST_CART_LINES = 100;

export const PENDING_PAYMENT_MESSAGE =
  'Complete or cancel the pending payment before changing the cart.';

export interface GuestCartLine {
  menuItemId: string;
  quantity: number;
}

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

interface CartSummary {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  total: number;
}

interface CartPayload {
  groups: EnrichedCartGroup[];
  summary: CartSummary;
  removedItemIds: string[];
}

interface ResolvedCartLine {
  menuItemId: string;
  restaurantId: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  isAvailable: boolean;
}

interface ResolvedRestaurant {
  name: string;
  deliveryFee?: number;
}

const emptySummary = (): CartSummary => ({
  itemCount: 0,
  subtotal: 0,
  deliveryFee: 0,
  taxAmount: 0,
  total: 0,
});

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
 * Deduplicate guest lines and keep the same 1–99 quantity contract used by the
 * authenticated cart. This protects both the public quote and the login merge.
 */
const normalizeGuestItems = (items: GuestCartLine[]): GuestCartLine[] => {
  if (items.length > MAX_GUEST_CART_LINES) {
    throw new AppError(
      `A guest cart can contain at most ${MAX_GUEST_CART_LINES} lines`,
      400
    );
  }

  const quantities = new Map<string, number>();

  for (const item of items) {
    const nextQuantity = (quantities.get(item.menuItemId) ?? 0) + item.quantity;

    if (nextQuantity > MAX_CART_QUANTITY) {
      throw new AppError(`Quantity cannot exceed ${MAX_CART_QUANTITY}`, 400);
    }

    quantities.set(item.menuItemId, nextQuantity);
  }

  return Array.from(quantities, ([menuItemId, quantity]) => ({
    menuItemId,
    quantity,
  }));
};

/**
 * Shared cart grouping and money math. Both the authenticated cart read and
 * the public guest quote use this so totals never diverge.
 */
const buildCartPayload = (
  lines: ResolvedCartLine[],
  restaurants: Map<string, ResolvedRestaurant>,
  removedItemIds: string[] = []
): CartPayload => {
  const groups = new Map<string, EnrichedCartGroup>();

  for (const line of lines) {
    const group =
      groups.get(line.restaurantId) ??
      ({
        restaurantId: line.restaurantId,
        restaurantName:
          restaurants.get(line.restaurantId)?.name ?? 'Unavailable restaurant',
        items: [],
        subtotal: 0,
        deliveryFee: 0,
        taxAmount: 0,
        total: 0,
      } satisfies EnrichedCartGroup);

    group.items.push({
      menuItemId: line.menuItemId,
      name: line.name,
      image: line.image,
      price: line.price,
      quantity: line.quantity,
      lineTotal: roundCurrency(line.price * line.quantity),
      isAvailable: line.isAvailable,
    });

    groups.set(line.restaurantId, group);
  }

  const enrichedGroups = Array.from(groups.values()).map((group) => {
    const availableItems = group.items.filter((item) => item.isAvailable);

    if (availableItems.length === 0) {
      return { ...group, subtotal: 0, deliveryFee: 0, taxAmount: 0, total: 0 };
    }

    const subtotal = roundCurrency(
      availableItems.reduce((sum, item) => sum + item.lineTotal, 0)
    );
    const totals = calculateOrderTotals(
      subtotal,
      restaurants.get(group.restaurantId)?.deliveryFee
    );

    return {
      ...group,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      taxAmount: totals.taxAmount,
      total: totals.total,
    };
  });

  return {
    groups: enrichedGroups,
    summary: {
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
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
    removedItemIds,
  };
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

  const resolvedLines: ResolvedCartLine[] = [];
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
      menuItem && typeof menuItem.price === 'number'
        ? menuItem.price
        : line.price
    );

    resolvedLines.push({
      menuItemId: line.menuItemId.toString(),
      restaurantId: line.restaurantId.toString(),
      name: menuItem?.name ?? line.name,
      image: menuItem?.image ?? null,
      price,
      quantity: line.quantity,
      isAvailable,
    });
  }

  if (cartChanged) {
    await cart.save();
  }

  const resolvedRestaurants = new Map<string, ResolvedRestaurant>(
    restaurants.map((restaurant) => [
      restaurant._id.toString(),
      {
        name: restaurant.name,
        deliveryFee:
          typeof restaurant.deliveryFee === 'number'
            ? restaurant.deliveryFee
            : undefined,
      },
    ])
  );

  const payload = buildCartPayload(resolvedLines, resolvedRestaurants);

  const pendingPayment = await Payment.findOne({ userId, status: 'PENDING' })
    .sort({ createdAt: -1 })
    .select('_id amount createdAt')
    .lean();

  return {
    groups: payload.groups,
    summary: payload.summary,
    pendingPayment: pendingPayment
      ? {
          _id: pendingPayment._id.toString(),
          amount: roundCurrency(pendingPayment.amount),
          createdAt: pendingPayment.createdAt,
        }
      : null,
  };
};

/**
 * Public guest-cart quote. The browser stores only item ids and quantities;
 * names, prices, availability, fees and tax always come from the database.
 */
export const quoteGuestCart = async (items: GuestCartLine[]) => {
  const normalized = normalizeGuestItems(items);

  if (normalized.length === 0) {
    return {
      groups: [],
      summary: emptySummary(),
      pendingPayment: null,
      removedItemIds: [],
    };
  }

  const menuItems = await MenuItem.find({
    _id: { $in: normalized.map((item) => item.menuItemId) },
  }).lean();

  const menuById = new Map(menuItems.map((item) => [item._id.toString(), item]));
  const restaurantIds = menuItems.map((item) => item.restaurantId);

  const restaurants = restaurantIds.length
    ? await Restaurant.find({ _id: { $in: restaurantIds } })
        .select('name deliveryFee isApproved isActive')
        .lean()
    : [];

  const restaurantById = new Map(
    restaurants.map((restaurant) => [restaurant._id.toString(), restaurant])
  );

  const resolvedLines: ResolvedCartLine[] = [];
  const removedItemIds: string[] = [];

  for (const line of normalized) {
    const menuItem = menuById.get(line.menuItemId);

    if (!menuItem) {
      removedItemIds.push(line.menuItemId);
      continue;
    }

    const restaurant = restaurantById.get(menuItem.restaurantId.toString());
    const isPublic =
      restaurant?.isApproved === true && restaurant?.isActive === true;

    resolvedLines.push({
      menuItemId: line.menuItemId,
      restaurantId: menuItem.restaurantId.toString(),
      name: menuItem.name,
      image: menuItem.image ?? null,
      price: roundCurrency(menuItem.price),
      quantity: line.quantity,
      isAvailable: Boolean(
        menuItem.isAvailable === true &&
          menuItem.isDeleted !== true &&
          isPublic
      ),
    });
  }

  const resolvedRestaurants = new Map<string, ResolvedRestaurant>();

  for (const restaurant of restaurants) {
    const isPublic =
      restaurant.isApproved === true && restaurant.isActive === true;

    resolvedRestaurants.set(restaurant._id.toString(), {
      name: isPublic ? restaurant.name : 'Unavailable restaurant',
      deliveryFee:
        typeof restaurant.deliveryFee === 'number'
          ? restaurant.deliveryFee
          : undefined,
    });
  }

  const payload = buildCartPayload(
    resolvedLines,
    resolvedRestaurants,
    removedItemIds
  );

  return {
    groups: payload.groups,
    summary: payload.summary,
    pendingPayment: null,
    removedItemIds,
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

/**
 * Merge a guest cart into the authenticated cart after login. Items that are
 * no longer purchasable are skipped instead of failing the whole merge, and
 * quantities are capped at the standard cart maximum.
 */
export const mergeGuestCart = async (
  userId: string,
  items: GuestCartLine[]
) => {
  await assertNoPendingPayment(userId);

  const normalized = normalizeGuestItems(items);

  if (normalized.length === 0) {
    return { ...(await getCart(userId)), skippedItemIds: [] };
  }

  const menuItems = await MenuItem.find({
    _id: { $in: normalized.map((item) => item.menuItemId) },
    isDeleted: { $ne: true },
  }).lean();

  const restaurantIds = menuItems.map((item) => item.restaurantId);
  const restaurants = restaurantIds.length
    ? await Restaurant.find({
        _id: { $in: restaurantIds },
        isApproved: true,
        isActive: true,
      })
        .select('_id')
        .lean()
    : [];

  const purchasableRestaurantIds = new Set(
    restaurants.map((restaurant) => restaurant._id.toString())
  );
  const menuById = new Map(menuItems.map((item) => [item._id.toString(), item]));
  const cart = await getOrCreateCart(userId);
  const skippedItemIds: string[] = [];

  for (const line of normalized) {
    const menuItem = menuById.get(line.menuItemId);

    if (
      !menuItem ||
      menuItem.isAvailable !== true ||
      !purchasableRestaurantIds.has(menuItem.restaurantId.toString())
    ) {
      skippedItemIds.push(line.menuItemId);
      continue;
    }

    const existingItem = cart.items.find(
      (item) => item.menuItemId.toString() === line.menuItemId
    );

    if (existingItem) {
      existingItem.quantity = Math.min(
        MAX_CART_QUANTITY,
        existingItem.quantity + line.quantity
      );
      existingItem.name = menuItem.name;
      existingItem.price = menuItem.price;
    } else {
      cart.items.push({
        menuItemId: new mongoose.Types.ObjectId(line.menuItemId),
        restaurantId: menuItem.restaurantId,
        name: menuItem.name,
        price: menuItem.price,
        quantity: Math.min(MAX_CART_QUANTITY, line.quantity),
      });
    }
  }

  await cart.save();

  return { ...(await getCart(userId)), skippedItemIds };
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
