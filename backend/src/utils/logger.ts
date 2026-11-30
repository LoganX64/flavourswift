type LogLevel = 'debug' | 'info' | 'warn' | 'error';

type LogDestination = LogLevel | 'silent';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACTED = '[REDACTED]';
const MAX_CONTEXT_DEPTH = 4;

/**
 * Keys whose values must never reach the log stream. Matching is
 * case-insensitive and ignores separators, so `set-cookie`, `Set-Cookie`,
 * `resetPasswordToken`, and `x-mock-webhook-secret` all match.
 */
const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'secret',
  'token',
  'cookie',
  'authorization',
  'apikey',
  'jwt',
  'signature',
  'credential',
];

const isSensitiveKey = (key: string): boolean => {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) =>
    normalized.includes(fragment)
  );
};

const redact = (
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>()
): unknown => {
  if (value === null || value === undefined) return value;

  const valueType = typeof value;
  if (
    valueType === 'string' ||
    valueType === 'number' ||
    valueType === 'boolean'
  ) {
    return value;
  }
  if (valueType === 'bigint') return value.toString();
  if (valueType === 'function' || valueType === 'symbol') {
    return '[Unserializable]';
  }

  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }

  if (valueType !== 'object') return String(value);
  if (depth >= MAX_CONTEXT_DEPTH) return '[Truncated]';

  const objectValue = value as object;
  if (seen.has(objectValue)) return '[Circular]';
  seen.add(objectValue);

  if (Array.isArray(value)) {
    return value.map((entry) => redact(entry, depth + 1, seen));
  }

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(
    value as Record<string, unknown>
  )) {
    result[key] = isSensitiveKey(key)
      ? REDACTED
      : redact(entry, depth + 1, seen);
  }
  return result;
};

const resolveLevel = (): LogDestination => {
  const configured = (process.env.LOG_LEVEL ?? '').trim().toLowerCase();

  if (configured === 'silent') return 'silent';
  if (configured in LEVEL_PRIORITY) return configured as LogLevel;

  // Tests stay quiet unless a developer explicitly opts in with LOG_LEVEL.
  if (process.env.NODE_ENV === 'test') return 'silent';

  return process.env.NODE_ENV === 'production' ? 'info' : 'debug';
};

const minimumLevel = resolveLevel();

const shouldWrite = (level: LogLevel): boolean => {
  if (minimumLevel === 'silent') return false;
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[minimumLevel];
};

const normalizeContext = (
  context: unknown
): Record<string, unknown> | undefined => {
  if (context === undefined) return undefined;
  if (context instanceof Error) return { error: redact(context) };
  if (typeof context === 'object' && context !== null) {
    return redact(context) as Record<string, unknown>;
  }
  return { detail: redact(context) };
};

const write = (level: LogLevel, message: string, context?: unknown): void => {
  if (!shouldWrite(level)) return;

  const entry: Record<string, unknown> = {
    ...normalizeContext(context),
    level,
    time: new Date().toISOString(),
    message,
  };

  let line: string;
  try {
    line = JSON.stringify(entry);
  } catch {
    line = JSON.stringify({
      level,
      time: new Date().toISOString(),
      message,
      logError: 'Failed to serialize log context',
    });
  }

  const stream = level === 'warn' || level === 'error' ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
};

/**
 * Minimal structured logger. One JSON object per line with a level, ISO
 * timestamp, message, and redacted context, so Render's log drain and any
 * future aggregator can query/alert on fields instead of parsing ANSI text.
 *
 * `LOG_LEVEL` accepts `debug`, `info`, `warn`, `error`, or `silent`. The
 * default is `debug` in development, `info` in production, and `silent` in
 * tests. Sensitive keys (passwords, tokens, cookies, authorization headers,
 * webhook secrets) are replaced with `[REDACTED]` before serialization.
 */
export const logger = {
  debug: (message: string, context?: unknown): void =>
    write('debug', message, context),
  info: (message: string, context?: unknown): void =>
    write('info', message, context),
  warn: (message: string, context?: unknown): void =>
    write('warn', message, context),
  error: (message: string, context?: unknown): void =>
    write('error', message, context),
};
