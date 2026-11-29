import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { AuditLog } from '../../src/models/AuditLog.js';
import { User } from '../../src/models/User.js';
import { updateUserRoleByAdmin } from '../../src/services/user.service.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestOrder,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

let ipSequence = 160;
const nextIp = () => `198.51.100.${ipSequence++}`;

const signInAdmin = async (ip: string) => {
  const admin = await createTestUser({ role: 'admin' });
  const response = await login(admin.email, TEST_PASSWORD, ip);
  return { admin, cookie: cookieHeader(response) };
};

const getAs = (path: string, cookie: string, ip: string, query?: Record<string, string | number>) => {
  const req = request(app).get(path).set('Cookie', cookie).set('X-Forwarded-For', ip);
  return query ? req.query(query) : req;
};

const sendAs = (
  method: 'post' | 'put' | 'delete',
  path: string,
  cookie: string,
  ip: string,
  body?: Record<string, unknown>
) => {
  const req = request(app)[method](path).set('Cookie', cookie).set('X-Forwarded-For', ip);
  return body === undefined ? req : req.send(body);
};

const auditRows = (filter: Record<string, unknown> = {}) =>
  AuditLog.find(filter).sort({ createdAt: 1, _id: 1 }).lean();

/**
 * Admin plane + audit trail. Covers restaurant moderation, the
 * re-authenticated user role/status/delete actions, user projections, the
 * audit feed filters/pagination, and the stats endpoint.
 *
 * The last-admin guard is exercised at the service level: the HTTP self-change
 * guard makes it unreachable through the API, so a direct call is the only way
 * to prove the defense-in-depth check still fires.
 */
describe('admin restaurant moderation', () => {
  it('approves a restaurant, makes it public, and audits the change', async () => {
    const ip = nextIp();
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id, {
      name: 'Pending Kitchen',
      isApproved: false,
      isActive: true,
    });
    const { admin, cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'post',
      `/api/admin/restaurants/${restaurant._id}/approve`,
      cookie,
      ip
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ isApproved: true, isActive: true });

    const publicResponse = await request(app)
      .get(`/api/restaurants/${restaurant._id}`)
      .set('X-Forwarded-For', ip);
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.name).toBe('Pending Kitchen');

    const [log] = await auditRows({ action: 'restaurant.approve' });
    expect(log).toMatchObject({
      action: 'restaurant.approve',
      targetType: 'restaurant',
      targetId: restaurant._id,
      outcome: 'success',
      before: { name: 'Pending Kitchen', isApproved: false, isActive: true },
      after: { name: 'Pending Kitchen', isApproved: true, isActive: true },
      changedFields: ['isApproved', 'isActive'],
    });
    expect(String(log.actorId)).toBe(String(admin._id));
  });

  it('rejects a restaurant and removes it from the public catalog', async () => {
    const ip = nextIp();
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id, { isApproved: true });
    const { cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'post',
      `/api/admin/restaurants/${restaurant._id}/reject`,
      cookie,
      ip
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ isApproved: false, isActive: false });

    const publicResponse = await request(app)
      .get(`/api/restaurants/${restaurant._id}`)
      .set('X-Forwarded-For', ip);
    expect(publicResponse.status).toBe(404);

    const [log] = await auditRows({ action: 'restaurant.reject' });
    expect(log).toMatchObject({
      outcome: 'success',
      changedFields: ['isApproved', 'isActive'],
      after: { isApproved: false, isActive: false },
    });
  });

  it('deactivates a restaurant without changing its approval', async () => {
    const ip = nextIp();
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id, {
      isApproved: true,
      isActive: true,
    });
    const { cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'put',
      `/api/admin/restaurants/${restaurant._id}/deactivate`,
      cookie,
      ip
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ isApproved: true, isActive: false });

    const [log] = await auditRows({ action: 'restaurant.deactivate' });
    expect(log).toMatchObject({
      outcome: 'success',
      changedFields: ['isActive'],
      before: { isApproved: true, isActive: true },
      after: { isApproved: true, isActive: false },
    });
  });

  it('records a failed audit entry for an unknown restaurant', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const missingId = new mongoose.Types.ObjectId();

    const response = await sendAs(
      'post',
      `/api/admin/restaurants/${missingId}/approve`,
      cookie,
      ip
    );

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Restaurant not found',
    });

    const [log] = await auditRows({ action: 'restaurant.approve' });
    expect(log).toMatchObject({
      targetId: missingId,
      outcome: 'failure',
      error: 'Restaurant not found',
    });
    expect(log.before).toBeUndefined();
  });

  it('lists restaurants with approval/active filters, owner search and pagination', async () => {
    const ip = nextIp();
    const [approvedOwner, pendingOwner, dormantOwner] = await Promise.all([
      createTestUser({ role: 'restaurantOwner', name: 'Alice Approved' }),
      createTestUser({ role: 'restaurantOwner', name: 'Bob Pending' }),
      createTestUser({ role: 'restaurantOwner', name: 'Cara Dormant' }),
    ]);

    await createTestRestaurant(approvedOwner._id, {
      name: 'Visible Kitchen',
      isApproved: true,
      isActive: true,
    });
    await createTestRestaurant(pendingOwner._id, {
      name: 'Pending Kitchen',
      isApproved: false,
      isActive: true,
    });
    await createTestRestaurant(dormantOwner._id, {
      name: 'Dormant Kitchen',
      isApproved: true,
      isActive: false,
    });

    const { cookie } = await signInAdmin(ip);

    const pending = await getAs(
      '/api/admin/restaurants',
      cookie,
      ip,
      { isApproved: 'false' }
    );
    expect(pending.status).toBe(200);
    expect(pending.body.data.restaurants.map((r: any) => r.name)).toEqual([
      'Pending Kitchen',
    ]);

    const inactive = await getAs(
      '/api/admin/restaurants',
      cookie,
      ip,
      { isActive: 'false' }
    );
    expect(inactive.body.data.restaurants.map((r: any) => r.name)).toEqual([
      'Dormant Kitchen',
    ]);

    const search = await getAs(
      '/api/admin/restaurants',
      cookie,
      ip,
      { search: pendingOwner.email }
    );
    expect(search.body.data.restaurants.map((r: any) => r.name)).toEqual([
      'Pending Kitchen',
    ]);
    expect(search.body.data.restaurants[0].ownerId).toMatchObject({
      email: pendingOwner.email,
    });

    const paged = await getAs(
      '/api/admin/restaurants',
      cookie,
      ip,
      { limit: 1, page: 2 }
    );
    expect(paged.body.data).toMatchObject({ total: 3, page: 2, limit: 1, totalPages: 3 });
    expect(paged.body.data.restaurants).toHaveLength(1);

    const invalid = await getAs(
      '/api/admin/restaurants',
      cookie,
      ip,
      { isApproved: 'maybe' }
    );
    expect(invalid.status).toBe(400);
  });

  it('is restricted to admins', async () => {
    const ip = nextIp();
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id);

    const customer = await createTestUser();
    const customerCookie = cookieHeader(
      await login(customer.email, TEST_PASSWORD, ip)
    );

    const forbidden = await getAs('/api/admin/restaurants', customerCookie, ip);
    expect(forbidden.status).toBe(403);

    const anonymous = await request(app)
      .get('/api/admin/restaurants')
      .set('X-Forwarded-For', ip);
    expect(anonymous.status).toBe(401);

    const forbiddenAction = await sendAs(
      'post',
      `/api/admin/restaurants/${restaurant._id}/approve`,
      customerCookie,
      ip
    );
    expect(forbiddenAction.status).toBe(403);
  });
});

describe('admin user management', () => {
  it('changes a role only with the acting admin password and audits both outcomes', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const target = await createTestUser();

    const missingPassword = await sendAs(
      'put',
      `/api/admin/users/${target._id}/role`,
      cookie,
      ip,
      { role: 'restaurantOwner' }
    );

    expect(missingPassword.status).toBe(400);
    expect(missingPassword.body.message).toBe('Current password is required');
    expect(await AuditLog.countDocuments({ action: 'user.role' })).toBe(0);

    const wrongPassword = await sendAs(
      'put',
      `/api/admin/users/${target._id}/role`,
      cookie,
      ip,
      { role: 'restaurantOwner', currentPassword: 'WrongPass1!' }
    );

    expect(wrongPassword.status).toBe(400);
    expect(wrongPassword.body.message).toBe('Current password is incorrect');
    expect((await User.findById(target._id).lean())?.role).toBe('customer');

    const [failure] = await auditRows({ action: 'user.role' });
    expect(failure).toMatchObject({
      outcome: 'failure',
      error: 'Current password is incorrect',
    });

    const success = await sendAs(
      'put',
      `/api/admin/users/${target._id}/role`,
      cookie,
      ip,
      { role: 'restaurantOwner', currentPassword: TEST_PASSWORD }
    );

    expect(success.status).toBe(200);
    expect(success.body.data.role).toBe('restaurantOwner');

    const rows = await auditRows({ action: 'user.role' });
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      outcome: 'success',
      before: { role: 'customer' },
      after: { role: 'restaurantOwner' },
      changedFields: ['role'],
    });
  });

  it('blocks an admin from changing their own role', async () => {
    const ip = nextIp();
    const { admin, cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'put',
      `/api/admin/users/${admin._id}/role`,
      cookie,
      ip,
      { role: 'customer', currentPassword: TEST_PASSWORD }
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'You cannot change your own role',
    });

    const [log] = await auditRows({ action: 'user.role' });
    expect(log).toMatchObject({
      outcome: 'failure',
      error: 'You cannot change your own role',
    });
  });

  it('keeps the last-admin invariant in the service layer', async () => {
    const ip = nextIp();
    const actor = await createTestUser();
    const onlyAdmin = await createTestUser({ role: 'admin' });

    await expect(
      updateUserRoleByAdmin(
        String(actor._id),
        String(onlyAdmin._id),
        { role: 'customer', currentPassword: TEST_PASSWORD },
        { actorId: String(actor._id), ip }
      )
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'At least one active admin account must remain',
    });

    expect((await User.findById(onlyAdmin._id).lean())?.role).toBe('admin');
    const [log] = await auditRows({ action: 'user.role' });
    expect(log).toMatchObject({
      outcome: 'failure',
      error: 'At least one active admin account must remain',
    });
  });

  it('updates another user profile and audits the changed fields', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const target = await createTestUser({ name: 'Old Name', phone: '1234567890' });

    const response = await sendAs(
      'put',
      `/api/users/${target._id}`,
      cookie,
      ip,
      { name: 'New Name', phone: '9876543210' }
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      name: 'New Name',
      phone: '9876543210',
    });

    const [log] = await auditRows({ action: 'user.update' });
    expect(log).toMatchObject({
      outcome: 'success',
      changedFields: ['name', 'phone'],
      before: { name: 'Old Name', phone: '1234567890' },
      after: { name: 'New Name', phone: '9876543210' },
    });
  });

  it('blocks an admin from changing their own active status', async () => {
    const ip = nextIp();
    const { admin, cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'put',
      `/api/users/${admin._id}`,
      cookie,
      ip,
      { isActive: false, currentPassword: TEST_PASSWORD }
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'You cannot change your own active status',
    });

    const [log] = await auditRows({ action: 'user.update' });
    expect(log).toMatchObject({ outcome: 'failure' });
  });

  it('requires the admin password to deactivate a user and revokes their sessions', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const target = await createTestUser();
    const targetCookie = cookieHeader(
      await login(target.email, TEST_PASSWORD, nextIp())
    );

    const missing = await sendAs(
      'put',
      `/api/users/${target._id}`,
      cookie,
      ip,
      { isActive: false }
    );
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe(
      'Current password is required to change a role or account status'
    );

    const wrong = await sendAs(
      'put',
      `/api/users/${target._id}`,
      cookie,
      ip,
      { isActive: false, currentPassword: 'WrongPass1!' }
    );
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toBe('Current password is incorrect');

    const success = await sendAs(
      'put',
      `/api/users/${target._id}`,
      cookie,
      ip,
      { isActive: false, currentPassword: TEST_PASSWORD }
    );
    expect(success.status).toBe(200);
    expect(success.body.data.isActive).toBe(false);

    const revoked = await request(app)
      .get('/api/users/me')
      .set('Cookie', targetCookie)
      .set('X-Forwarded-For', nextIp());
    expect(revoked.status).toBe(401);
    expect(revoked.body).toEqual({
      success: false,
      message: 'Invalid or expired session',
    });

    const [log] = await auditRows({
      action: 'user.update',
      outcome: 'success',
    });
    expect(log).toMatchObject({
      outcome: 'success',
      changedFields: ['isActive'],
      after: { isActive: false },
    });
  });

  it('soft-deletes a user and audits it', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const target = await createTestUser();

    const response = await sendAs(
      'delete',
      `/api/users/${target._id}`,
      cookie,
      ip
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      message: 'User deactivated successfully',
    });

    const stored = await User.findById(target._id).lean();
    expect(stored?.isActive).toBe(false);

    const [log] = await auditRows({ action: 'user.delete' });
    expect(log).toMatchObject({
      outcome: 'success',
      changedFields: ['isActive'],
      after: { isActive: false },
    });

    const relogin = await login(target.email, TEST_PASSWORD, nextIp());
    expect(relogin.status).toBe(403);
  });

  it('blocks self-deletion', async () => {
    const ip = nextIp();
    const { admin, cookie } = await signInAdmin(ip);

    const response = await sendAs(
      'delete',
      `/api/users/${admin._id}`,
      cookie,
      ip
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'You cannot deactivate your own account',
    });

    const [log] = await auditRows({ action: 'user.delete' });
    expect(log).toMatchObject({ outcome: 'failure' });
  });

  it('requires the admin password to deactivate another admin', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const otherAdmin = await createTestUser({ role: 'admin' });

    const missing = await sendAs(
      'delete',
      `/api/users/${otherAdmin._id}`,
      cookie,
      ip
    );
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe(
      'Current password is required to change a role or account status'
    );

    const success = await sendAs(
      'delete',
      `/api/users/${otherAdmin._id}`,
      cookie,
      ip,
      { currentPassword: TEST_PASSWORD }
    );
    expect(success.status).toBe(200);

    const stored = await User.findById(otherAdmin._id).lean();
    expect(stored?.isActive).toBe(false);
  });

  it('returns public user projections only', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const target = await createTestUser();

    const list = await getAs('/api/users', cookie, ip);
    expect(list.status).toBe(200);
    expect(list.body.data).toMatchObject({ page: 1, limit: 10 });
    expect(list.body.data.users.length).toBeGreaterThan(0);

    const single = await getAs(`/api/users/${target._id}`, cookie, ip);
    expect(single.status).toBe(200);

    for (const user of [list.body.data.users[0], single.body.data]) {
      expect(user).not.toHaveProperty('password');
      expect(user).not.toHaveProperty('tokenVersion');
      expect(user).not.toHaveProperty('resetPasswordToken');
      expect(user).not.toHaveProperty('resetPasswordExpires');
      expect(user).not.toHaveProperty('profileImagePublicId');
    }

    const customer = await createTestUser();
    const customerCookie = cookieHeader(
      await login(customer.email, TEST_PASSWORD, nextIp())
    );
    expect((await getAs('/api/users', customerCookie, ip)).status).toBe(403);
    expect(
      (await getAs(`/api/users/${target._id}`, customerCookie, ip)).status
    ).toBe(403);
  });
});

describe('audit log feed', () => {
  it('filters by action, outcome, target and actor', async () => {
    const ip = nextIp();
    const { admin, cookie } = await signInAdmin(ip);
    const owner = await createTestUser({ role: 'restaurantOwner' });
    const restaurant = await createTestRestaurant(owner._id, { isApproved: false });
    const target = await createTestUser();

    await sendAs(
      'post',
      `/api/admin/restaurants/${restaurant._id}/approve`,
      cookie,
      ip
    );
    await sendAs(
      'put',
      `/api/admin/users/${target._id}/role`,
      cookie,
      ip,
      { role: 'admin', currentPassword: 'WrongPass1!' }
    );

    const byAction = await getAs('/api/admin/audit-logs', cookie, ip, {
      action: 'restaurant.approve',
    });
    expect(byAction.status).toBe(200);
    expect(byAction.body.data.total).toBe(1);
    expect(byAction.body.data.logs[0].action).toBe('restaurant.approve');

    const byOutcome = await getAs('/api/admin/audit-logs', cookie, ip, {
      outcome: 'failure',
    });
    expect(byOutcome.body.data.logs.map((log: any) => log.action)).toEqual([
      'user.role',
    ]);

    const byTargetType = await getAs('/api/admin/audit-logs', cookie, ip, {
      targetType: 'restaurant',
    });
    expect(byTargetType.body.data.total).toBe(1);

    const byTarget = await getAs('/api/admin/audit-logs', cookie, ip, {
      targetId: String(target._id),
    });
    expect(byTarget.body.data.logs).toHaveLength(1);
    expect(byTarget.body.data.logs[0].action).toBe('user.role');

    const byActor = await getAs('/api/admin/audit-logs', cookie, ip, {
      actorId: String(admin._id),
    });
    expect(byActor.body.data.total).toBe(2);
  });

  it('paginates newest first and populates the actor', async () => {
    const ip = nextIp();
    const { admin, cookie } = await signInAdmin(ip);

    for (let index = 0; index < 3; index += 1) {
      const owner = await createTestUser({ role: 'restaurantOwner' });
      const restaurant = await createTestRestaurant(owner._id, { isApproved: true });
      await sendAs(
        'put',
        `/api/admin/restaurants/${restaurant._id}/deactivate`,
        cookie,
        ip
      );
    }

    const first = await getAs('/api/admin/audit-logs', cookie, ip, {
      limit: 2,
      page: 1,
    });
    const second = await getAs('/api/admin/audit-logs', cookie, ip, {
      limit: 2,
      page: 2,
    });

    expect(first.body.data).toMatchObject({
      total: 3,
      page: 1,
      limit: 2,
      totalPages: 2,
    });
    expect(first.body.data.logs).toHaveLength(2);
    expect(second.body.data.logs).toHaveLength(1);
    expect(first.body.data.logs[0].actorId).toMatchObject({
      _id: String(admin._id),
      email: admin.email,
      role: 'admin',
    });
    // Same-millisecond writes are ordered by the ObjectId tie-breaker.
    expect(first.body.data.logs[0]._id > first.body.data.logs[1]._id).toBe(true);
  });

  it('validates filter parameters', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);

    const invalidQueries: Array<Record<string, string>> = [
      { action: 'user.hack' },
      { outcome: 'maybe' },
      { targetId: 'not-an-object-id' },
      { from: '2026-02-01', to: '2026-01-01' },
      { unexpected: 'value' },
    ];

    for (const query of invalidQueries) {
      const response = await getAs('/api/admin/audit-logs', cookie, ip, query);
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  });

  it('is restricted to admins', async () => {
    const ip = nextIp();
    const customer = await createTestUser();
    const cookie = cookieHeader(await login(customer.email, TEST_PASSWORD, ip));

    expect((await getAs('/api/admin/audit-logs', cookie, ip)).status).toBe(403);

    const anonymous = await request(app)
      .get('/api/admin/audit-logs')
      .set('X-Forwarded-For', ip);
    expect(anonymous.status).toBe(401);
  });
});

describe('admin stats', () => {
  it('excludes unpaid orders and only counts delivered revenue', async () => {
    const ip = nextIp();
    const { cookie } = await signInAdmin(ip);
    const [owner, customer] = await Promise.all([
      createTestUser({ role: 'restaurantOwner' }),
      createTestUser(),
    ]);
    const restaurant = await createTestRestaurant(owner._id);

    await createTestOrder(customer._id, restaurant._id, {
      status: 'delivered',
      totalAmount: 100,
    });
    await createTestOrder(customer._id, restaurant._id, {
      status: 'placed',
      totalAmount: 50,
    });
    await createTestOrder(customer._id, restaurant._id, {
      status: 'created',
      totalAmount: 999,
    });

    const response = await getAs('/api/admin/stats', cookie, ip, { range: '7d' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      range: '7d',
      totals: { orders: 2, revenue: 100 },
      rangeTotals: { orders: 2, revenue: 100 },
    });
    expect(response.body.data.series).toHaveLength(7);
    expect(response.body.data.statusBreakdown).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: 'delivered', count: 1 }),
        expect.objectContaining({ status: 'placed', count: 1 }),
      ])
    );
  });
});
