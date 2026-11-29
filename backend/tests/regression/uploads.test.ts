import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { User } from '../../src/models/User.js';
import { IMAGE_VALIDATION_MESSAGE } from '../../src/utils/image-validation.js';
import { app, cookieHeader, login } from '../helpers/http.js';
import { createTestUser, TEST_PASSWORD } from '../helpers/factories.js';

/**
 * Cloudinary is replaced with in-process fakes: the upload tier must never
 * reach the network. `restoreMocks` clears call history before every test, and
 * each test installs the return value it needs.
 */
vi.mock('../../src/utils/cloudinary.js', () => ({
  uploadImage: vi.fn(),
  destroyImage: vi.fn(async () => undefined),
  deleteImage: vi.fn(async () => undefined),
}));

import {
  deleteImage,
  destroyImage,
  uploadImage,
} from '../../src/utils/cloudinary.js';

let ipSequence = 190;
const nextIp = () => `198.51.100.${ipSequence++}`;

const uploadAvatar = (cookie: string, ip: string, file: Buffer, contentType: string) =>
  request(app)
    .post('/api/users/profile-image')
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .attach('image', file, { filename: 'avatar.png', contentType });

const session = async () => {
  const ip = nextIp();
  const user = await createTestUser();
  const cookie = cookieHeader(await login(user.email, TEST_PASSWORD, ip));
  return { user, cookie, ip };
};

/**
 * A real 1x1 PNG, used wherever the bytes only need to be a valid image.
 */
const imageBytes = () =>
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64'
  );

type ImageFormat = 'png' | 'jpeg' | 'webp' | 'gif';

/** Generate a real image in the requested format with sharp. */
const makeImage = async (
  format: ImageFormat,
  width = 2,
  height = 2
): Promise<Buffer> => {
  const base = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 30, b: 30 },
    },
  });

  return format === 'png'
    ? base.png().toBuffer()
    : format === 'jpeg'
      ? base.jpeg().toBuffer()
      : format === 'webp'
        ? base.webp().toBuffer()
        : base.gif().toBuffer();
};

/**
 * Profile image upload: the multer pre-filter (declared MIME, 5MB cap), the
 * content-based M-5 gate (real format from the bytes, decompression-bomb cap,
 * re-encoding), the controller's Cloudinary hand-off, and the replacement
 * cleanup path. Cloudinary is mocked, so no request leaves the process.
 */
describe('profile image upload', () => {
  beforeEach(() => {
    vi.mocked(uploadImage).mockReset();
    vi.mocked(uploadImage).mockResolvedValue({
      url: 'https://cdn.test/profiles/avatar.png',
      publicId: 'profiles/avatar',
    });
  });

  it('uploads a valid image, stores the URL and public ID, and hides the ID', async () => {
    const { user, cookie, ip } = await session();

    const response = await uploadAvatar(cookie, ip, imageBytes(), 'image/png');

    expect(response.status).toBe(200);
    expect(response.body.data.profileImage).toBe(
      'https://cdn.test/profiles/avatar.png'
    );
    expect(response.body.data).not.toHaveProperty('profileImagePublicId');

    expect(uploadImage).toHaveBeenCalledTimes(1);
    const [buffer, folder] = vi.mocked(uploadImage).mock.calls[0];
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(folder).toBe('profiles');
    expect((await sharp(buffer).metadata()).format).toBe('png');

    const stored = await User.findById(user._id)
      .select('profileImage profileImagePublicId')
      .lean();
    expect(stored).toMatchObject({
      profileImage: 'https://cdn.test/profiles/avatar.png',
      profileImagePublicId: 'profiles/avatar',
    });
  });

  it('rejects a request without a file', async () => {
    const { cookie, ip } = await session();

    const response = await request(app)
      .post('/api/users/profile-image')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', ip);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'No image provided',
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a non-image MIME type before uploading', async () => {
    const { cookie, ip } = await session();

    const response = await uploadAvatar(
      cookie,
      ip,
      Buffer.from('not an image'),
      'text/plain'
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: IMAGE_VALIDATION_MESSAGE,
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a file larger than the 5MB multer limit', async () => {
    const { cookie, ip } = await session();
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1);

    const response = await uploadAvatar(cookie, ip, oversized, 'image/png');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'The uploaded file is too large. Maximum allowed size is 5MB.',
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects HTML renamed to image/png', async () => {
    const { cookie, ip } = await session();

    const response = await uploadAvatar(
      cookie,
      ip,
      Buffer.from('<html><script>alert(1)</script></html>'),
      'image/png'
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: IMAGE_VALIDATION_MESSAGE,
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects SVG whether it is declared as SVG or disguised as PNG', async () => {
    const { cookie, ip } = await session();
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>'
    );

    for (const contentType of ['image/svg+xml', 'image/png']) {
      const response = await uploadAvatar(cookie, ip, svg, contentType);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        message: IMAGE_VALIDATION_MESSAGE,
      });
    }

    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a truncated/corrupt PNG', async () => {
    const { cookie, ip } = await session();
    const corrupt = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from('not-a-real-png'),
    ]);

    const response = await uploadAvatar(cookie, ip, corrupt, 'image/png');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: IMAGE_VALIDATION_MESSAGE,
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('accepts JPEG, WebP and GIF and re-encodes each format', async () => {
    for (const format of ['jpeg', 'webp', 'gif'] as const) {
      const { cookie, ip } = await session();
      const image = await makeImage(format);

      const response = await uploadAvatar(cookie, ip, image, `image/${format}`);

      expect(response.status).toBe(200);
      const [buffer] = vi.mocked(uploadImage).mock.calls.at(-1)!;
      expect((await sharp(buffer).metadata()).format).toBe(format);
    }
  });

  it('trusts the bytes over a mismatched declared MIME type', async () => {
    const { cookie, ip } = await session();
    const jpeg = await makeImage('jpeg');

    const response = await uploadAvatar(cookie, ip, jpeg, 'image/png');

    expect(response.status).toBe(200);
    const [buffer] = vi.mocked(uploadImage).mock.calls[0];
    expect((await sharp(buffer).metadata()).format).toBe('jpeg');
  });

  it('rejects an image above the pixel cap', async () => {
    const { cookie, ip } = await session();
    const bomb = await makeImage('png', 6000, 5000);

    const response = await uploadAvatar(cookie, ip, bomb, 'image/png');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'Image dimensions are too large',
    });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('deletes the previous public ID when the avatar is replaced', async () => {
    const { user, cookie, ip } = await session();

    vi.mocked(uploadImage).mockResolvedValueOnce({
      url: 'https://cdn.test/profiles/one.png',
      publicId: 'profiles/one',
    });
    const first = await uploadAvatar(cookie, ip, imageBytes(), 'image/png');
    expect(first.status).toBe(200);

    vi.mocked(uploadImage).mockResolvedValueOnce({
      url: 'https://cdn.test/profiles/two.png',
      publicId: 'profiles/two',
    });
    const second = await uploadAvatar(cookie, ip, imageBytes(), 'image/png');

    expect(second.status).toBe(200);
    expect(second.body.data.profileImage).toBe(
      'https://cdn.test/profiles/two.png'
    );
    expect(destroyImage).toHaveBeenCalledWith('profiles/one');
    expect(destroyImage).not.toHaveBeenCalledWith('profiles/two');

    const stored = await User.findById(user._id)
      .select('profileImagePublicId')
      .lean();
    expect(stored?.profileImagePublicId).toBe('profiles/two');
  });

  it('falls back to URL parsing for legacy rows without a public ID', async () => {
    const { user, cookie, ip } = await session();
    const legacyUrl =
      'https://res.cloudinary.com/demo/image/upload/v1234567890/profiles/legacy.png';
    await User.updateOne(
      { _id: user._id },
      { profileImage: legacyUrl }
    );

    const response = await uploadAvatar(cookie, ip, imageBytes(), 'image/png');

    expect(response.status).toBe(200);
    expect(deleteImage).toHaveBeenCalledWith(legacyUrl);
    expect(destroyImage).not.toHaveBeenCalled();
  });

  it('requires authentication', async () => {
    const ip = nextIp();

    const response = await uploadAvatar(
      'token=not-a-session',
      ip,
      imageBytes(),
      'image/png'
    );

    expect(response.status).toBe(401);
    expect(uploadImage).not.toHaveBeenCalled();
  });
});
