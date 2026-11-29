import { randomUUID } from 'crypto';
import { Request, Response, NextFunction } from 'express';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

/**
 * Ensures every request has a correlation id. A well-formed inbound
 * `X-Request-Id` is preserved so proxy/edge traces stay linked; otherwise a
 * UUID is generated. The id is echoed on the response for support and logs.
 */
export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const incoming = req.get('x-request-id');
  const id =
    incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();

  (req as any).requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
};
