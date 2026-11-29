import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';

/**
 * Connect Mongoose to the replica set started by `globalSetup`, make sure the
 * unique/partial indexes exist, and isolate tests by wiping documents between
 * them (indexes are kept).
 */
beforeAll(async () => {
  await mongoose.connect(inject('mongoUri'));

  await Promise.all(
    Object.values(mongoose.models).map((model) => model.createIndexes())
  );
});

beforeEach(async () => {
  const db = mongoose.connection.db;
  if (!db) return;

  const collections = await db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
