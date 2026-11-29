import { Category, ICategory } from '../models/Category.js';
import { Restaurant } from '../models/Restaurant.js';
import type { ClientSession } from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  categoryLimitMessage,
} from '../utils/demo-limits.js';

const assertCategoryCapacity = async (
  restaurantId: string,
  session: ClientSession | null
) => {
  const activeCount = await Category.countDocuments({
    restaurantId,
    isActive: true,
  }).session(session);
  assertWithinDemoLimit(
    activeCount,
    DEMO_LIMITS.categoriesPerRestaurant,
    categoryLimitMessage()
  );
};

/**
 * Create a new category for a restaurant.
 * If a soft-deleted category with the same name exists, reactivate it.
 *
 * The duplicate-name lookup, cap count, and write all run under one lock so
 * concurrent creates cannot both pass the cap (M-16).
 */
export const createCategory = async (restaurantId: string, data: Partial<ICategory>) => {
  return withDemoCapLock(`categories:${restaurantId}`, async (session) => {
    // Check for any existing record (active or soft-deleted) with the same name
    const existing = await Category.findOne({
      restaurantId,
      name: data.name,
    }).session(session);

    if (existing) {
      if (existing.isActive) {
        // Truly a duplicate — reject
        throw new AppError('Category with this name already exists', 400);
      }
      // Reactivating makes the category visible again, so it counts against the cap.
      await assertCategoryCapacity(restaurantId, session);
      existing.isActive = true;
      if (data.description !== undefined) existing.description = data.description;
      await existing.save({ session });
      return existing.toObject();
    }

    await assertCategoryCapacity(restaurantId, session);

    const category = new Category({ ...data, restaurantId });
    await category.save({ session });
    return category.toObject();
  });
};

/**
 * Get all categories for a restaurant.
 */
export const getCategoriesByRestaurantId = async (restaurantId: string) => {
  return Category.find({ restaurantId, isActive: true }).sort({ name: 1 }).lean();
};

/**
 * Public categories for a restaurant. Only approved and active restaurants are
 * visible; anything else is reported as missing so the category taxonomy of a
 * pending, rejected, or deactivated restaurant cannot be enumerated.
 */
export const getPublicCategoriesByRestaurantId = async (restaurantId: string) => {
  const restaurant = await Restaurant.findOne({
    _id: restaurantId,
    isApproved: true,
    isActive: true,
  })
    .select('_id')
    .lean();

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }

  return getCategoriesByRestaurantId(restaurantId);
};

/**
 * Get a single category by ID.
 */
export const getCategoryById = async (categoryId: string) => {
  const category = await Category.findById(categoryId).lean();
  if (!category) throw new AppError('Category not found', 404);
  return category;
};

/**
 * Update a category by ID, scoped to the restaurant.
 */
export const updateCategory = async (restaurantId: string, categoryId: string, updates: Partial<ICategory>) => {
  // If renaming, check uniqueness against active categories only
  if (updates.name) {
    const existing = await Category.findOne({
      restaurantId,
      name: updates.name,
      isActive: true,
      _id: { $ne: categoryId },
    }).lean();
    if (existing) {
      throw new AppError('Category with this name already exists', 400);
    }
  }

  const category = await Category.findOneAndUpdate(
    { _id: categoryId, restaurantId },
    updates,
    { returnDocument: 'after', runValidators: true }
  ).lean();
  if (!category) throw new AppError('Category not found', 404);
  return category;
};

/**
 * Soft delete a category by ID.
 */
export const deleteCategory = async (restaurantId: string, categoryId: string) => {
  const category = await Category.findOneAndUpdate(
    { _id: categoryId, restaurantId, isActive: true },
    { isActive: false },
    { returnDocument: 'after' }
  ).lean();
  if (!category) throw new AppError('Category not found', 404);
  return { message: 'Category deleted successfully' };
};
