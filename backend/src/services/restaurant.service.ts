import type { ClientSession, Types } from 'mongoose';
import { Restaurant, IRestaurant } from '../models/Restaurant.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order, IOrder } from '../models/Order.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import {
  DEFAULT_DELIVERY_FEE,
  DEFAULT_DELIVERY_TIME,
  CUISINE_FACET_LIMIT,
  PUBLIC_RESTAURANT_FIELDS,
  PUBLIC_RESTAURANT_PROJECTION,
  SEARCH_MENU_ITEM_LIMIT,
  SEARCH_RESTAURANT_LIMIT,
  escapeRegex,
  roundCurrency,
  toPublicMenuItem,
  toPublicRestaurant,
} from '../utils/catalog.js';
import { notifyOrderEvent } from './order-notification.service.js';
import { paginationMeta } from '../utils/pagination.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  restaurantLimitMessage,
} from '../utils/demo-limits.js';

/**
 * Re-count the demo restaurant cap and insert a restaurant inside the caller's
 * transaction/lock. Shared by the authenticated owner route and the atomic
 * onboarding endpoint, so both enforce the same cap under concurrency.
 */
export const insertRestaurantWithinCap = async (
  ownerId: string | Types.ObjectId,
  data: Partial<IRestaurant>,
  session: ClientSession | null
) => {
  // The cap is re-counted inside the lock so concurrent creates cannot both
  // observe `limit - 1` (M-16).
  const restaurantCount = await Restaurant.countDocuments({}).session(session);
  assertWithinDemoLimit(
    restaurantCount,
    DEMO_LIMITS.restaurants,
    restaurantLimitMessage()
  );

  const restaurant = new Restaurant({ ...data, ownerId });
  await restaurant.save({ session });
  return restaurant;
};

/**
 * Create a new restaurant for an owner.
 */
export const createRestaurant = async (ownerId: string, data: Partial<IRestaurant>) => {
  // Check if owner already has a restaurant
  const existingRestaurant = await Restaurant.findOne({ ownerId }).lean();
  if (existingRestaurant) {
    throw new AppError('Owner already has a restaurant', 400);
  }

  // Ensure user is actually a restaurantOwner
  const user = await User.findById(ownerId).lean();
  if (!user || user.role !== 'restaurantOwner') {
    throw new AppError('Only restaurant owners can create restaurants', 403);
  }

  return withDemoCapLock('restaurants', async (session) => {
    const restaurant = await insertRestaurantWithinCap(ownerId, data, session);
    return restaurant.toObject();
  });
};

/**
 * Fetch the restaurant of the logged-in owner.
 */
export const getRestaurantByOwnerId = async (ownerId: string) => {
  const restaurant = await Restaurant.findOne({ ownerId }).lean();
  if (!restaurant) throw new AppError('Restaurant not found', 404);
  return restaurant;
};

/**
 * Update a restaurant by ID.
 */
export const updateRestaurant = async (id: string, updates: Partial<IRestaurant>) => {
  const restaurant = await Restaurant.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true }).lean();
  if (!restaurant) throw new AppError('Restaurant not found', 404);
  return restaurant;
};

/**
 * Update the restaurant of the logged-in owner.
 */
export const updateRestaurantByOwnerId = async (ownerId: string, updates: Partial<IRestaurant>) => {
  const restaurant = await Restaurant.findOneAndUpdate({ ownerId }, updates, { returnDocument: 'after', runValidators: true }).lean();
  if (!restaurant) throw new AppError('Restaurant not found', 404);
  return restaurant;
};

/**
 * Soft delete a restaurant by ID.
 */
export const deleteRestaurant = async (id: string) => {
  const restaurant = await Restaurant.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' }).lean();
  if (!restaurant) throw new AppError('Restaurant not found', 404);
  return { message: 'Restaurant deactivated successfully' };
};

// ─── Order Service Methods for Restaurant Owner ───────────────

const OWNER_LIVE_ORDER_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'out_for_delivery',
] as const;

const OWNER_HISTORY_ORDER_STATUSES = ['delivered', 'rejected', 'cancelled'] as const;

export interface OwnerOrderQuery {
  page?: number;
  limit?: number;
  group?: 'all' | 'live' | 'history';
  status?: string;
  search?: string;
}

/**
 * Fetch a page of paid orders for a specific restaurant, newest first.
 * Unpaid orders (`created`) are excluded because they are not actionable.
 *
 * `group` scopes the live board and the history table to their own statuses so
 * neither downloads the whole order history, and `search` matches a full order
 * id or the customer's name/email. The `_id` tiebreaker makes pagination stable
 * when two orders share a timestamp.
 */
export const getRestaurantOrders = async (
  restaurantId: string,
  query: OwnerOrderQuery = {}
) => {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;

  const filter: Record<string, unknown> = {
    restaurantId,
    status: { $ne: 'created' },
  };

  if (query.status) {
    filter.status = query.status;
  } else if (query.group === 'live') {
    filter.status = { $in: OWNER_LIVE_ORDER_STATUSES };
  } else if (query.group === 'history') {
    filter.status = { $in: OWNER_HISTORY_ORDER_STATUSES };
  }

  if (query.search) {
    if (/^[0-9a-fA-F]{24}$/.test(query.search)) {
      filter._id = query.search;
    } else {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      const customers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      })
        .select('_id')
        .lean();

      filter.userId = { $in: customers.map((customer) => customer._id) };
    }
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return { orders, ...paginationMeta(total, page, limit) };
};

/**
 * Accept an order. Only orders awaiting acceptance can be accepted.
 */
export const acceptOrder = async (orderId: string, restaurantId: string) => {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, restaurantId, status: 'placed' },
    { status: 'accepted' },
    { returnDocument: 'after' }
  )
    .populate('userId', 'name email phone')
    .lean();
  if (!order) throw new AppError('Order not found or cannot be accepted', 404);

  await notifyOrderEvent(order.userId, order, 'accepted');
  return order;
};

/**
 * Reject an order, persisting the owner-provided reason and optional note.
 */
export const rejectOrder = async (
  orderId: string,
  restaurantId: string,
  reason: string,
  note?: string
) => {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, restaurantId, status: 'placed' },
    { status: 'rejected', rejectionReason: reason, rejectionNote: note },
    { returnDocument: 'after', runValidators: true }
  )
    .populate('userId', 'name email phone')
    .lean();
  if (!order) throw new AppError('Order not found or cannot be rejected', 404);

  await notifyOrderEvent(order.userId, order, 'rejected');
  return order;
};

/**
 * Allowed forward transitions for owner-driven status updates.
 */
const ORDER_STATUS_TRANSITIONS: Partial<Record<IOrder['status'], IOrder['status']>> = {
  accepted: 'preparing',
  preparing: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

/**
 * Move an order through the fulfilment lifecycle.
 * Accept/reject are handled by dedicated services.
 *
 * The transition is a single compare-and-set update filtered on the expected
 * current status, so two concurrent requests cannot both advance the order or
 * emit duplicate notifications. A loser re-reads the committed status and
 * receives `409`.
 */
export const updateOrderStatus = async (orderId: string, restaurantId: string, status: IOrder['status']) => {
  const expectedStatus = (Object.keys(ORDER_STATUS_TRANSITIONS) as IOrder['status'][]).find(
    (current) => ORDER_STATUS_TRANSITIONS[current] === status
  );

  if (!expectedStatus) {
    throw new AppError(`Orders cannot be moved to '${status}'`, 400);
  }

  const order = await Order.findOneAndUpdate(
    { _id: orderId, restaurantId, status: expectedStatus },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true }
  )
    .populate('userId', 'name email phone')
    .lean();

  if (!order) {
    const current = await Order.findOne({ _id: orderId, restaurantId })
      .select('status')
      .lean();

    if (!current) {
      throw new AppError('Order not found', 404);
    }

    throw new AppError(
      `Cannot move order from '${current.status}' to '${status}'`,
      409
    );
  }

  const notificationEvents = {
    preparing: 'preparing',
    out_for_delivery: 'out_for_delivery',
    delivered: 'delivered',
  } as const;

  const event = notificationEvents[status as keyof typeof notificationEvents];
  if (event) {
    await notifyOrderEvent(order.userId, order, event);
  }

  return order;
};

// ─── Customer Service Methods ─────────────────────────────────

export type PublicRestaurantSort = 'rating' | 'name' | 'delivery_time' | 'newest';

export interface DiscoverRestaurantFilters {
  pincode?: string;
  search?: string;
  cuisine?: string;
  minRating?: number;
  maxDeliveryFee?: number;
  maxDeliveryTime?: number;
  sort?: PublicRestaurantSort;
  page?: number;
  limit?: number;
}

const PUBLIC_RESTAURANT_SORT: Record<PublicRestaurantSort, Record<string, 1 | -1>> = {
  rating: { rating: -1 },
  name: { name: 1 },
  delivery_time: { estimatedDeliveryTime: 1 },
  newest: { createdAt: -1 },
};

/**
 * Normalise catalog fields for documents that predate them, so filtering and
 * sorting behave consistently with the model defaults.
 */
const NORMALIZE_RESTAURANT_STAGE = {
  $addFields: {
    cuisines: { $ifNull: ['$cuisines', []] },
    imageUrl: { $ifNull: ['$imageUrl', null] },
    deliveryFee: { $ifNull: ['$deliveryFee', DEFAULT_DELIVERY_FEE] },
    estimatedDeliveryTime: {
      $ifNull: ['$estimatedDeliveryTime', DEFAULT_DELIVERY_TIME],
    },
    rating: { $ifNull: ['$rating', 0] },
  },
};

/**
 * Public restaurant discovery with server-side filtering, sorting and
 * pagination. Cuisine facets are scoped to the active non-cuisine filters and
 * capped, so the facet payload stays bounded and never collapses to the
 * currently selected cuisine (which would break multi-select).
 */
export const getDiscoverRestaurants = async (
  filters: DiscoverRestaurantFilters = {}
) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 12;
  const sort = filters.sort ?? 'newest';

  // Facets describe what else is available under the current filters, so they
  // honour every filter except the cuisine selection itself. Excluding cuisine
  // keeps multi-select usable: choosing Pizza must not hide Burgers.
  const facetConditions: Record<string, unknown>[] = [];

  if (filters.pincode) {
    facetConditions.push({ pincode: filters.pincode });
  }

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    facetConditions.push({
      $or: [{ name: regex }, { city: regex }, { cuisines: regex }],
    });
  }

  if (typeof filters.minRating === 'number') {
    facetConditions.push({ rating: { $gte: filters.minRating } });
  }

  if (typeof filters.maxDeliveryFee === 'number') {
    facetConditions.push({ deliveryFee: { $lte: filters.maxDeliveryFee } });
  }

  if (typeof filters.maxDeliveryTime === 'number') {
    facetConditions.push({
      estimatedDeliveryTime: { $lte: filters.maxDeliveryTime },
    });
  }

  const conditions = [...facetConditions];

  if (filters.cuisine) {
    const cuisines = filters.cuisine
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    if (cuisines.length > 0) {
      conditions.push({
        cuisines: {
          $in: cuisines.map((value) => new RegExp(`^${escapeRegex(value)}$`, 'i')),
        },
      });
    }
  }

  const toMatch = (entries: Record<string, unknown>[]) =>
    entries.length === 0
      ? {}
      : entries.length === 1
        ? entries[0]
        : { $and: entries };

  const filterMatch = toMatch(conditions);
  const facetMatch = toMatch(facetConditions);

  const sortOption: Record<string, 1 | -1> = { ...PUBLIC_RESTAURANT_SORT[sort], _id: 1 };

  const [result] = await Restaurant.aggregate([
    NORMALIZE_RESTAURANT_STAGE,
    { $match: { isApproved: true, isActive: true } },
    {
      $facet: {
        data: [
          { $match: filterMatch },
          { $sort: sortOption },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $project: { ownerId: 0 } },
        ],
        total: [{ $match: filterMatch }, { $count: 'count' }],
        cuisines: [
          { $match: facetMatch },
          { $unwind: '$cuisines' },
          {
            $project: {
              cuisineName: {
                $trim: { input: { $ifNull: ['$cuisines', ''] } },
              },
            },
          },
          { $match: { cuisineName: { $nin: ['', null] } } },
          {
            $group: {
              _id: { $toLower: '$cuisineName' },
              name: { $first: '$cuisineName' },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1, name: 1 } },
          { $limit: CUISINE_FACET_LIMIT },
          { $sort: { name: 1 } },
        ],
      },
    },
  ]);

  const total = result?.total?.[0]?.count ?? 0;

  return {
    restaurants: (result?.data ?? []).map(toPublicRestaurant),
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    facets: {
      cuisines: (result?.cuisines ?? []).map((entry: { name: string }) => entry.name),
    },
  };
};

/**
 * Fetch a single publicly visible restaurant. Unapproved or inactive
 * restaurants are indistinguishable from missing ones.
 */
export const getPublicRestaurantById = async (id: string) => {
  const restaurant = await Restaurant.findOne({
    _id: id,
    isApproved: true,
    isActive: true,
  })
    .select(PUBLIC_RESTAURANT_FIELDS)
    .lean();

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }

  return toPublicRestaurant(restaurant);
};

/**
 * Escape the user query and search publicly visible restaurants and menu
 * items. Both result sets are hard-capped, so a broad query cannot return the
 * whole catalog, and menu items from non-public restaurants are never returned.
 *
 * Menu items match the query independently of the restaurant filters: searching
 * "pizza" returns pizza items from every public restaurant, not only from
 * restaurants whose own name/city/cuisine matched. The owning restaurant is
 * joined with `$lookup` and must be approved and active.
 */
export const searchRestaurantsAndItems = async (q: string) => {
  const regex = new RegExp(escapeRegex(q), 'i');

  const [restaurantResult] = await Restaurant.aggregate([
    {
      $match: {
        isApproved: true,
        isActive: true,
        $or: [{ name: regex }, { city: regex }, { cuisines: regex }],
      },
    },
    {
      $facet: {
        data: [
          { $sort: { rating: -1, _id: 1 } },
          { $limit: SEARCH_RESTAURANT_LIMIT },
          { $project: PUBLIC_RESTAURANT_PROJECTION },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const [menuItemResult] = await MenuItem.aggregate([
    {
      $match: {
        isAvailable: true,
        isDeleted: { $ne: true },
        $or: [{ name: regex }, { description: regex }],
      },
    },
    {
      $lookup: {
        from: Restaurant.collection.name,
        localField: 'restaurantId',
        foreignField: '_id',
        as: 'restaurant',
      },
    },
    { $unwind: '$restaurant' },
    {
      $match: {
        'restaurant.isApproved': true,
        'restaurant.isActive': true,
      },
    },
    {
      $facet: {
        data: [
          { $sort: { name: 1, _id: 1 } },
          { $limit: SEARCH_MENU_ITEM_LIMIT },
          {
            $project: {
              restaurantId: 1,
              name: 1,
              description: 1,
              price: 1,
              image: 1,
              category: 1,
              isVeg: 1,
              tags: 1,
              restaurantName: '$restaurant.name',
              restaurantImageUrl: '$restaurant.imageUrl',
            },
          },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const restaurants = (restaurantResult?.data ?? []).map(toPublicRestaurant);
  const totalRestaurants = restaurantResult?.total?.[0]?.count ?? 0;

  const menuItems = (menuItemResult?.data ?? []).map((item: any) =>
    toPublicMenuItem(item, {
      restaurantName: item.restaurantName,
      restaurantImageUrl: item.restaurantImageUrl ?? null,
    })
  );
  const totalMenuItems = menuItemResult?.total?.[0]?.count ?? 0;

  return {
    restaurants,
    menuItems,
    totalRestaurants,
    totalMenuItems,
    limits: {
      restaurants: SEARCH_RESTAURANT_LIMIT,
      menuItems: SEARCH_MENU_ITEM_LIMIT,
    },
    hasMore: {
      restaurants: totalRestaurants > restaurants.length,
      menuItems: totalMenuItems > menuItems.length,
    },
  };
};

/**
 * Fetch earnings summary for a specific restaurant.
 * Earnings use the food subtotal for delivered orders, never the gross total
 * that includes platform tax and delivery fees. Legacy orders without a
 * subtotal fall back to their stored total.
 */
export const getEarningsSummary = async (restaurantId: string) => {
  const deliveredOrders = await Order.find({
    restaurantId,
    status: 'delivered',
  }).lean();

  const totalEarnings = roundCurrency(
    deliveredOrders.reduce(
      (sum, order) => sum + (order.subtotal ?? order.totalAmount),
      0
    )
  );

  return {
    restaurantId,
    totalEarnings,
    orderCount: deliveredOrders.length,
  };
};

