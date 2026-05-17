import type { RequestHandler } from 'express';
import { verifyAccess } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';

export function requireAuth(accessSecret: string): RequestHandler {
  return (req, _res, next) => {
    const h = req.header('authorization');
    if (!h?.startsWith('Bearer ')) {
      return next(new AppError('AUTH_REQUIRED', 401, 'Not authenticated'));
    }
    try {
      const { sub } = verifyAccess(h.slice(7), accessSecret);
      (req as unknown as { userId: string }).userId = sub;
      next();
    } catch {
      next(new AppError('AUTH_REQUIRED', 401, 'Not authenticated'));
    }
  };
}
