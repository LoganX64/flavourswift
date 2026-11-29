import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';
import {
  createTestMenuItem,
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

const ip = '198.51.100.40';

const RESTAURANT_COUNT = 12;
const MENU_ITEM_COUNT = 25;

/**
 * M-12 — public search is hard-capped and never leaks items from non-public
 * restaurants.
 */
describe('M-12 bounded public search', () => {
  beforeEach(async () => {
    for (let index = 0; index < RESTAURANT_COUNT; index += 1) {
      const owner = await createTestUser({ role: 'restaurantOwner' });
      const restaurant = await createTestRestaurant(owner._id, {
        name: `Search Kitchen ${index}`,
        isApproved: true,
        isActive: true,
      });

      await createTestMenuItem(restaurant._id, {
        name: `Search Dish ${index * 3}`,
      });
      await createTestMenuItem(restaurant._id, {
        name: `Search Dish ${index * 3 + 1}`,
      });
      if (index < MENU_ITEM_COUNT - RESTAURANT_COUNT * 2) {
        await createTestMenuItem(restaurant._id, {
          name: `Search Dish ${index * 3 + 2}`,
        });
      }
    }

    const hiddenOwner = await createTestUser({ role: 'restaurantOwner' });
    const hiddenRestaurant = await createTestRestaurant(hiddenOwner._id, {
      name: 'Search Secret Kitchen',
      isApproved: false,
      isActive: true,
    });
    await createTestMenuItem(hiddenRestaurant._id, { name: 'Search Secret Dish' });
  });

  it('caps restaurants and menu items while reporting the real totals', async () => {
    const response = await request(app)
      .get('/api/restaurants/search')
      .query({ q: 'search' })
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(200);

    const { data } = response.body;
    expect(data.restaurants).toHaveLength(10);
    expect(data.menuItems).toHaveLength(20);
    expect(data.totalRestaurants).toBe(RESTAURANT_COUNT);
    expect(data.totalMenuItems).toBe(MENU_ITEM_COUNT);
    expect(data.limits).toEqual({ restaurants: 10, menuItems: 20 });
    expect(data.hasMore).toEqual({ restaurants: true, menuItems: true });

    for (const item of data.menuItems) {
      expect(item.restaurantName).toBeTruthy();
      expect(item.name).not.toBe('Search Secret Dish');
    }
  });

  it('returns empty arrays for a query with no matches', async () => {
    const response = await request(app)
      .get('/api/restaurants/search')
      .query({ q: 'zzzz-no-such-dish-zzzz' })
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(200);
    expect(response.body.data.restaurants).toEqual([]);
    expect(response.body.data.menuItems).toEqual([]);
    expect(response.body.data.totalRestaurants).toBe(0);
    expect(response.body.data.totalMenuItems).toBe(0);
    expect(response.body.data.hasMore).toEqual({
      restaurants: false,
      menuItems: false,
    });
  });
});
