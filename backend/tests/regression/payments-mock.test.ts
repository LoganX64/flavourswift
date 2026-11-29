import { afterEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { Cart } from '../../src/models/Cart.js';
import { Order } from '../../src/models/Order.js';
import { Payment } from '../../src/models/Payment.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import {
  createTestCart,
  createTestOrder,
  createTestPayment,
  createTestRestaurant,
  createTestUser,
  TEST_PASSWORD,
} from '../helpers/factories.js';

const WEBHOOK_SECRET = 'test-mock-webhook-secret';

const demoConfirm = (
  cookie: string,
  paymentId: string,
  outcome: 'SUCCESS' | 'FAILED',
  ip: string
) =>
  request(app)
    .post(`/api/payments/${paymentId}/demo-confirm`)
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send({ outcome });

const webhook = (
  paymentId: string,
  status: 'SUCCESS' | 'FAILED',
  ip: string,
  secret?: string
) => {
  const req = request(app)
    .post('/api/payments/webhook')
    .set('X-Forwarded-For', ip)
    .send({ paymentId, status });

  return secret ? req.set('x-mock-webhook-secret', secret) : req;
};

/**
 * Build a `PENDING` MOCK payment with one `created` order, a linked cart and a
 * customer session, mirroring the state checkout leaves behind.
 */
const createPendingGroup = async (
  options: { method?: string; withCart?: boolean } = {}
) => {
  const [owner, customer] = await Promise.all([
    createTestUser({ role: 'restaurantOwner' }),
    createTestUser({ role: 'customer' }),
  ]);
  const restaurant = await createTestRestaurant(owner._id);
  const order = await createTestOrder(customer._id, restaurant._id, {
    status: 'created',
    totalAmount: 23.97,
  });
  const payment = await createTestPayment(customer._id, [order._id], {
    status: 'PENDING',
    amount: 23.97,
    method: options.method ?? 'MOCK',
  });

  await Order.updateOne({ _id: order._id }, { paymentId: payment._id });

  if (options.withCart !== false) {
    await createTestCart(customer._id, [
      {
        menuItemId: new mongoose.Types.ObjectId(),
        restaurantId: restaurant._id,
        name: 'Cart Dish',
        price: 9.99,
        quantity: 1,
      },
    ]);
  }

  return { customer, order, payment, restaurant };
};

const signIn = async (email: string, ip: string) => {
  const response = await login(email, TEST_PASSWORD, ip);
  return cookieHeader(response);
};

/**
 * Payments are mocked end to end (H-3): the demo-confirm endpoint and the
 * secret-authenticated mock webhook are the only providers. These tests cover
 * the flag gate, ownership, MOCK-only enforcement, both outcomes, and
 * idempotent replay.
 */
describe('demo payment confirmation', () => {
  afterEach(() => {
    process.env.ENABLE_DEMO_PAYMENTS = 'true';
  });

  it('is disabled when ENABLE_DEMO_PAYMENTS is off', async () => {
    const { customer, payment } = await createPendingGroup();
    const cookie = await signIn(customer.email, '198.51.100.120');

    process.env.ENABLE_DEMO_PAYMENTS = 'false';

    const response = await demoConfirm(
      cookie,
      String(payment._id),
      'SUCCESS',
      '198.51.100.120'
    );

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Demo payments are disabled',
    });

    const stored = await Payment.findById(payment._id).lean();
    expect(stored?.status).toBe('PENDING');
  });

  it("does not let another customer confirm someone else's payment", async () => {
    const { payment } = await createPendingGroup();
    const intruder = await createTestUser({ role: 'customer' });
    const cookie = await signIn(intruder.email, '198.51.100.121');

    const response = await demoConfirm(
      cookie,
      String(payment._id),
      'SUCCESS',
      '198.51.100.121'
    );

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Payment not found',
    });
  });

  it('only confirms MOCK payments', async () => {
    const { customer, payment } = await createPendingGroup({ method: 'VISA' });
    const cookie = await signIn(customer.email, '198.51.100.122');

    const response = await demoConfirm(
      cookie,
      String(payment._id),
      'SUCCESS',
      '198.51.100.122'
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'Only demo payments can be confirmed here',
    });
  });

  it('SUCCESS marks orders placed and clears the cart', async () => {
    const { customer, order, payment } = await createPendingGroup();
    const cookie = await signIn(customer.email, '198.51.100.123');

    const response = await demoConfirm(
      cookie,
      String(payment._id),
      'SUCCESS',
      '198.51.100.123'
    );

    expect(response.status).toBe(200);
    expect(response.body.data.alreadyProcessed).toBe(false);
    expect(response.body.data.payment).toMatchObject({
      status: 'SUCCESS',
      method: 'MOCK',
    });

    const [storedOrder, storedCart] = await Promise.all([
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);
  });

  it('FAILED cancels created orders and keeps the cart', async () => {
    const { customer, order, payment } = await createPendingGroup();
    const cookie = await signIn(customer.email, '198.51.100.124');

    const response = await demoConfirm(
      cookie,
      String(payment._id),
      'FAILED',
      '198.51.100.124'
    );

    expect(response.status).toBe(200);
    expect(response.body.data.payment.status).toBe('FAILED');

    const [storedOrder, storedCart] = await Promise.all([
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);
    expect(storedOrder?.status).toBe('cancelled');
    expect(storedCart?.items).toHaveLength(1);
  });

  it('is idempotent on replay', async () => {
    const { customer, order, payment } = await createPendingGroup();
    const cookie = await signIn(customer.email, '198.51.100.125');

    const first = await demoConfirm(
      cookie,
      String(payment._id),
      'SUCCESS',
      '198.51.100.125'
    );
    const replay = await demoConfirm(
      cookie,
      String(payment._id),
      'FAILED',
      '198.51.100.125'
    );

    expect(first.status).toBe(200);
    expect(replay.status).toBe(200);
    expect(replay.body.data.alreadyProcessed).toBe(true);
    // The committed outcome wins; a later FAILED must not flip it.
    expect(replay.body.data.payment.status).toBe('SUCCESS');

    const storedOrder = await Order.findById(order._id).lean();
    expect(storedOrder?.status).toBe('placed');
  });
});

describe('mock payment webhook', () => {
  it('rejects a missing or wrong secret', async () => {
    const { payment } = await createPendingGroup();

    const missing = await webhook(
      String(payment._id),
      'SUCCESS',
      '198.51.100.126'
    );
    const wrong = await webhook(
      String(payment._id),
      'SUCCESS',
      '198.51.100.127',
      'not-the-secret'
    );

    for (const response of [missing, wrong]) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid webhook secret',
      });
    }
  });

  it('accepts the configured secret and finalises the payment', async () => {
    const { customer, order, payment } = await createPendingGroup();

    const response = await webhook(
      String(payment._id),
      'SUCCESS',
      '198.51.100.128',
      WEBHOOK_SECRET
    );

    expect(response.status).toBe(200);
    expect(response.body.data.alreadyProcessed).toBe(false);
    expect(response.body.data.payment.status).toBe('SUCCESS');

    const [storedOrder, storedCart] = await Promise.all([
      Order.findById(order._id).lean(),
      Cart.findOne({ userId: customer._id }).lean(),
    ]);
    expect(storedOrder?.status).toBe('placed');
    expect(storedCart?.items).toEqual([]);
  });

  it('is idempotent on replay', async () => {
    const { payment } = await createPendingGroup();

    const first = await webhook(
      String(payment._id),
      'SUCCESS',
      '198.51.100.129',
      WEBHOOK_SECRET
    );
    const replay = await webhook(
      String(payment._id),
      'SUCCESS',
      '198.51.100.129',
      WEBHOOK_SECRET
    );

    expect(first.status).toBe(200);
    expect(replay.status).toBe(200);
    expect(replay.body.data.alreadyProcessed).toBe(true);
  });

  it('returns 404 for an unknown payment', async () => {
    const response = await webhook(
      String(new mongoose.Types.ObjectId()),
      'SUCCESS',
      '198.51.100.130',
      WEBHOOK_SECRET
    );

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Payment not found',
    });
  });

  it("hides another customer's payment", async () => {
    const { customer, payment } = await createPendingGroup();
    const intruder = await createTestUser({ role: 'customer' });

    const ownerCookie = await signIn(customer.email, '198.51.100.131');
    const intruderCookie = await signIn(intruder.email, '198.51.100.132');

    const owned = await request(app)
      .get(`/api/payments/${payment._id}`)
      .set('Cookie', ownerCookie)
      .set('X-Forwarded-For', '198.51.100.131');
    const hidden = await request(app)
      .get(`/api/payments/${payment._id}`)
      .set('Cookie', intruderCookie)
      .set('X-Forwarded-For', '198.51.100.132');

    expect(owned.status).toBe(200);
    expect(owned.body.data.payment).toMatchObject({
      method: 'MOCK',
      status: 'PENDING',
    });
    expect(hidden.status).toBe(404);
  });
});
