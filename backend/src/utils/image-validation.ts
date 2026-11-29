import sharp from 'sharp';
import type { Metadata } from 'sharp';
import { AppError } from './AppError.js';

/** Formats Cloudinary is allowed to receive after validation. */
export const ALLOWED_IMAGE_FORMATS = ['jpeg', 'png', 'webp', 'gif'] as const;

export type AllowedImageFormat = (typeof ALLOWED_IMAGE_FORMATS)[number];

const FORMAT_MIME: Record<AllowedImageFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

/**
 * Upper bound on decoded pixels (width × height × frames). This is the
 * decompression-bomb guard; a 5MB compressed file can otherwise expand into
 * hundreds of megabytes of pixel data.
 */
export const MAX_IMAGE_PIXELS = 25_000_000;

export const IMAGE_VALIDATION_MESSAGE =
  'Invalid image file. Only JPEG, PNG, WebP or GIF images are allowed!';

const isAllowedFormat = (format: string | undefined): format is AllowedImageFormat =>
  !!format && (ALLOWED_IMAGE_FORMATS as readonly string[]).includes(format);

export interface NormalizedImage {
  buffer: Buffer;
  mimetype: string;
  format: AllowedImageFormat;
}

/**
 * Establish the real content type from the bytes (not the client-supplied
 * multipart header), reject unsupported formats and decompression bombs, then
 * re-encode the image.
 *
 * Re-encoding strips EXIF/metadata and any payload appended to a polyglot
 * file, so Cloudinary only ever receives a clean, fully decoded image. SVG is
 * deliberately rejected: it is an active document format, not a bitmap.
 */
export const normalizeImage = async (input: Buffer): Promise<NormalizedImage> => {
  let metadata: Metadata;

  try {
    // `metadata()` reads the header only; the pixel limit is enforced below
    // and again by the processing pipeline.
    metadata = await sharp(input).metadata();
  } catch {
    throw new AppError(IMAGE_VALIDATION_MESSAGE, 400);
  }

  const format = metadata.format;
  if (!isAllowedFormat(format)) {
    throw new AppError(IMAGE_VALIDATION_MESSAGE, 400);
  }

  if (!metadata.width || !metadata.height) {
    throw new AppError(IMAGE_VALIDATION_MESSAGE, 400);
  }

  const frames = format === 'gif' ? Math.max(metadata.pages ?? 1, 1) : 1;
  if (metadata.width * metadata.height * frames > MAX_IMAGE_PIXELS) {
    throw new AppError('Image dimensions are too large', 400);
  }

  try {
    const pipeline = sharp(input, {
      animated: format === 'gif',
      limitInputPixels: MAX_IMAGE_PIXELS,
    });

    const buffer =
      format === 'jpeg'
        ? // Auto-orient from EXIF before the metadata is stripped.
          await pipeline.rotate().jpeg({ quality: 90 }).toBuffer()
        : format === 'png'
          ? await pipeline.png({ compressionLevel: 6 }).toBuffer()
          : format === 'webp'
            ? await pipeline.webp({ quality: 90 }).toBuffer()
            : await pipeline.gif().toBuffer();

    return { buffer, mimetype: FORMAT_MIME[format], format };
  } catch {
    throw new AppError(IMAGE_VALIDATION_MESSAGE, 400);
  }
};
