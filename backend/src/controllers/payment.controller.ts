import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import {
  demoConfirmPayment,
  finalizePayment,
  getCustomerPayment,
  type PaymentOutcome,
} from '../services/payment.service.js';
import { AppError } from '../utils/AppError.js';

/**
 * Constant-time comparison so the webhook secret cannot be guessed by timing.
 */
const secretsMatch = (
  provided: string | undefined,
  expected: string | undefined
): boolean => {
  if (!provided || !expected) return false;

  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) return false;

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
};

export const paymentWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const providedSecret = req.header('x-mock-webhook-secret');
    const expectedSecret = process.env.MOCK_WEBHOOK_SECRET;

    if (!secretsMatch(providedSecret, expectedSecret)) {
      throw new AppError('Invalid webhook secret', 401);
    }

    const { paymentId, status } = req.body;
    const result = await finalizePayment(paymentId, status as PaymentOutcome);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const fetchPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const payment = await getCustomerPayment(userId, req.params.id as string);
    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
};

export const demoConfirm = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) throw new AppError('Authentication required', 401);

    const result = await demoConfirmPayment(
      userId,
      req.params.id as string,
      req.body.outcome as PaymentOutcome
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
