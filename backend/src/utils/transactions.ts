import mongoose from 'mongoose';
import { AppError } from './AppError.js';
import { logger } from './logger.js';

let transactionSupport: boolean | undefined;
let fallbackWarned = false;

/**
 * Transactions require a replica set or a mongos router. Local development
 * often uses a standalone `mongod`, which rejects sessions with transactions.
 */
const detectTransactionSupport = async (): Promise<boolean> => {
  if (transactionSupport !== undefined) {
    return transactionSupport;
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connection.asPromise();
  }

  const db = mongoose.connection.db;
  if (!db) {
    transactionSupport = false;
    return transactionSupport;
  }

  const hello = await db.admin().command({ hello: 1 });
  transactionSupport = Boolean(hello.setName || hello.msg === 'isdbgrid');

  return transactionSupport;
};

/**
 * True when the connected MongoDB deployment supports multi-document
 * transactions (a replica set or mongos).
 */
export const supportsTransactions = (): Promise<boolean> =>
  detectTransactionSupport();

/**
 * Opens a transaction when the connected MongoDB deployment supports one.
 *
 * Development-only fallback: a standalone local MongoDB cannot run
 * transactions, so callers receive `null` and must perform best-effort
 * compensating writes or resumable claims. Payment finalisation uses the
 * latter (`finalizationState`) so a crash is repaired by reconciliation.
 * Production never takes this path because order and payment consistency
 * requires atomic writes.
 */
export const startOptionalTransaction = async (): Promise<
  mongoose.ClientSession | null
> => {
  const supported = await detectTransactionSupport();

  if (supported) {
    const session = await mongoose.startSession();
    session.startTransaction();
    return session;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new AppError(
      'Checkout requires a MongoDB replica set in production. Configure MongoDB_URL to point at a replica set or mongos.',
      500
    );
  }

  if (!fallbackWarned) {
    fallbackWarned = true;
    logger.warn(
      'MongoDB transactions unavailable; checkout and payment writes will run without a transaction in development. Use a replica set for production.'
    );
  }

  return null;
};

/** End a session opened by `startOptionalTransaction`, if any. */
export const endOptionalTransaction = (session: mongoose.ClientSession | null) => {
  session?.endSession();
};

/**
 * True for MongoDB errors that mean a concurrent transaction touched the same
 * document (write conflict) or that the driver marked the transaction as
 * transiently retryable. Callers can re-read the committed state instead of
 * surfacing a 500.
 */
export const isTransientTransactionError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;

  const candidate = error as {
    code?: number;
    codeName?: string;
    hasErrorLabel?: (label: string) => boolean;
  };

  return (
    candidate.code === 112 ||
    candidate.codeName === 'WriteConflict' ||
    candidate.hasErrorLabel?.('TransientTransactionError') === true
  );
};
