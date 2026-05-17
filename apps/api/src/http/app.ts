import express, { type Express } from 'express';
import { errorMiddleware } from './middleware/error.js';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use(errorMiddleware);
  return app;
}
