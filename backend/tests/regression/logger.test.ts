import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

type LogContext = Record<string, unknown>;
type TestLogger = {
  info: (message: string, context?: unknown) => void;
  warn: (message: string, context?: unknown) => void;
  error: (message: string, context?: unknown) => void;
};

let logger: TestLogger;

const capture = (stream: NodeJS.WriteStream) =>
  vi.spyOn(stream, 'write').mockImplementation(() => true);

const parseLastLine = (spy: ReturnType<typeof capture>): LogContext => {
  const line = String(spy.mock.calls.at(-1)?.[0] ?? '');
  return JSON.parse(line) as LogContext;
};

/**
 * L-1 / L-4 — the runtime logger emits one JSON object per line and redacts
 * sensitive keys. Load it after enabling `LOG_LEVEL` so the test file is not
 * silenced by the test default.
 */
describe('structured logger', () => {
  beforeAll(async () => {
    process.env.LOG_LEVEL = 'debug';
    vi.resetModules();
    ({ logger } = (await import('../../src/utils/logger.js')) as {
      logger: TestLogger;
    });
  });

  afterAll(() => {
    delete process.env.LOG_LEVEL;
  });

  it('writes info as JSON with a timestamp, level, and message', () => {
    const stdout = capture(process.stdout);

    logger.info('user.created', { email: 'user@example.com' });
    const entry = parseLastLine(stdout);

    stdout.mockRestore();

    expect(entry).toMatchObject({
      level: 'info',
      message: 'user.created',
      email: 'user@example.com',
    });
    expect(typeof entry.time).toBe('string');
    expect(Number.isNaN(Date.parse(String(entry.time)))).toBe(false);
  });

  it('redacts sensitive keys at any depth', () => {
    const stdout = capture(process.stdout);

    logger.info('auth.debug', {
      password: 'hunter2',
      nested: {
        authorization: 'Bearer abc',
        cookie: 'token=1',
        safe: 'visible',
      },
    });
    const entry = parseLastLine(stdout);

    stdout.mockRestore();

    expect(entry.password).toBe('[REDACTED]');
    expect(entry.nested).toEqual({
      authorization: '[REDACTED]',
      cookie: '[REDACTED]',
      safe: 'visible',
    });
  });

  it('sends warn and error to stderr and survives circular context', () => {
    const stdout = capture(process.stdout);
    const stderr = capture(process.stderr);

    const circular: Record<string, unknown> = { paymentId: 'abc' };
    circular.self = circular;

    logger.warn('payment.pending', circular);
    const warnEntry = parseLastLine(stderr);

    logger.error('payment.failed', { error: new Error('boom'), circular });
    const errorEntry = parseLastLine(stderr);

    expect(stdout).not.toHaveBeenCalled();

    stdout.mockRestore();
    stderr.mockRestore();

    expect(warnEntry.level).toBe('warn');
    expect(warnEntry.self).toBe('[Circular]');
    expect(errorEntry.level).toBe('error');
    expect(errorEntry.error).toMatchObject({
      name: 'Error',
      message: 'boom',
    });
    expect((errorEntry.circular as LogContext).self).toBe('[Circular]');
  });
});
