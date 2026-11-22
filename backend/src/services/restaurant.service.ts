import { Restaurant, IRestaurant } from '../models/Restaurant.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order, IOrder } from '../models/Order.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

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

  const restaurant = new Restaurant({ ...data, ownerId });
  await restaurant.save();
  return restaurant.toObject();
};

/**
 * Fetch all restaurants
 */
export const getAllRestaurants = async () => {
  return Restaurant.find().lean();
};

/**
 * Fetch a single restaurant by ID. Throws 404 if not found.
 */
export const getRestaurantById = async (id: string) => {
  const restaurant = await Restaurant.findById(id).lean();
  if (!restaurant) throw new AppError('Restaurant not found', 404);
  return restaurant;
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

/**
 * Fetch all paid orders for a specific restaurant, newest first.
 * Unpaid orders (`created`) are excluded because they are not actionable.
 */
export const getRestaurantOrders = async (restaurantId: string) => {
  return Order.find({ restaurantId, status: { $ne: 'created' } })
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 })
    .lean();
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
 */
export const updateOrderStatus = async (orderId: string, restaurantId: string, status: IOrder['status']) => {
  const expectedStatus = (Object.keys(ORDER_STATUS_TRANSITIONS) as IOrder['status'][]).find(
    (current) => ORDER_STATUS_TRANSITIONS[current] === status
  );

  if (!expectedStatus) {
    throw new AppError(`Orders cannot be moved to '${status}'`, 400);
  }

  const order = await Order.findOne({ _id: orderId, restaurantId });
  if (!order) throw new AppError('Order not found', 404);

  if (order.status !== expectedStatus) {
    throw new AppError(
      `Cannot move order from '${order.status}' to '${status}'`,
      400
    );
  }

  order.status = status;
  await order.save();
  await order.populate('userId', 'name email phone');
  return order.toObject();
};

// ─── Customer Service Methods ─────────────────────────────────

/**
 * Fetch all restaurants with optional filtering and sorting.
 */
export const getDiscoverRestaurants = async (filters: {
  pincode?: string;
  minRating?: number;
  sort?: string;
}) => {
  const query: any = { isActive: true, isApproved: true };
  
  if (filters.pincode) {
    query.pincode = filters.pincode;
  }
  
  if (filters.minRating) {
    query.rating = { $gte: Number(filters.minRating) };
  }

  let sortOption: any = { createdAt: -1 }; // Default: Newest first
  
  if (filters.sort === 'rating') {
    sortOption = { rating: -1 };
  } else if (filters.sort === 'name') {
    sortOption = { name: 1 };
  }

  return Restaurant.find(query).sort(sortOption).lean();
};

/**
 * Search restaurants and menu items by query string.
 */
export const searchRestaurantsAndItems = async (q: string) => {
  const regex = new RegExp(q, 'i');

  const restaurants = await Restaurant.find({
    isActive: true,
    isApproved: true,
    $or: [{ name: regex }, { description: regex }],
  }).lean();

  const menuItems = await MenuItem.find({
    isAvailable: true,
    $or: [{ name: regex }, { description: regex }],
  }).populate('restaurantId', 'name').lean();

  return { restaurants, menuItems };
};

/**
 * Fetch earnings summary for a specific restaurant.
 * Sum of totalAmount for all 'delivered' orders.
 */
export const getEarningsSummary = async (restaurantId: string) => {
  const deliveredOrders = await Order.find({
    restaurantId,
    status: 'delivered',
  }).lean();

  const totalEarnings = deliveredOrders.reduce((sum, order) => sum + order.totalAmount, 0);

  return {
    restaurantId,
    totalEarnings,
    orderCount: deliveredOrders.length,
  };
};

