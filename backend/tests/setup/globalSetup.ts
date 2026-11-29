import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

interface GlobalSetupContext {
  provide: (key: string, value: string) => void;
}

/**
 * Prefer a locally installed `mongod` over downloading a MongoDB binary.
 * `mongodb-memory-server` still creates its own temporary replica set (own
 * port + dbpath), so this never touches the developer's real databases.
 *
 * Override with `MONGOMS_SYSTEM_BINARY=/path/to/mongod` when `mongod` is not on
 * PATH; when nothing is found, the package falls back to its cached/downloaded
 * binary.
 */
const findSystemBinary = (): string | undefined => {
  const fromEnv = process.env.MONGOMS_SYSTEM_BINARY;
  if (fromEnv && existsSync(fromEnv)) {
    return fromEnv;
  }

  try {
    const command = process.platform === 'win32' ? 'where.exe' : 'which';
    const output = execFileSync(command, ['mongod'], { encoding: 'utf8' }).trim();
    const firstMatch = output.split(/\r?\n/)[0]?.trim();
    return firstMatch && existsSync(firstMatch) ? firstMatch : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Start one in-memory MongoDB replica set for the whole run. A replica set is
 * required because checkout and payment finalisation use transactions.
 */
export default async function setup({ provide }: GlobalSetupContext) {
  const systemBinary = findSystemBinary();

  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    ...(systemBinary ? { binary: { systemBinary } } : {}),
  });

  provide('mongoUri', replSet.getUri());

  return async () => {
    await replSet.stop();
  };
}
