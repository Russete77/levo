import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { ordersRouter } from '../../src/modules/orders/orders.routes.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { AppError } from '../../src/errors/AppError.js';

function makeApp(over: Record<string, unknown> = {}, role = 'operator', userId = 'u1') {
  const svc = {
    createVerifiedOrder: async () => ({ id: 'o1', state: 'PAYMENT_PENDING', items: [] }),
    listMine: async () => [{ id: 'o1' }],
    getOrder: async () => ({ id: 'o1', state: 'PAYMENT_PENDING' }),
    cancelOrder: async () => {},
    listMerchantOrders: async () => [{ id: 'o1' }],
    acceptOrder: async () => {},
    rejectOrder: async () => {},
    setPreparing: async () => {},
    paymentConfirmed: async () => {},
    expireOrder: async () => {},
    expireDue: async () => ({ processed: 0 }),
    ...over
  } as never;
  const app = express();
  app.use(express.json());
  app.use('/orders-api', ordersRouter({
    service: svc, accessSecret: 'x'.repeat(20),
    lookupRole: async () => role, authedUserId: userId
  }));
  app.use(errorMiddleware);
  return app;
}

describe('orders routes', () => {
  it('POST /orders validates the body', async () => {
    const res = await request(makeApp()).post('/orders-api/orders').send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });
  it('POST /orders with a valid body returns 201', async () => {
    const res = await request(makeApp()).post('/orders-api/orders')
      .send({ establishmentId: '11111111-1111-1111-1111-111111111111',
              items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('o1');
  });
  it('GET /orders/mine returns the caller orders', async () => {
    const res = await request(makeApp()).get('/orders-api/orders/mine');
    expect(res.status).toBe(200);
    expect(res.body[0].id).toBe('o1');
  });
  it('cancel surfaces INVALID_STATE as 409', async () => {
    const app = makeApp({ cancelOrder: async () => { throw new AppError('INVALID_STATE', 409, 'too late'); } });
    const res = await request(app).post('/orders-api/orders/o1/cancel').send({ reason: 'x' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });
  it('operator-only hook passes through the operator gate', async () => {
    const res = await request(makeApp()).post('/orders-api/orders/o1/payment-confirmed').send({});
    expect(res.status).toBe(200);
  });
  it('operator-only hook is blocked for non-operators', async () => {
    const app2 = express();
    app2.use(express.json());
    app2.use('/o', ordersRouter({
      service: { paymentConfirmed: async () => {} } as never,
      accessSecret: 'x'.repeat(20), lookupRole: async () => 'customer', authedUserId: 'u1'
    }));
    app2.use(errorMiddleware);
    const res = await request(app2).post('/o/orders/o1/payment-confirmed').send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });
});
