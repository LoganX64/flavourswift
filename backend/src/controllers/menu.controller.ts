import { Request, Response, NextFunction } from 'express';
import {
  createMenuItem,
  getPublicMenuCatalog,
  getMyMenuItems,
  getMenuItemById,
  updateMenuItem,
  deleteMenuItem,
} from '../services/menu.service.js';
import { AppError } from '../utils/AppError.js';

export const addMenuItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req as any).user?.userId;
    if (!ownerId) throw new AppError('Authentication required', 401);

    const menuItem = await createMenuItem(ownerId, req.body, req.file);
    res.status(201).json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

/**
 * Public global menu catalog with validated filters, pagination and facets.
 */
export const fetchAllMenuItems = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req as any).validatedQuery;
    const data = await getPublicMenuCatalog(query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const fetchMyMenuItems = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req as any).user?.userId;
    if (!ownerId) throw new AppError('Authentication required', 401);

    const menuItems = await getMyMenuItems(ownerId);
    res.status(200).json({ success: true, data: menuItems });
  } catch (error) {
    next(error);
  }
};

export const fetchMenuItemById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const menuItem = await getMenuItemById(req.params.id as string);
    res.status(200).json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

export const updateMenuItemById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req as any).user?.userId;
    if (!ownerId) throw new AppError('Authentication required', 401);

    const menuItem = await updateMenuItem(ownerId, req.params.id as string, req.body, req.file);
    res.status(200).json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

export const deleteMenuItemById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = (req as any).user?.userId;
    if (!ownerId) throw new AppError('Authentication required', 401);

    const result = await deleteMenuItem(ownerId, req.params.id as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
