import type { RequestHandler } from 'express';
import crypto from 'node:crypto';

export const requestId: RequestHandler = (req, res, next) => {
  const id = req.header('x-request-id') ?? crypto.randomUUID();
  (req as unknown as { requestId: string }).requestId = id;
  res.setHeader('x-request-id', id);
  next();
};
