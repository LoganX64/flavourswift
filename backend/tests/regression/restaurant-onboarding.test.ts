import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Restaurant } from '../../src/models/Restaurant.js';
import { User } from '../../src/models/User.js';
import { DEMO_LIMITS } from '../../src/utils/demo-limits.js';
import { app } from '../helpers/http.js';
import {
  createTestRestaurant,
  createTestUser,
} from '../helpers/factories.js';

const VALID_PASSWORD = 'Password1!';
const originalRestaurantLimit = DEMO_LIMITS.restaurants;

let sequence = 0;
const nextEmail = () => {
  sequence += 1;
  return `onboarding-${Date.now()}-${sequence}@example.com`;
};

const restaurantDetails = (overrides: Record<string, unknown> = {}) => ({
  name: `Atomic Kitchen ${sequence}`,
  addressLine: '1 Transaction Way',
  city: 'Testville',
  state: 'TS',
  pincode: '123456',
  cuisines: ['Test'],
  ...overrides,
});

const onboardingPayload = (email: string) => ({
  owner: {
    name: 'Atomic Owner',
    email,
    password: VALID_PASSWORD,
    phone: '1234567890',
  },
  restaurant: restaurantDetails(),
});

const registerRestaurant = (ip: string, payload: unknown) =>
  request(app)
    .post('/api/auth/register-restaurant')
    .set('X-Forwarded-For', ip)
    .send(payload as object);

/**
 * Restaurant onboarding is one atomic request. The owner account and its
 * restaurant either both exist or neither does, and a partial account left by
 * the old multi-request flow can be completed by retrying with the same
 * password.
 */
describe('restaurant owner onboarding', () => {
  afterEach(() => {
    DEMO_LIMITS.restaurants = originalRestaurantLimit;
  });

  it('creates the owner account and restaurant in one request without signing in', async () => {
    const email = nextEmail();
    const response = await registerRestaurant(
      '203.0.113.10',
      onboardingPayload(email)
    );

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.resumed).toBe(false);
    // Registration never signs the owner in: they log in afterwards.
    expect(response.headers['set-cookie']).toBeUndefined();

    const { user, restaurant } = response.body.data;
    expect(user).toMatchObject({
      name: 'Atomic Owner',
      email,
      role: 'restaurantOwner',
      isActive: true,
    });
    expect(user).not.toHaveProperty('password');
    expect(user).not.toHaveProperty('tokenVersion');
    expect(user).not.toHaveProperty('resetPasswordToken');
    expect(restaurant).toMatchObject({
      ownerId: user._id,
      isApproved: false,
      isActive: true,
    });

    expect(await User.countDocuments({ email })).toBe(1);
    expect(await Restaurant.countDocuments({ ownerId: user._id })).toBe(1);
  });

  it('rolls the owner account back when the restaurant cannot be created', async () => {
    const email = nextEmail();
    const otherOwner = await createTestUser({ role: 'restaurantOwner' });
    await createTestRestaurant(otherOwner._id);

    DEMO_LIMITS.restaurants = 1;

    const response = await registerRestaurant(
      '203.0.113.11',
      onboardingPayload(email)
    );

    // The cap is checked after the account insert inside the transaction, so a
    // 409 here proves the account was rolled back rather than left behind.
    expect(response.status).toBe(409);
    expect(await User.findOne({ email })).toBeNull();
    expect(await Restaurant.countDocuments({})).toBe(1);
  });

  it('rejects a duplicate email without creating a restaurant', async () => {
    const email = nextEmail();
    const existing = await createTestUser({ email });

    const response = await registerRestaurant(
      '203.0.113.12',
      onboardingPayload(email)
    );

    expect(response.status).toBe(409);
    expect(await User.countDocuments({ email })).toBe(1);
    expect(await Restaurant.countDocuments({ ownerId: existing._id })).toBe(0);
  });

  it('resumes a partial owner account when the password matches', async () => {
    const email = nextEmail();
    const existing = await createTestUser({
      email,
      role: 'restaurantOwner',
      password: VALID_PASSWORD,
    });

    const response = await registerRestaurant(
      '203.0.113.13',
      onboardingPayload(email)
    );

    expect(response.status).toBe(201);
    expect(response.body.data.resumed).toBe(true);
    expect(response.body.data.user._id).toBe(String(existing._id));
    expect(await Restaurant.countDocuments({ ownerId: existing._id })).toBe(1);
  });

  it('does not resume a partial owner account with the wrong password', async () => {
    const email = nextEmail();
    const existing = await createTestUser({
      email,
      role: 'restaurantOwner',
      password: VALID_PASSWORD,
    });

    const payload = onboardingPayload(email);
    payload.owner.password = 'WrongPassword1!';

    const response = await registerRestaurant('203.0.113.14', payload);

    expect(response.status).toBe(409);
    expect(await Restaurant.countDocuments({ ownerId: existing._id })).toBe(0);
  });

  it('does not duplicate a restaurant for an owner that already has one', async () => {
    const email = nextEmail();
    const owner = await createTestUser({
      email,
      role: 'restaurantOwner',
      password: VALID_PASSWORD,
    });
    await createTestRestaurant(owner._id);

    const response = await registerRestaurant(
      '203.0.113.15',
      onboardingPayload(email)
    );

    expect(response.status).toBe(409);
    expect(await Restaurant.countDocuments({ ownerId: owner._id })).toBe(1);
  });

  it('rejects invalid restaurant details without creating an account', async () => {
    const email = nextEmail();
    const payload = onboardingPayload(email);
    payload.restaurant.state = '';

    const response = await registerRestaurant('203.0.113.16', payload);

    expect(response.status).toBe(400);
    expect(await User.countDocuments({ email })).toBe(0);
  });

  it('serialises concurrent onboarding for the same email into one account', async () => {
    const email = nextEmail();
    const payload = onboardingPayload(email);

    const [first, second] = await Promise.all([
      registerRestaurant('203.0.113.17', payload),
      registerRestaurant('203.0.113.18', payload),
    ]);

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);

    expect(await User.countDocuments({ email })).toBe(1);
    const user = await User.findOne({ email });
    expect(user).not.toBeNull();
    expect(await Restaurant.countDocuments({ ownerId: user!._id })).toBe(1);
  });
});
