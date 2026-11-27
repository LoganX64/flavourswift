import { Request, Response, NextFunction } from 'express';
import {
  placeOrderFromCart,
  getCustomerOrders,
  getOrderDetails,
  cancelCustomerOrder,
} from '../services/order.service.js';
import type { CustomerOrderQuery } from '../services/order.service.js';
import { AppError } from '../utils/AppError.js';

export const checkout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const { addressId, deliveryInstructions } = req.body;
    const result = await placeOrderFromCart(
      userId,
      addressId,
      deliveryInstructions
    );
    res.status(result.resumed ? 200 : 201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const fetchCustomerOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const query = (req as any).validatedQuery as CustomerOrderQuery;
    const result = await getCustomerOrders(userId as string, query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const fetchOrderById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const order = await getOrderDetails(userId as string, req.params.id as string);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const result = await cancelCustomerOrder(
      userId as string,
      req.params.id as string
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
