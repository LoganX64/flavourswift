import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../helpers/http.js';

let ipSequence = 210;
const nextIp = () => `198.51.100.${ipSequence++}`;

/**
 * Request body limits. Express's JSON and URL-encoded parsers default to a
 * 100kb cap; both must fail with a JSON envelope and a 413 instead of bubbling
 * up as a generic 500. Malformed JSON is a 400. The multipart 5MB file cap is
 * covered by `uploads.test.ts`.
 */
describe('request payload limits', () => {
  it('rejects a JSON body over the 100kb parser limit with 413', async () => {
    const ip = nextIp();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set('X-Forwarded-For', ip)
      .send(
        JSON.stringify({
          email: 'payload@example.com',
          password: 'x'.repeat(200 * 1024),
        })
      );

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      success: false,
      message: 'Request payload too large',
    });
  });

  it('rejects an oversized URL-encoded body with 413', async () => {
    const ip = nextIp();

    const response = await request(app)
      .post('/api/auth/login')
      .type('form')
      .set('X-Forwarded-For', ip)
      .send({
        email: 'payload@example.com',
        password: 'x'.repeat(200 * 1024),
      });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      success: false,
      message: 'Request payload too large',
    });
  });

  it('rejects malformed JSON with 400 instead of 500', async () => {
    const ip = nextIp();

    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set('X-Forwarded-For', ip)
      .send('{"email": "broken"');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid JSON payload',
    });
  });
});
