import express, { type Express, type RequestHandler } from 'express';
import { errorMiddleware } from './middleware/error.js';
import { requestId } from './middleware/requestId.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { catalogRouter } from '../modules/catalog/catalog.routes.js';
import { ordersRouter } from '../modules/orders/orders.routes.js';
import { env } from '../config/env.js';

const cors: RequestHandler = (req, res, next) => {
  const origin = env.WEB_ORIGIN ?? 'http://localhost:5173';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
  next();
};

export function createApp(): Express {
  const app = express();
  app.use(requestId);
  app.use(cors);
  app.use(express.json());
  app.get('/health', (_req, res) => { res.status(200).json({ status: 'ok' }); });
  app.use('/auth', authRouter());
  app.use('/catalog-api', catalogRouter());
  app.use('/orders-api', ordersRouter());
  app.use(errorMiddleware);
  return app;
}
