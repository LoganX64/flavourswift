import { Request, Response, NextFunction } from 'express';
import {
  getAdminRestaurants,
  getAdminOrders,
  getAdminStats,
  approveRestaurant,
  rejectRestaurant,
  deactivateRestaurant,
} from '../services/admin.service.js';
import { getAuditLogs } from '../services/audit.service.js';
import type {
  AdminOrderFilters,
  AdminRestaurantFilters,
  AdminStatsRange,
} from '../services/admin.service.js';
import type { AuditLogFilters } from '../services/audit.service.js';
import { updateUserRoleByAdmin } from '../services/user.service.js';
import type { AdminUserRoleInput } from '../services/user.service.js';
import { getAuditActorContext } from '../utils/audit.js';
import { AppError } from '../utils/AppError.js';

export const fetchAdminRestaurants = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req as any).validatedQuery as {
      page: number;
      limit: number;
      isApproved?: boolean;
      isActive?: boolean;
      search?: string;
    };

    const filters: AdminRestaurantFilters = {
      isApproved: query.isApproved,
      isActive: query.isActive,
      search: query.search,
    };

    const data = await getAdminRestaurants(query.page, query.limit, filters);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const fetchAdminOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req as any).validatedQuery as AdminOrderFilters;

    const data = await getAdminOrders({
      page: query.page,
      limit: query.limit,
      status: query.status,
      restaurantId: query.restaurantId,
      search: query.search,
      from: query.from,
      to: query.to,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const fetchAdminStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req as any).validatedQuery as { range: AdminStatsRange };
    const data = await getAdminStats(query.range);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const approveAdminRestaurant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await approveRestaurant(
      req.params.id as string,
      getAuditActorContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const rejectAdminRestaurant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await rejectRestaurant(
      req.params.id as string,
      getAuditActorContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const deactivateAdminRestaurant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await deactivateRestaurant(
      req.params.id as string,
      getAuditActorContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const fetchAdminAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req as any).validatedQuery as AuditLogFilters;
    const data = await getAuditLogs({
      page: query.page,
      limit: query.limit,
      action: query.action,
      targetType: query.targetType,
      targetId: query.targetId,
      actorId: query.actorId,
      outcome: query.outcome,
      from: query.from,
      to: query.to,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /admin/users/:id/role — grant or revoke the admin role.
 * Requires the acting admin's own password (re-authentication) and rejects
 * self-changes, so a stolen session alone cannot escalate privileges.
 */
export const updateAdminUserRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = (req as any).user?.userId;
    if (!actorId) throw new AppError('Authentication required', 401);

    const user = await updateUserRoleByAdmin(
      actorId,
      req.params.id as string,
      req.body as AdminUserRoleInput,
      getAuditActorContext(req)
    );

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};
