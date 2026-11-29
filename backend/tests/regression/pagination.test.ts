import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Notification } from '../../src/models/Notification.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestOrder,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

let ipSequence = 200;
const nextIp = () => `203.0.113.${ipSequence++}`;

const signIn = async (email: string, ip: string) => {
  const response = await login(email, TEST_PASSWORD, ip);
  return cookieHeader(response);
};

const getAs = (
  path: string,
  cookie: string,
  ip: string,
  query?: Record<string, string | number>
) => {
  const req = request(app)
    .get(path)
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip);

  return query ? req.query(query) : req;
};

/**
 * M-11 — unbounded list endpoints. Notifications, the admin user list and the
 * owner order list now paginate server-side with stable `createdAt`/`_id`
 * ordering, bounded page sizes and (for users/orders) server-side filters.
 */
describe('M-11 notification pagination', () => {
  it('returns newest-first pages with stable metadata', async () => {
    const ip = nextIp();
    const user = await createTestUser();
    const cookie = await signIn(user.email, ip);

    const base = Date.UTC(2026, 0, 1, 0, 0, 0);
    for (let index = 0; index < 5; index += 1) {
      await Notification.create({
        userId: user._id,
        title: `Notification ${index}`,
        message: 'message',
        type: 'info',
        createdAt: new Date(base + index * 60_000),
      });
    }

    const first = await getAs('/api/notifications', cookie, ip, {
      page: 1,
      limit: 2,
    });
    const second = await getAs('/api/notifications', cookie, ip, {
      page: 2,
      limit: 2,
    });
    const third = await getAs('/api/notifications', cookie, ip, {
      page: 3,
      limit: 2,
    });

    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({
      total: 5,
      page: 1,
      limit: 2,
      totalPages: 3,
    });
    expect(
      first.body.data.notifications.map((notification: any) => notification.title)
    ).toEqual(['Notification 4', 'Notification 3']);

    expect(
      second.body.data.notifications.map((notification: any) => notification.title)
    ).toEqual(['Notification 2', 'Notification 1']);

    expect(
      third.body.data.notifications.map((notification: any) => notification.title)
    ).toEqual(['Notification 0']);
    expect(third.body.data.totalPages).toBe(3);
  });

  it('rejects an oversized or unknown query with 400', async () => {
    const ip = nextIp();
    const user = await createTestUser();
    const cookie = await signIn(user.email, ip);

    const cases: Array<Record<string, string | number>> = [
      { limit: 51 },
      { unexpected: 'value' },
    ];

    for (const query of cases) {
      const response = await getAs('/api/notifications', cookie, ip, query);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  });
});

describe('M-11 admin user search and pagination', () => {
  let ip: string;
  let cookie: string;
  let aliceId: string;
  let bobId: string;
  let carolId: string;
  let dotId: string;

  beforeEach(async () => {
    ip = nextIp();
    const admin = await createTestUser({ role: 'admin', name: 'Admin User' });
    const alice = await createTestUser({
      name: 'Alice Anderson',
      role: 'customer',
    });
    const bob = await createTestUser({
      name: 'Bob Brown',
      role: 'restaurantOwner',
    });
    const carol = await createTestUser({
      name: 'Carol Clark',
      role: 'customer',
      isActive: false,
    });
    const dot = await createTestUser({
      name: 'Dot.Cash Diner',
      role: 'customer',
    });

    aliceId = String(alice._id);
    bobId = String(bob._id);
    carolId = String(carol._id);
    dotId = String(dot._id);

    cookie = await signIn(admin.email, ip);
  });

  const ids = (body: any): string[] =>
    body.data.users.map((user: any) => user._id);

  it('filters by role server-side and reports the filtered total', async () => {
    const response = await getAs('/api/users', cookie, ip, {
      role: 'customer',
      limit: 10,
    });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      total: 3,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    expect(ids(response.body).sort()).toEqual(
      [aliceId, carolId, dotId].sort()
    );
    expect(ids(response.body)).not.toContain(bobId);
  });

  it('filters by active status server-side', async () => {
    const response = await getAs('/api/users', cookie, ip, {
      isActive: 'false',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.total).toBe(1);
    expect(ids(response.body)).toEqual([carolId]);
  });

  it('searches name or email literally and escapes regex metacharacters', async () => {
    const byName = await getAs('/api/users', cookie, ip, {
      search: 'alice',
    });
    const byLiteralDot = await getAs('/api/users', cookie, ip, {
      search: 'Dot.Cash',
    });
    const wildcard = await getAs('/api/users', cookie, ip, {
      search: '.*',
    });

    expect(ids(byName.body)).toEqual([aliceId]);
    expect(ids(byLiteralDot.body)).toEqual([dotId]);
    // An unescaped `.*` would match every account.
    expect(wildcard.body.data.users).toEqual([]);
    expect(wildcard.body.data.total).toBe(0);
  });

  it('paginates filtered users without overlapping pages', async () => {
    const [first, second] = await Promise.all([
      getAs('/api/users', cookie, ip, { role: 'customer', limit: 2, page: 1 }),
      getAs('/api/users', cookie, ip, { role: 'customer', limit: 2, page: 2 }),
    ]);

    expect(first.body.data).toMatchObject({
      total: 3,
      page: 1,
      limit: 2,
      totalPages: 2,
    });
    expect(second.body.data).toMatchObject({
      total: 3,
      page: 2,
      limit: 2,
      totalPages: 2,
    });

    // Newest first: Dot, Carol, then Alice on the second page.
    expect(ids(first.body)).toEqual([dotId, carolId]);
    expect(ids(second.body)).toEqual([aliceId]);
  });

  it('rejects an oversized limit, invalid role or unknown query with 400', async () => {
    const cases: Array<Record<string, string | number>> = [
      { limit: 101 },
      { role: 'superuser' },
      { unexpected: 'value' },
    ];

    for (const query of cases) {
      const response = await getAs('/api/users', cookie, ip, query);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  });
});

describe('M-11 owner order pagination and groups', () => {
  let ip: string;
  let cookie: string;
  let placedId: string;
  let acceptedId: string;
  let preparingId: string;
  let outForDeliveryId: string;
  let deliveredId: string;
  let rejectedId: string;
  let cancelledId: string;
  let createdId: string;

  beforeEach(async () => {
    ip = nextIp();

    const owner = await createTestUser({
      role: 'restaurantOwner',
      name: 'Owner One',
    });
    const alice = await createTestUser({ name: 'Alice Anderson' });
    const bob = await createTestUser({ name: 'Bob Brown' });
    const restaurant = await createTestRestaurant(owner._id, {
      isApproved: true,
    });

    const base = Date.UTC(2026, 0, 1, 0, 0, 0);
    const created = (minutes: number) => new Date(base + minutes * 60_000);

    const placed = await createTestOrder(alice._id, restaurant._id, {
      status: 'placed',
      createdAt: created(0),
    });
    const accepted = await createTestOrder(bob._id, restaurant._id, {
      status: 'accepted',
      createdAt: created(1),
    });
    const preparing = await createTestOrder(alice._id, restaurant._id, {
      status: 'preparing',
      createdAt: created(2),
    });
    const outForDelivery = await createTestOrder(bob._id, restaurant._id, {
      status: 'out_for_delivery',
      createdAt: created(3),
    });
    const delivered = await createTestOrder(alice._id, restaurant._id, {
      status: 'delivered',
      createdAt: created(4),
    });
    const rejected = await createTestOrder(bob._id, restaurant._id, {
      status: 'rejected',
      createdAt: created(5),
    });
    const cancelled = await createTestOrder(alice._id, restaurant._id, {
      status: 'cancelled',
      createdAt: created(6),
    });
    const createdOrder = await createTestOrder(bob._id, restaurant._id, {
      status: 'created',
      createdAt: created(7),
    });

    placedId = String(placed._id);
    acceptedId = String(accepted._id);
    preparingId = String(preparing._id);
    outForDeliveryId = String(outForDelivery._id);
    deliveredId = String(delivered._id);
    rejectedId = String(rejected._id);
    cancelledId = String(cancelled._id);
    createdId = String(createdOrder._id);

    cookie = await signIn(owner.email, ip);
  });

  const ids = (body: any): string[] =>
    body.data.orders.map((order: any) => order._id);

  it('returns only live statuses for the live board, newest first', async () => {
    const response = await getAs('/api/restaurant/orders', cookie, ip, {
      group: 'live',
      limit: 50,
    });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      total: 4,
      page: 1,
      limit: 50,
      totalPages: 1,
    });
    expect(ids(response.body)).toEqual([
      outForDeliveryId,
      preparingId,
      acceptedId,
      placedId,
    ]);
  });

  it('returns only terminal statuses for the history table', async () => {
    const response = await getAs('/api/restaurant/orders', cookie, ip, {
      group: 'history',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.total).toBe(3);
    expect(ids(response.body)).toEqual([
      cancelledId,
      rejectedId,
      deliveredId,
    ]);
  });

  it('applies an explicit status filter inside a group', async () => {
    const response = await getAs('/api/restaurant/orders', cookie, ip, {
      group: 'history',
      status: 'delivered',
    });

    expect(response.status).toBe(200);
    expect(ids(response.body)).toEqual([deliveredId]);
  });

  it('searches by customer name or full order id', async () => {
    const byCustomer = await getAs('/api/restaurant/orders', cookie, ip, {
      search: 'Alice',
      limit: 50,
    });
    const byOrderId = await getAs('/api/restaurant/orders', cookie, ip, {
      search: deliveredId,
    });

    expect(ids(byCustomer.body)).toEqual([
      cancelledId,
      deliveredId,
      preparingId,
      placedId,
    ]);
    expect(ids(byOrderId.body)).toEqual([deliveredId]);
  });

  it('excludes unpaid created orders from every group and the total', async () => {
    const response = await getAs('/api/restaurant/orders', cookie, ip, {
      group: 'all',
      limit: 50,
    });

    expect(response.body.data.total).toBe(7);
    expect(ids(response.body)).not.toContain(createdId);
  });

  it('paginates live orders without overlapping pages', async () => {
    const [first, second] = await Promise.all([
      getAs('/api/restaurant/orders', cookie, ip, {
        group: 'live',
        limit: 2,
        page: 1,
      }),
      getAs('/api/restaurant/orders', cookie, ip, {
        group: 'live',
        limit: 2,
        page: 2,
      }),
    ]);

    expect(first.body.data).toMatchObject({
      total: 4,
      page: 1,
      limit: 2,
      totalPages: 2,
    });
    expect(second.body.data).toMatchObject({
      total: 4,
      page: 2,
      limit: 2,
      totalPages: 2,
    });
    expect(ids(first.body)).toEqual([outForDeliveryId, preparingId]);
    expect(ids(second.body)).toEqual([acceptedId, placedId]);
  });

  it('rejects an oversized limit, invalid group/status or unknown query with 400', async () => {
    const cases: Array<Record<string, string | number>> = [
      { limit: 51 },
      { group: 'archived' },
      { status: 'created' },
      { unexpected: 'value' },
    ];

    for (const query of cases) {
      const response = await getAs('/api/restaurant/orders', cookie, ip, query);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  });
});
