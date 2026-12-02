import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Address } from '../../src/models/Address.js';
import { Notification } from '../../src/models/Notification.js';
import { PaymentMethod } from '../../src/models/PaymentMethod.js';
import { User } from '../../src/models/User.js';
import {
  DEMO_LIMITS,
  addressLimitMessage,
  notificationLimitMessage,
  ownerLimitMessage,
  paymentMethodLimitMessage,
} from '../../src/utils/demo-limits.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

const originalLimits = { ...DEMO_LIMITS };

const statusesOf = (responses: Array<{ status: number }>) =>
  responses.map((response) => response.status).sort((a, b) => a - b);

const messageOf = (responses: Array<{ status: number; body: { message?: string } }>) =>
  responses.find((response) => response.status === 409)?.body.message;

const signInCustomer = async (ip: string) => {
  const user = await createTestUser();
  const signIn = await login(user.email, TEST_PASSWORD, ip);
  return { user, cookie: cookieHeader(signIn) };
};

const createAddress = (cookie: string, index: number) =>
  request(app)
    .post('/api/addresses')
    .set('Cookie', cookie)
    .send({
      label: 'home',
      addressLine: `${index} Cap Street`,
      city: 'Testville',
      state: 'TS',
      pincode: '123456',
    });

const createPaymentMethod = (cookie: string, index: number) =>
  request(app)
    .post('/api/payment-methods')
    .set('Cookie', cookie)
    .send({
      provider: 'CARD',
      token: `token-${index}`,
      last4: '4242',
    });

const createNotification = (cookie: string, index: number) =>
  request(app)
    .post('/api/notifications')
    .set('Cookie', cookie)
    .send({ title: `Notification ${index}`, message: 'Capped', type: 'info' });

const registerOwner = (ip: string, index: number) =>
  request(app)
    .post('/api/auth/register')
    .set('X-Forwarded-For', ip)
    .send({
      name: 'Concurrent Owner',
      email: `owner-cap-${index}@example.com`,
      password: TEST_PASSWORD,
      role: 'restaurantOwner',
    });

/**
 * M-16 extension: the remaining create endpoints (addresses, payment methods,
 * the user-facing notification endpoint, and self-service owner registration)
 * are count-then-insert paths too. Each now shares the same per-scope lock so
 * concurrent requests cannot exceed its demo cap.
 */
describe('demo caps for user-scoped creates', () => {
  beforeEach(() => {
    Object.assign(DEMO_LIMITS, originalLimits);
  });

  afterEach(() => {
    Object.assign(DEMO_LIMITS, originalLimits);
  });

  it('caps active addresses per user under concurrent requests', async () => {
    DEMO_LIMITS.addressesPerUser = 2;
    const { user, cookie } = await signInCustomer('198.51.100.91');

    const responses = await Promise.all(
      [1, 2, 3].map((index) => createAddress(cookie, index))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 409]);
    expect(messageOf(responses)).toBe(addressLimitMessage());
    expect(
      await Address.countDocuments({ userId: user._id, isActive: true })
    ).toBe(2);
  });

  it('caps payment methods per user under concurrent requests', async () => {
    DEMO_LIMITS.paymentMethodsPerUser = 2;
    const { user, cookie } = await signInCustomer('198.51.100.92');

    const responses = await Promise.all(
      [1, 2, 3].map((index) => createPaymentMethod(cookie, index))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 409]);
    expect(messageOf(responses)).toBe(paymentMethodLimitMessage());
    expect(await PaymentMethod.countDocuments({ userId: user._id })).toBe(2);
  });

  it('caps user-created notifications per account under concurrent requests', async () => {
    DEMO_LIMITS.notificationsPerUser = 2;
    const { user, cookie } = await signInCustomer('198.51.100.93');

    const responses = await Promise.all(
      [1, 2, 3].map((index) => createNotification(cookie, index))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 409]);
    expect(messageOf(responses)).toBe(notificationLimitMessage());
    expect(await Notification.countDocuments({ userId: user._id })).toBe(2);
  });

  it('caps self-service restaurant owner accounts under concurrent requests', async () => {
    DEMO_LIMITS.owners = 2;

    const responses = await Promise.all(
      [1, 2, 3].map((index) => registerOwner(`198.51.100.${100 + index}`, index))
    );

    expect(statusesOf(responses)).toEqual([201, 201, 409]);
    expect(messageOf(responses)).toBe(ownerLimitMessage());
    expect(await User.countDocuments({ role: 'restaurantOwner' })).toBe(2);
  });
});
