import { MenuItem, IMenuItem } from '../models/MenuItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { uploadImage, deleteImage } from '../utils/cloudinary.js';

export const createMenuItem = async (
  ownerId: string,
  data: Partial<IMenuItem>,
  file?: Express.Multer.File
) => {
  // Find the restaurant belonging to the user creating the menu item
  const restaurant = await Restaurant.findOne({ ownerId }).lean();
  if (!restaurant) {
    throw new AppError('Restaurant not found or unauthorized', 403);
  }

  let imageUrl: string | undefined = undefined;
  if (file) {
    imageUrl = await uploadImage(file.buffer, 'menu_items');
  }

  const menuItem = new MenuItem({
    ...data,
    restaurantId: restaurant._id,
    image: imageUrl
  });
  await menuItem.save();
  return menuItem.toObject();
};

export const getAllMenuItems = async (restaurantId?: string) => {
  const query = restaurantId
    ? { restaurantId, isAvailable: true, isDeleted: { $ne: true } }
    : { isAvailable: true, isDeleted: { $ne: true } };
  return MenuItem.find(query).lean();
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

export const getMenuItemById = async (id: string) => {
  const menuItem = await MenuItem.findOne({ _id: id, isAvailable: true, isDeleted: { $ne: true } }).lean();
  if (!menuItem) {
    throw new AppError('Menu item not found', 404);
  }
  return menuItem;
};

export const updateMenuItem = async (
  ownerId: string,
  id: string,
  updates: Partial<IMenuItem>,
  file?: Express.Multer.File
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

  if (file) {
    // Delete old image if it exists
    if (menuItem.image) {
      await deleteImage(menuItem.image);
    }
    const newImageUrl = await uploadImage(file.buffer, 'menu_items');
    updates.image = newImageUrl;
  }

  const updatedMenuItem = await MenuItem.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true }).lean();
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

  // Delete image from Cloudinary
  if (menuItem.image) {
    await deleteImage(menuItem.image);
  }

  // Soft delete: hide from every listing while keeping order history intact.
  await MenuItem.findByIdAndUpdate(id, {
    isDeleted: true,
    isAvailable: false,
    image: null,
  });
  return { message: 'Menu item deleted successfully' };
};
