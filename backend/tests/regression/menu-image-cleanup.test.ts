import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuItem } from '../../src/models/MenuItem.js';
import {
  createTestMenuItem,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

/**
 * Cloudinary is replaced with in-process fakes so the cleanup-order tests never
 * reach the network. The mock is installed before the service module loads.
 */
vi.mock('../../src/utils/cloudinary.js', () => ({
  uploadImage: vi.fn(),
  destroyImage: vi.fn(async () => undefined),
  deleteImage: vi.fn(async () => undefined),
}));

import { deleteImage } from '../../src/utils/cloudinary.js';
import { deleteMenuItem, updateMenuItem } from '../../src/services/menu.service.js';

const mockedDeleteImage = vi.mocked(deleteImage);

const OLD_IMAGE = 'https://res.cloudinary.com/demo/image/upload/v1/menu/old.jpg';
const NEW_IMAGE = 'https://res.cloudinary.com/demo/image/upload/v1/menu/new.jpg';

const setupItem = async () => {
  const owner = await createTestUser({ role: 'restaurantOwner' });
  const restaurant = await createTestRestaurant(owner._id);
  const item = await createTestMenuItem(restaurant._id, { image: OLD_IMAGE });
  return { owner, item };
};

/**
 * M-14: asset deletion is irreversible and must happen only after the database
 * write commits. A failed write must leave both the row and its image intact.
 */
describe('menu image cleanup ordering (M-14)', () => {
  beforeEach(() => {
    mockedDeleteImage.mockClear();
    mockedDeleteImage.mockResolvedValue(undefined);
  });

  it('persists the new image before deleting the old asset', async () => {
    const { owner, item } = await setupItem();

    mockedDeleteImage.mockImplementationOnce(async () => {
      const stored = await MenuItem.findById(item._id).lean();
      expect(stored?.image).toBe(NEW_IMAGE);
    });

    const updated = await updateMenuItem(String(owner._id), String(item._id), {
      image: NEW_IMAGE,
    });

    expect(updated?.image).toBe(NEW_IMAGE);
    expect(mockedDeleteImage).toHaveBeenCalledTimes(1);
    expect(mockedDeleteImage).toHaveBeenCalledWith(OLD_IMAGE);
  });

  it('does not delete the old image when the update fails validation', async () => {
    const { owner, item } = await setupItem();

    await expect(
      updateMenuItem(String(owner._id), String(item._id), {
        image: NEW_IMAGE,
        price: -1,
      })
    ).rejects.toThrow();

    expect(mockedDeleteImage).not.toHaveBeenCalled();
    const stored = await MenuItem.findById(item._id).lean();
    expect(stored?.image).toBe(OLD_IMAGE);
  });

  it('soft-deletes the item before deleting its asset', async () => {
    const { owner, item } = await setupItem();

    mockedDeleteImage.mockImplementationOnce(async () => {
      const stored = await MenuItem.findById(item._id).lean();
      expect(stored?.isDeleted).toBe(true);
      expect(stored?.isAvailable).toBe(false);
      expect(stored?.image).toBeNull();
    });

    await deleteMenuItem(String(owner._id), String(item._id));

    expect(mockedDeleteImage).toHaveBeenCalledTimes(1);
    expect(mockedDeleteImage).toHaveBeenCalledWith(OLD_IMAGE);
  });

  it('does not delete the asset when the soft-delete write fails', async () => {
    const { owner, item } = await setupItem();

    vi.spyOn(MenuItem, 'findByIdAndUpdate').mockImplementationOnce(
      (() => {
        throw new Error('simulated database failure');
      }) as never
    );

    await expect(
      deleteMenuItem(String(owner._id), String(item._id))
    ).rejects.toThrow('simulated database failure');

    expect(mockedDeleteImage).not.toHaveBeenCalled();
    const stored = await MenuItem.findById(item._id).lean();
    expect(stored?.isDeleted).toBe(false);
    expect(stored?.isAvailable).toBe(true);
    expect(stored?.image).toBe(OLD_IMAGE);
  });
});
