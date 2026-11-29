import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';
import { createTestRestaurant, createTestUser } from '../helpers/factories.js';

const getRestaurants = (
  query: Record<string, string | number> = {},
  ip = '198.51.100.140'
) =>
  request(app)
    .get('/api/restaurants')
    .query(query)
    .set('X-Forwarded-For', ip);

let ids: {
  alpha: string;
  beta: string;
  gamma: string;
  delta: string;
  unapproved: string;
  inactive: string;
};

/**
 * Build a small, deterministic catalog. Restaurants are created sequentially
 * so the `newest` sort (and its ObjectId tie-breaker) is predictable.
 */
const seedCatalog = async () => {
  const owners = await Promise.all(
    Array.from({ length: 6 }, () =>
      createTestUser({ role: 'restaurantOwner' })
    )
  );

  const base = Date.UTC(2026, 0, 1, 0, 0, 0);
  const created = (minutes: number) => new Date(base + minutes * 60_000);

  const alpha = await createTestRestaurant(owners[0]._id, {
    name: 'Alpha Pizza',
    cuisines: ['Pizza', 'Italian'],
    rating: 4.8,
    deliveryFee: 1.99,
    estimatedDeliveryTime: 20,
    pincode: '111111',
    createdAt: created(0),
  });
  const beta = await createTestRestaurant(owners[1]._id, {
    name: 'Beta Burger',
    cuisines: ['Burgers'],
    rating: 4.2,
    deliveryFee: 3.99,
    estimatedDeliveryTime: 40,
    pincode: '222222',
    createdAt: created(1),
  });
  const gamma = await createTestRestaurant(owners[2]._id, {
    name: 'Gamma Sushi',
    cuisines: ['Sushi', 'Japanese'],
    rating: 3.9,
    deliveryFee: 2.5,
    estimatedDeliveryTime: 25,
    pincode: '111111',
    createdAt: created(2),
  });
  const delta = await createTestRestaurant(owners[3]._id, {
    name: 'Delta Dosa',
    cuisines: ['Indian'],
    rating: 4.5,
    deliveryFee: 0.99,
    estimatedDeliveryTime: 15,
    pincode: '333333',
    createdAt: created(3),
  });
  const unapproved = await createTestRestaurant(owners[4]._id, {
    name: 'Unapproved Kitchen',
    cuisines: ['Pizza'],
    rating: 5,
    deliveryFee: 0.5,
    estimatedDeliveryTime: 10,
    pincode: '111111',
    isApproved: false,
    createdAt: created(4),
  });
  const inactive = await createTestRestaurant(owners[5]._id, {
    name: 'Inactive Kitchen',
    cuisines: ['Pizza'],
    rating: 5,
    deliveryFee: 0.5,
    estimatedDeliveryTime: 10,
    pincode: '111111',
    isActive: false,
    createdAt: created(5),
  });

  ids = {
    alpha: String(alpha._id),
    beta: String(beta._id),
    gamma: String(gamma._id),
    delta: String(delta._id),
    unapproved: String(unapproved._id),
    inactive: String(inactive._id),
  };
};

const names = (body: any): string[] =>
  body.data.restaurants.map((restaurant: any) => restaurant.name);

/**
 * Public catalog discovery: server-side pagination, sorting, filters and
 * cuisine facets. Every query goes through `publicRestaurantQuerySchema`, so
 * malformed or unknown parameters must be rejected instead of silently
 * ignored.
 */
describe('catalog pagination and facets', () => {
  beforeEach(async () => {
    await seedCatalog();
  });

  it('returns the first page with defaults and public-only fields', async () => {
    const response = await getRestaurants({}, '198.51.100.141');

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      total: 4,
      page: 1,
      limit: 12,
      totalPages: 1,
    });
    expect(response.body.data.restaurants).toHaveLength(4);

    const [first] = response.body.data.restaurants;
    expect(first).not.toHaveProperty('ownerId');
    expect(first).not.toHaveProperty('__v');
    expect(first).toEqual(
      expect.objectContaining({
        name: expect.any(String),
        cuisines: expect.any(Array),
        deliveryFee: expect.any(Number),
        estimatedDeliveryTime: expect.any(Number),
        isApproved: true,
        isActive: true,
      })
    );
  });

  it('excludes unapproved and inactive restaurants from data and totals', async () => {
    const response = await getRestaurants(
      { limit: 50 },
      '198.51.100.142'
    );

    const returnedIds = response.body.data.restaurants.map(
      (restaurant: any) => restaurant._id
    );

    expect(returnedIds).not.toContain(ids.unapproved);
    expect(returnedIds).not.toContain(ids.inactive);
    expect(response.body.data.total).toBe(4);
  });

  it('paginates without overlapping pages', async () => {
    const [first, second] = await Promise.all([
      getRestaurants({ sort: 'name', limit: 2, page: 1 }, '198.51.100.143'),
      getRestaurants({ sort: 'name', limit: 2, page: 2 }, '198.51.100.144'),
    ]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.data).toMatchObject({ total: 4, page: 1, limit: 2, totalPages: 2 });
    expect(second.body.data).toMatchObject({ total: 4, page: 2, limit: 2, totalPages: 2 });
    expect(names(first.body)).toEqual(['Alpha Pizza', 'Beta Burger']);
    expect(names(second.body)).toEqual(['Delta Dosa', 'Gamma Sushi']);

    const overlap = names(first.body).filter((name) =>
      names(second.body).includes(name)
    );
    expect(overlap).toEqual([]);
  });

  it('sorts by rating descending', async () => {
    const response = await getRestaurants(
      { sort: 'rating' },
      '198.51.100.145'
    );

    expect(names(response.body)).toEqual([
      'Alpha Pizza',
      'Delta Dosa',
      'Beta Burger',
      'Gamma Sushi',
    ]);
  });

  it('sorts by name ascending', async () => {
    const response = await getRestaurants(
      { sort: 'name' },
      '198.51.100.146'
    );

    expect(names(response.body)).toEqual([
      'Alpha Pizza',
      'Beta Burger',
      'Delta Dosa',
      'Gamma Sushi',
    ]);
  });

  it('sorts by estimated delivery time ascending', async () => {
    const response = await getRestaurants(
      { sort: 'delivery_time' },
      '198.51.100.147'
    );

    expect(names(response.body)).toEqual([
      'Delta Dosa',
      'Alpha Pizza',
      'Gamma Sushi',
      'Beta Burger',
    ]);
  });

  it('sorts newest first by default', async () => {
    const response = await getRestaurants(
      { sort: 'newest' },
      '198.51.100.148'
    );

    expect(names(response.body)).toEqual([
      'Delta Dosa',
      'Gamma Sushi',
      'Beta Burger',
      'Alpha Pizza',
    ]);
  });

  it('filters by a single cuisine case-insensitively', async () => {
    const response = await getRestaurants(
      { cuisine: 'pizza' },
      '198.51.100.149'
    );

    expect(names(response.body)).toEqual(['Alpha Pizza']);
    expect(response.body.data.total).toBe(1);
  });

  it('filters by a comma-separated cuisine list', async () => {
    const response = await getRestaurants(
      { cuisine: 'Pizza, Sushi', sort: 'name' },
      '198.51.100.150'
    );

    expect(names(response.body)).toEqual(['Alpha Pizza', 'Gamma Sushi']);
  });

  it('keeps cuisine facets global when only the cuisine filter is applied', async () => {
    const response = await getRestaurants(
      { cuisine: 'Pizza' },
      '198.51.100.151'
    );

    expect(response.body.data.facets.cuisines).toEqual([
      'Burgers',
      'Indian',
      'Italian',
      'Japanese',
      'Pizza',
      'Sushi',
    ]);
  });

  it('scopes cuisine facets to the active non-cuisine filters', async () => {
    const response = await getRestaurants(
      { pincode: '111111' },
      '198.51.100.159'
    );

    // Only Alpha Pizza (Pizza, Italian) and Gamma Sushi (Sushi, Japanese)
    // are in this pincode, so the facet must not list the catalog-wide values.
    expect(response.body.data.facets.cuisines).toEqual([
      'Italian',
      'Japanese',
      'Pizza',
      'Sushi',
    ]);
  });

  it('normalizes cuisine facets by trimming and de-duplicating case', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    await createTestRestaurant(owner._id, {
      name: 'Casing Kitchen',
      cuisines: ['  Pizza  ', 'PIZZA', ' italian '],
    });

    const response = await getRestaurants({}, '198.51.100.160');
    const cuisines: string[] = response.body.data.facets.cuisines;
    const lowercased = cuisines.map((cuisine) => cuisine.toLowerCase());

    expect(lowercased.filter((cuisine) => cuisine === 'pizza')).toHaveLength(1);
    expect(lowercased).toContain('italian');
    expect(cuisines.every((cuisine) => cuisine === cuisine.trim())).toBe(true);
  });

  it('caps cuisine facets at the configured limit', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    await createTestRestaurant(owner._id, {
      name: 'Cuisine Overflow',
      cuisines: Array.from(
        { length: 55 },
        (_, index) => `Cuisine ${String(index + 1).padStart(2, '0')}`
      ),
    });

    const response = await getRestaurants({}, '198.51.100.161');

    expect(response.status).toBe(200);
    expect(response.body.data.facets.cuisines).toHaveLength(50);
  });

  it('filters by pincode', async () => {
    const response = await getRestaurants(
      { pincode: '111111', sort: 'name' },
      '198.51.100.152'
    );

    expect(names(response.body)).toEqual(['Alpha Pizza', 'Gamma Sushi']);
  });

  it('filters by minimum rating', async () => {
    const response = await getRestaurants(
      { minRating: 4.5, sort: 'name' },
      '198.51.100.153'
    );

    expect(names(response.body)).toEqual(['Alpha Pizza', 'Delta Dosa']);
  });

  it('filters by maximum delivery fee', async () => {
    const response = await getRestaurants(
      { maxDeliveryFee: 2, sort: 'name' },
      '198.51.100.154'
    );

    expect(names(response.body)).toEqual(['Alpha Pizza', 'Delta Dosa']);
  });

  it('filters by maximum delivery time', async () => {
    const response = await getRestaurants(
      { maxDeliveryTime: 25, sort: 'name' },
      '198.51.100.155'
    );

    expect(names(response.body)).toEqual([
      'Alpha Pizza',
      'Delta Dosa',
      'Gamma Sushi',
    ]);
  });

  it('matches search text literally and escapes regex metacharacters', async () => {
    const owner = await createTestUser({ role: 'restaurantOwner' });
    await createTestRestaurant(owner._id, {
      name: 'Dot.Cash Diner',
      cuisines: ['Fusion'],
    });

    const literal = await getRestaurants(
      { search: 'Dot.Cash' },
      '198.51.100.156'
    );
    const wildcard = await getRestaurants(
      { search: '.*' },
      '198.51.100.157'
    );

    expect(names(literal.body)).toEqual(['Dot.Cash Diner']);
    // An unescaped `.*` would match every restaurant.
    expect(wildcard.body.data.restaurants).toEqual([]);
    expect(wildcard.body.data.total).toBe(0);
  });

  it('rejects invalid or unknown query parameters with 400', async () => {
    const cases: Array<[Record<string, string | number>, string]> = [
      [{ sort: 'popular' }, 'sort'],
      [{ page: 0 }, 'page'],
      [{ page: 1.5 }, 'page'],
      [{ limit: 51 }, 'limit'],
      [{ minRating: 6 }, 'minRating'],
      [{ maxDeliveryTime: 0 }, 'maxDeliveryTime'],
      [{ unexpected: 'value' }, 'unexpected'],
    ];

    for (const [query] of cases) {
      const response = await getRestaurants(query, '198.51.100.158');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(Array.isArray(response.body.errors)).toBe(true);
    }
  });
});
