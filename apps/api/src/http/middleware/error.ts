import type { ErrorRequestHandler } from 'express';
import { AppError } from '../../errors/AppError.js';

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) }
    });
    return;
  }
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal error' } });
};
