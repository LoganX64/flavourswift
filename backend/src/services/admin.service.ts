import { Restaurant } from '../models/Restaurant.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import type { AuditActorContext } from '../utils/audit.js';
import { recordAuditLog } from './audit.service.js';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidObjectId = (value: string) => /^[0-9a-fA-F]{24}$/.test(value);

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

export interface AdminRestaurantFilters {
  isApproved?: boolean;
  isActive?: boolean;
  search?: string;
}

export interface AdminOrderFilters {
  page: number;
  limit: number;
  status?: string;
  restaurantId?: string;
  search?: string;
  from?: Date;
  to?: Date;
}

export type AdminStatsRange = '7d' | '30d' | '90d';

const RANGE_DAYS: Record<AdminStatsRange, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

/**
 * Fetch all restaurants with pagination, approval/active filtering and
 * server-side search by restaurant name or owner name/email.
 */
export const getAdminRestaurants = async (
  page: number,
  limit: number,
  filters: AdminRestaurantFilters = {}
) => {
  const query: any = {};

  if (typeof filters.isApproved !== 'undefined') {
    query.isApproved = filters.isApproved;
  }

  if (typeof filters.isActive !== 'undefined') {
    query.isActive = filters.isActive;
  }

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    const owners = await User.find({
      $or: [{ name: regex }, { email: regex }],
    })
      .select('_id')
      .lean();

    query.$or = [
      { name: regex },
      { ownerId: { $in: owners.map((owner) => owner._id) } },
    ];
  }

  const skip = (page - 1) * limit;

  const [restaurants, total] = await Promise.all([
    Restaurant.find(query)
      .populate('ownerId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Restaurant.countDocuments(query),
  ]);

  return {
    restaurants,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

const restaurantAuditSnapshot = (restaurant: any) => ({
  name: restaurant.name,
  isApproved: Boolean(restaurant.isApproved),
  isActive: Boolean(restaurant.isActive),
});

const applyRestaurantAction = async (
  id: string,
  updates: { isApproved?: boolean; isActive?: boolean },
  action: 'restaurant.approve' | 'restaurant.reject' | 'restaurant.deactivate',
  changedFields: string[],
  context: AuditActorContext
) => {
  const before = await Restaurant.findById(id)
    .select('name isApproved isActive')
    .lean();

  if (!before) {
    await recordAuditLog({
      ...context,
      action,
      targetType: 'restaurant',
      targetId: id,
      outcome: 'failure',
      error: 'Restaurant not found',
    });
    throw new AppError('Restaurant not found', 404);
  }

  const restaurant = await Restaurant.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
  }).lean();

  if (!restaurant) {
    await recordAuditLog({
      ...context,
      action,
      targetType: 'restaurant',
      targetId: id,
      outcome: 'failure',
      before: restaurantAuditSnapshot(before),
      error: 'Restaurant not found',
    });
    throw new AppError('Restaurant not found', 404);
  }

  await recordAuditLog({
    ...context,
    action,
    targetType: 'restaurant',
    targetId: id,
    outcome: 'success',
    before: restaurantAuditSnapshot(before),
    after: restaurantAuditSnapshot(restaurant),
    changedFields,
  });

  return restaurant;
};

/**
 * Approve a restaurant.
 */
export const approveRestaurant = async (
  id: string,
  context: AuditActorContext
) =>
  applyRestaurantAction(
    id,
    { isApproved: true, isActive: true },
    'restaurant.approve',
    ['isApproved', 'isActive'],
    context
  );

/**
 * Reject a restaurant.
 */
export const rejectRestaurant = async (
  id: string,
  context: AuditActorContext
) =>
  applyRestaurantAction(
    id,
    { isApproved: false, isActive: false },
    'restaurant.reject',
    ['isApproved', 'isActive'],
    context
  );

/**
 * Deactivate a restaurant.
 */
export const deactivateRestaurant = async (
  id: string,
  context: AuditActorContext
) =>
  applyRestaurantAction(
    id,
    { isActive: false },
    'restaurant.deactivate',
    ['isActive'],
    context
  );

/**
 * Fetch all paid orders across the platform with pagination and filters.
 * `created` (unpaid) orders are excluded.
 */
export const getAdminOrders = async (filters: AdminOrderFilters) => {
  const { page, limit, status, restaurantId, search, from, to } = filters;
  const query: any = { status: { $ne: 'created' } };

  if (status) {
    query.status = status;
  }

  if (restaurantId) {
    query.restaurantId = restaurantId;
  }

  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = from;
    if (to) query.createdAt.$lte = to;
  }

  if (search) {
    if (isValidObjectId(search)) {
      query._id = search;
    } else {
      const regex = new RegExp(escapeRegex(search), 'i');
      const [customers, restaurants] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }] })
          .select('_id')
          .lean(),
        Restaurant.find({ name: regex }).select('_id').lean(),
      ]);

      query.$or = [
        { userId: { $in: customers.map((customer) => customer._id) } },
        { restaurantId: { $in: restaurants.map((restaurant) => restaurant._id) } },
      ];
    }
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate('userId', 'name email phone')
      .populate('restaurantId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return {
    orders,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Platform metrics and range-scoped analytics.
 * All aggregation happens in MongoDB; only the zero-filled daily series is
 * assembled in memory.
 */
export const getAdminStats = async (range: AdminStatsRange) => {
  const days = RANGE_DAYS[range];
  const rangeStart = new Date();
  rangeStart.setUTCHours(0, 0, 0, 0);
  rangeStart.setUTCDate(rangeStart.getUTCDate() - (days - 1));
  const rangeEnd = new Date();

  const allOrdersMatch = { status: { $ne: 'created' as const } };
  const rangeMatch = {
    ...allOrdersMatch,
    createdAt: { $gte: rangeStart, $lte: rangeEnd },
  };

  const [
    totalOrders,
    totalRevenueResult,
    totalUsers,
    activeRestaurants,
    pendingApprovals,
    rangeOrders,
    rangeRevenueResult,
    seriesResult,
    statusBreakdown,
    topRestaurantsResult,
  ] = await Promise.all([
    Order.countDocuments(allOrdersMatch),
    Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    User.countDocuments(),
    Restaurant.countDocuments({ isApproved: true, isActive: true }),
    Restaurant.countDocuments({ isApproved: false, isActive: true }),
    Order.countDocuments(rangeMatch),
    Order.aggregate([
      { $match: { ...rangeMatch, status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: rangeMatch },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'UTC',
            },
          },
          orders: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'delivered'] }, '$totalAmount', 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, status: 'delivered' } },
      {
        $group: {
          _id: '$restaurantId',
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: '_id',
          as: 'restaurant',
        },
      },
      { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
    ]),
  ]);

  const seriesByDate = new Map<string, { orders: number; revenue: number }>();
  for (const entry of seriesResult) {
    seriesByDate.set(entry._id, {
      orders: entry.orders,
      revenue: roundCurrency(entry.revenue),
    });
  }

  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(rangeStart);
    date.setUTCDate(rangeStart.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    const entry = seriesByDate.get(key);

    return {
      date: key,
      orders: entry?.orders ?? 0,
      revenue: entry?.revenue ?? 0,
    };
  });

  const topRestaurants = topRestaurantsResult.map((entry) => ({
    restaurantId: entry._id.toString(),
    name: entry.restaurant?.name ?? 'Unknown restaurant',
    orders: entry.orders,
    revenue: roundCurrency(entry.revenue),
  }));

  return {
    range,
    totals: {
      orders: totalOrders,
      revenue: roundCurrency(totalRevenueResult[0]?.total ?? 0),
      users: totalUsers,
      activeRestaurants,
      pendingApprovals,
    },
    rangeTotals: {
      orders: rangeOrders,
      revenue: roundCurrency(rangeRevenueResult[0]?.total ?? 0),
    },
    series,
    statusBreakdown,
    topRestaurants,
  };
};
