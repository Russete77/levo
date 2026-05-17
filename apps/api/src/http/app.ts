import express, { type Express } from 'express';
import { errorMiddleware } from './middleware/error.js';
import { requestId } from './middleware/requestId.js';
import { authRouter } from '../modules/auth/auth.routes.js';

export function createApp(): Express {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.get('/health', (_req, res) => { res.status(200).json({ status: 'ok' }); });
  app.use('/auth', authRouter());
  app.use(errorMiddleware);
  return app;
}
