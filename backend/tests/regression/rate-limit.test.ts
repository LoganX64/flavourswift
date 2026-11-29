import { describe, expect, it } from 'vitest';
import { login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * C-2 — rate limiting. Each test uses its own forwarded IP so the
 * process-wide limiter stores cannot interfere with other tests.
 */
describe('C-2 rate limiting', () => {
  it('blocks the 11th failed login from one IP with a 429 envelope', async () => {
    const ip = '203.0.113.10';

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await login(`missing-${attempt}@example.com`, 'WrongPass1!', ip);
      expect(response.status).toBe(401);
    }

    const blocked = await login('missing-10@example.com', 'WrongPass1!', ip);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: 'Too many authentication attempts. Please try again later.',
    });
    expect(blocked.headers['retry-after']).toBeDefined();
    // draft-7 emits a combined `RateLimit` header (older drafts used RateLimit-Limit).
    expect(
      blocked.headers['ratelimit'] ?? blocked.headers['ratelimit-limit']
    ).toBeDefined();
  });

  it('does not spend the login quota on a successful sign-in', async () => {
    const ip = '203.0.113.11';
    const user = await createTestUser();

    const success = await login(user.email, TEST_PASSWORD, ip);
    expect(success.status).toBe(200);

    // Give the limiter a tick to apply the skipSuccessfulRequests decrement.
    await sleep(50);

    // If the success had counted, the 10th failure below would be request #11.
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await login(`other-${attempt}@example.com`, 'WrongPass1!', ip);
      expect(response.status).toBe(401);
    }
  });
});
