import { Request, Response, NextFunction } from 'express';
import {
  getAllUsers,
  getUserById,
  updateUser,
  updateUserByAdmin,
  deleteUser,
  updateUserProfileImage,
} from '../services/user.service.js';
import { uploadImage } from '../utils/cloudinary.js';
import { AppError } from '../utils/AppError.js';
import { getAuditActorContext } from '../utils/audit.js';

/**
 * GET /users/me — Fetch current user details.
 */
export const fetchMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Unauthorized', 401);

    const user = await getUserById(userId);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /users/me — Update current user profile.
 */
export const updateMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Unauthorized', 401);

    // Security: Prevent users from updating their own role or isActive status
    const { role, isActive, ...safeBody } = req.body;

    const user = await updateUser(userId, safeBody);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /users/profile-image — Upload and set profile image.
 */
export const uploadProfileImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) {
      throw new AppError('Authentication required', 401);
    }

    if (!req.file) {
      throw new AppError('No image provided', 400);
    }

    const { url, publicId } = await uploadImage(req.file.buffer, 'profiles');
    const user = await updateUserProfileImage(userId, url, publicId);

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /users — Fetch a page of users (passwords excluded).
 */
export const fetchAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!(req as any).user) throw new AppError('Authentication required', 401);

    const query = (req as any).validatedQuery as {
      page: number;
      limit: number;
      search?: string;
      role?: 'customer' | 'restaurantOwner' | 'admin';
      isActive?: boolean;
    };

    const data = await getAllUsers(query.page, query.limit, {
      search: query.search,
      role: query.role,
      isActive: query.isActive,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /users/:id — Fetch a single user by ID.
 */
export const fetchUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!(req as any).user) throw new AppError('Authentication required', 401);
    const user = await getUserById(req.params.id as string);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /users/:id — Update a user (whitelisted fields only).
 */
export const updateUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = (req as any).user?.userId;
    if (!actorId) throw new AppError('Authentication required', 401);
    const user = await updateUserByAdmin(
      actorId,
      req.params.id as string,
      req.body,
      getAuditActorContext(req)
    );
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /users/:id — Soft delete (sets isActive = false).
 */
export const deleteUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = (req as any).user?.userId;
    if (!actorId) throw new AppError('Authentication required', 401);
    const currentPassword = (
      req.body as { currentPassword?: string } | undefined
    )?.currentPassword;
    const result = await deleteUser(
      actorId,
      req.params.id as string,
      currentPassword,
      getAuditActorContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
