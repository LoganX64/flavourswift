import mongoose from 'mongoose';
import { DemoLock } from '../models/DemoLock.js';
import { AppError } from './AppError.js';
import { supportsTransactions } from './transactions.js';

/**
 * In-process fallback for a standalone development MongoDB, where transactions
 * are unavailable. It only serialises requests inside this process; production
 * uses the transaction path below.
 */
const inProcessLocks = new Map<string, Promise<void>>();

const isDuplicateKey = (error: unknown): boolean =>
  Boolean(error) &&
  typeof error === 'object' &&
  (error as { code?: number }).code === 11000;

/**
 * Create the lock document before the transaction starts. Upserting inside a
 * transaction would make two first-time callers contend on an insert rather
 * than on a plain update, so it is done here once and concurrent duplicate
 * inserts are ignored.
 */
const ensureLockDocument = async (key: string): Promise<void> => {
  try {
    await DemoLock.updateOne(
      { _id: key },
      { $setOnInsert: { version: 0 } },
      { upsert: true }
    );
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
  }
};

const withInProcessLock = async <T>(
  key: string,
  work: () => Promise<T>
): Promise<T> => {
  const previous = inProcessLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const current = previous.then(() => gate);
  inProcessLocks.set(key, current);

  await previous.catch(() => undefined);

  try {
    return await work();
  } finally {
    release();
    if (inProcessLocks.get(key) === current) {
      inProcessLocks.delete(key);
    }
  }
};

/**
 * Run a demo-cap check and its insert atomically for one scope.
 *
 * With a replica set (production and tests) the callback receives a session
 * that is already inside a transaction. The shared lock document is incremented
 * first, so any concurrent cap operation on the same scope hits a write
 * conflict; `session.withTransaction` retries the callback against the
 * committed count (and also handles commit-retry semantics). Without
 * transaction support (standalone dev MongoDB) an in-process lock serialises
 * the same scope and the callback receives `null`.
 *
 * `key` must identify the whole scope whose count is capped, e.g.
 * `categories:<restaurantId>`.
 */
export const withDemoCapLock = async <T>(
  key: string,
  work: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> => {
  await ensureLockDocument(key);

  if (!(await supportsTransactions())) {
    // The in-process mutex is only correct for a single development process.
    // Production must use a replica set so concurrent instances coordinate
    // through the lock document instead of silently exceeding the cap.
    if (process.env.NODE_ENV === 'production') {
      throw new AppError(
        'Demo limits require a MongoDB replica set in production. Configure MongoDB_URL to point at a replica set or mongos.',
        500
      );
    }

    return withInProcessLock(key, () => work(null));
  }

  const session = await mongoose.startSession();

  try {
    let result!: T;

    await session.withTransaction(async () => {
      await DemoLock.updateOne(
        { _id: key },
        { $inc: { version: 1 } },
        { session }
      );
      result = await work(session);
    });

    return result;
  } finally {
    session.endSession();
  }
};
