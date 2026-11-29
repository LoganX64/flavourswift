import { MenuItem, IMenuItem } from '../models/MenuItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { deleteImage } from '../utils/cloudinary.js';
import { withDemoCapLock } from '../utils/demo-cap-lock.js';
import { escapeRegex, roundCurrency, toPublicMenuItem } from '../utils/catalog.js';
import {
  DEMO_LIMITS,
  assertWithinDemoLimit,
  menuItemLimitMessage,
} from '../utils/demo-limits.js';

export const createMenuItem = async (
  ownerId: string,
  data: Partial<IMenuItem>
) => {
  // Find the restaurant belonging to the user creating the menu item
  const restaurant = await Restaurant.findOne({ ownerId }).lean();
  if (!restaurant) {
    throw new AppError('Restaurant not found or unauthorized', 403);
  }

  return withDemoCapLock(`menu-items:${restaurant._id}`, async (session) => {
    // Re-count inside the lock so concurrent creates cannot both pass (M-16).
    const itemCount = await MenuItem.countDocuments({
      restaurantId: restaurant._id,
      isDeleted: { $ne: true },
    }).session(session);
    assertWithinDemoLimit(
      itemCount,
      DEMO_LIMITS.menuItemsPerRestaurant,
      menuItemLimitMessage()
    );

    const menuItem = new MenuItem({
      ...data,
      restaurantId: restaurant._id,
    });
    await menuItem.save({ session });
    return menuItem.toObject();
  });
};

export const getAllMenuItems = async (restaurantId?: string) => {
  const query = restaurantId
    ? { restaurantId, isAvailable: true, isDeleted: { $ne: true } }
    : { isAvailable: true, isDeleted: { $ne: true } };
  return MenuItem.find(query).lean();
};

// ─── Public Catalog ───────────────────────────────────────────

export type PublicMenuSort = 'price_asc' | 'price_desc' | 'name' | 'newest';

export interface PublicMenuFilters {
  search?: string;
  category?: string;
  restaurantId?: string;
  isVeg?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: PublicMenuSort;
  page?: number;
  limit?: number;
}

const PUBLIC_MENU_SORT: Record<PublicMenuSort, Record<string, 1 | -1>> = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
  newest: { createdAt: -1 },
};

/**
 * Normalise menu fields for documents created before these fields existed so
 * filtering and facets behave like the model defaults.
 */
const NORMALIZE_MENU_STAGE = {
  $addFields: {
    description: { $ifNull: ['$description', ''] },
    isVeg: { $ifNull: ['$isVeg', false] },
    tags: { $ifNull: ['$tags', []] },
  },
};

/**
 * Join the owning restaurant and keep only publicly visible ones. The
 * projection intentionally exposes just the name and cover image.
 */
const PUBLIC_RESTAURANT_LOOKUP_STAGES: any[] = [
  {
    $lookup: {
      from: Restaurant.collection.name,
      let: { restaurantId: '$restaurantId' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$_id', '$$restaurantId'] },
            isApproved: true,
            isActive: true,
          },
        },
        {
          $project: {
            _id: 0,
            name: 1,
            imageUrl: { $ifNull: ['$imageUrl', null] },
          },
        },
      ],
      as: 'restaurant',
    },
  },
  { $unwind: '$restaurant' },
];

/**
 * Global menu catalog with server-side filtering, sorting, pagination and
 * facets. Only available, non-deleted items from approved/active restaurants
 * are included.
 */
export const getPublicMenuCatalog = async (filters: PublicMenuFilters = {}) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 12;
  const sort = filters.sort ?? 'newest';

  const conditions: Record<string, unknown>[] = [];

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search), 'i');
    conditions.push({ $or: [{ name: regex }, { description: regex }] });
  }

  if (filters.category) {
    conditions.push({
      category: new RegExp(`^${escapeRegex(filters.category)}$`, 'i'),
    });
  }

  if (filters.restaurantId) {
    conditions.push({ restaurantId: filters.restaurantId });
  }

  if (typeof filters.isVeg === 'boolean') {
    conditions.push({ isVeg: filters.isVeg });
  }

  if (typeof filters.minPrice === 'number' || typeof filters.maxPrice === 'number') {
    const price: Record<string, number> = {};
    if (typeof filters.minPrice === 'number') price.$gte = filters.minPrice;
    if (typeof filters.maxPrice === 'number') price.$lte = filters.maxPrice;
    conditions.push({ price });
  }

  const filterMatch =
    conditions.length === 0
      ? {}
      : conditions.length === 1
        ? conditions[0]
        : { $and: conditions };

  const sortOption: Record<string, 1 | -1> = { ...PUBLIC_MENU_SORT[sort], _id: 1 };

  const [result] = await MenuItem.aggregate([
    { $match: { isAvailable: true, isDeleted: { $ne: true } } },
    NORMALIZE_MENU_STAGE,
    ...PUBLIC_RESTAURANT_LOOKUP_STAGES,
    {
      $facet: {
        data: [
          { $match: filterMatch },
          { $sort: sortOption },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 1,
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
        total: [{ $match: filterMatch }, { $count: 'count' }],
        categories: [
          { $match: { category: { $nin: ['', null] } } },
          {
            $group: {
              _id: { $toLower: '$category' },
              name: { $first: '$category' },
            },
          },
          { $sort: { name: 1 } },
        ],
        priceRange: [
          {
            $group: {
              _id: null,
              min: { $min: '$price' },
              max: { $max: '$price' },
            },
          },
        ],
      },
    },
  ]);

  const total = result?.total?.[0]?.count ?? 0;
  const priceRange = result?.priceRange?.[0];

  return {
    items: (result?.data ?? []).map((item: any) =>
      toPublicMenuItem(item, {
        restaurantName: item.restaurantName,
        restaurantImageUrl: item.restaurantImageUrl,
      })
    ),
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    facets: {
      categories: (result?.categories ?? []).map((entry: { name: string }) => entry.name),
      priceRange: {
        min: typeof priceRange?.min === 'number' ? roundCurrency(priceRange.min) : 0,
        max: typeof priceRange?.max === 'number' ? roundCurrency(priceRange.max) : 0,
      },
    },
  };
};

/**
 * Public menu for a single restaurant. The restaurant must be approved and
 * active; unapproved/inactive restaurants are indistinguishable from missing
 * ones. Returns only available, non-deleted items.
 */
export const getPublicRestaurantMenu = async (restaurantId: string, category?: string) => {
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

  const query: Record<string, unknown> = {
    restaurantId: restaurant._id,
    isAvailable: true,
    isDeleted: { $ne: true },
  };

  if (category) {
    query.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }

  const items = await MenuItem.find(query)
    .sort({ category: 1, name: 1 })
    .lean();

  return items.map((item) => toPublicMenuItem(item, { includeAvailability: true }));
};

/**
 * Fetch every menu item for the owner's restaurant, including sold-out items.
 * Deleted items stay hidden.
 */
export const getMyMenuItems = async (ownerId: string) => {
  const restaurant = await Restaurant.findOne({ ownerId }).lean();
  if (!restaurant) {
    throw new AppError('Restaurant not found or unauthorized', 403);
  }

  return MenuItem.find({ restaurantId: restaurant._id, isDeleted: { $ne: true } })
    .sort({ category: 1, name: 1 })
    .lean();
};

/**
 * Public menu item by id. Only available, non-deleted items from approved and
 * active restaurants are visible; anything else is reported as missing so the
 * existence of a non-public item is not leaked.
 */
export const getMenuItemById = async (id: string) => {
  const menuItem = await MenuItem.findOne({
    _id: id,
    isAvailable: true,
    isDeleted: { $ne: true },
  }).lean();

  if (!menuItem) {
    throw new AppError('Menu item not found', 404);
  }

  const restaurant = await Restaurant.findOne({
    _id: menuItem.restaurantId,
    isApproved: true,
    isActive: true,
  })
    .select('name imageUrl')
    .lean();

  if (!restaurant) {
    throw new AppError('Menu item not found', 404);
  }

  return toPublicMenuItem(menuItem, {
    restaurantName: restaurant.name,
    restaurantImageUrl: restaurant.imageUrl ?? null,
  });
};

export const updateMenuItem = async (
  ownerId: string,
  id: string,
  updates: Partial<IMenuItem>
) => {
  const menuItem = await MenuItem.findById(id);
  if (!menuItem) {
    throw new AppError('Menu item not found', 404);
  }

  // Ensure authorization
  const restaurant = await Restaurant.findOne({ _id: menuItem.restaurantId, ownerId }).lean();
  if (!restaurant) {
    throw new AppError('Unauthorized', 403);
  }

  // A new URL replaces the current image. The helper only acts on Cloudinary
  // URLs, so external (e.g. Pexels) images are safe no-ops.
  const previousImage = menuItem.image;
  const replacesImage =
    typeof updates.image === 'string' &&
    updates.image.length > 0 &&
    updates.image !== previousImage;

  // Persist the new state first. Deleting the old asset is irreversible, so it
  // must only happen after the database write has committed; a failed write
  // leaves the existing image intact.
  const updatedMenuItem = await MenuItem.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();

  if (!updatedMenuItem) {
    throw new AppError('Menu item not found', 404);
  }

  if (replacesImage && previousImage) {
    await deleteImage(previousImage);
  }

  return updatedMenuItem;
};

export const deleteMenuItem = async (ownerId: string, id: string) => {
  const menuItem = await MenuItem.findById(id);
  if (!menuItem) {
    throw new AppError('Menu item not found', 404);
  }

  const restaurant = await Restaurant.findOne({ _id: menuItem.restaurantId, ownerId }).lean();
  if (!restaurant) {
    throw new AppError('Unauthorized', 403);
  }

  const previousImage = menuItem.image;

  // Soft delete first so a failed write can never leave an active item pointing
  // at a deleted asset. Asset cleanup runs only after the commit.
  const deletedMenuItem = await MenuItem.findByIdAndUpdate(
    id,
    { isDeleted: true, isAvailable: false, image: null },
    { returnDocument: 'after' }
  ).lean();

  if (!deletedMenuItem) {
    throw new AppError('Menu item not found', 404);
  }

  if (previousImage) {
    await deleteImage(previousImage);
  }

  return { message: 'Menu item deleted successfully' };
};
