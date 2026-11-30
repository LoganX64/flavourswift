import cloudinary from '../config/cloudinary.js';
import { logger } from './logger.js';

export interface UploadedImage {
  /** Public delivery URL to persist and serve to clients. */
  url: string;
  /** Cloudinary public ID used for later updates/deletes. */
  publicId: string;
}

/**
 * Uploads an image buffer to Cloudinary and returns both the secure URL and
 * the public ID. Store the public ID alongside the URL so deletions don't
 * have to be reverse-engineered from the URL.
 */
export const uploadImage = async (
  fileBuffer: Buffer,
  folder: string
): Promise<UploadedImage> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        // Defense in depth: the backend already re-encodes every upload, but
        // Cloudinary is also told to accept only bitmap image formats and to
        // generate a random public ID.
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          logger.error('cloudinary.upload_failed', { folder, error });
          return reject(error);
        }
        if (result) {
          return resolve({ url: result.secure_url, publicId: result.public_id });
        }
        reject(new Error('Upload failed without error message'));
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Deletes an asset by its Cloudinary public ID.
 * Best-effort: failures are logged but never thrown, so cleanup can't break
 * the caller's request.
 */
export const destroyImage = async (publicId: string) => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    logger.error('cloudinary.delete_failed', { publicId, error });
  }
};

/**
 * Legacy fallback: extracts the public ID from a Cloudinary URL and deletes it.
 * Prefer storing and using the public ID directly. Non-Cloudinary URLs are
 * safe no-ops.
 */
export const deleteImage = async (imageUrl: string) => {
  // Cloudinary URLs typically look like:
  // https://res.cloudinary.com/<cloud_name>/image/upload/v1234567890/<folder>/<public_id>.<ext>
  const regex = /\/v\d+\/(.+)\.\w+$/;
  const match = imageUrl.match(regex);
  if (match && match[1]) {
    await destroyImage(match[1]);
  }
};
