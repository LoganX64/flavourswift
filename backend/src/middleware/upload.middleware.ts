import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.js';
import {
  IMAGE_VALIDATION_MESSAGE,
  normalizeImage,
} from '../utils/image-validation.js';

const storage = multer.memoryStorage();

/**
 * Cheap pre-filter on the declared multipart type. This is only a fast reject:
 * the authoritative check is `validateImageUpload`, which inspects the bytes.
 */
const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB file size limit
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_UPLOAD_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      cb(null, true);
    } else {
      cb(new AppError(IMAGE_VALIDATION_MESSAGE, 400) as any);
    }
  },
});

/**
 * Runs after multer and before the controller. The real format is derived from
 * the bytes, unsupported/corrupt files and decompression bombs are rejected,
 * and the buffer is re-encoded so metadata or polyglot payloads never reach
 * Cloudinary.
 */
export const validateImageUpload = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file) {
      // Let the controller return its own "No image provided" response.
      next();
      return;
    }

    const normalized = await normalizeImage(req.file.buffer);
    req.file.buffer = normalized.buffer;
    req.file.mimetype = normalized.mimetype;
    next();
  } catch (error) {
    next(error);
  }
};
