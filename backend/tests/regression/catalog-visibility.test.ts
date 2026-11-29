import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';
import {
  createTestCategory,
  createTestMenuItem,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

const ip = '198.51.100.30';

/**
 * H-2 / M-1 — a menu item or category belonging to an unapproved or inactive
 * restaurant must be indistinguishable from a missing one on the public API.
 */
describe('public catalog visibility', () => {
  let publicRestaurantId: string;
  let publicItemId: string;
  let unapprovedRestaurantId: string;
  let unapprovedItemId: string;
  let inactiveRestaurantId: string;
  let inactiveItemId: string;

  beforeEach(async () => {
    const [publicOwner, unapprovedOwner, inactiveOwner] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser({ role: 'restaurantOwner' }),
    ]);

    const publicRestaurant = await createTestRestaurant(publicOwner._id, {
      name: 'Public Kitchen',
      isApproved: true,
      isActive: true,
    });
    const unapprovedRestaurant = await createTestRestaurant(unapprovedOwner._id, {
      name: 'Unapproved Kitchen',
      isApproved: false,
      isActive: true,
    });
    const inactiveRestaurant = await createTestRestaurant(inactiveOwner._id, {
      name: 'Inactive Kitchen',
      isApproved: true,
      isActive: false,
    });

    publicRestaurantId = String(publicRestaurant._id);
    unapprovedRestaurantId = String(unapprovedRestaurant._id);
    inactiveRestaurantId = String(inactiveRestaurant._id);

    const [publicItem, unapprovedItem, inactiveItem] = await Promise.all([
      createTestMenuItem(publicRestaurant._id, { name: 'Public Dish' }),
      createTestMenuItem(unapprovedRestaurant._id, { name: 'Unapproved Dish' }),
      createTestMenuItem(inactiveRestaurant._id, { name: 'Inactive Dish' }),
    ]);

    publicItemId = String(publicItem._id);
    unapprovedItemId = String(unapprovedItem._id);
    inactiveItemId = String(inactiveItem._id);

    await Promise.all([
      createTestCategory(publicRestaurant._id, 'Public Category'),
      createTestCategory(unapprovedRestaurant._id, 'Unapproved Category'),
      createTestCategory(inactiveRestaurant._id, 'Inactive Category'),
    ]);
  });

  it('returns a public menu item with only public fields', async () => {
    const response = await request(app)
      .get(`/api/menus/${publicItemId}`)
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      name: 'Public Dish',
      restaurantName: 'Public Kitchen',
    });
    expect(response.body.data).not.toHaveProperty('isDeleted');
    expect(response.body.data).not.toHaveProperty('isAvailable');
  });

  it('hides menu items from unapproved and inactive restaurants', async () => {
    for (const itemId of [unapprovedItemId, inactiveItemId]) {
      const response = await request(app)
        .get(`/api/menus/${itemId}`)
        .set('X-Forwarded-For', ip);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        message: 'Menu item not found',
      });
    }
  });

  it('returns categories only for public restaurants', async () => {
    const publicResponse = await request(app)
      .get(`/api/categories/restaurant/${publicRestaurantId}`)
      .set('X-Forwarded-For', ip);

    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data).toHaveLength(1);
    expect(publicResponse.body.data[0].name).toBe('Public Category');

    for (const restaurantId of [unapprovedRestaurantId, inactiveRestaurantId]) {
      const response = await request(app)
        .get(`/api/categories/restaurant/${restaurantId}`)
        .set('X-Forwarded-For', ip);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        message: 'Restaurant not found',
      });
    }
  });

  it('hides unapproved restaurants from the public detail route', async () => {
    const response = await request(app)
      .get(`/api/restaurants/${unapprovedRestaurantId}`)
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
