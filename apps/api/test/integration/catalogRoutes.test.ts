import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { catalogRouter } from '../../src/modules/catalog/catalog.routes.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { AppError } from '../../src/errors/AppError.js';

function makeApp(over: Partial<Record<string, unknown>> = {}) {
  const svc = {
    createEstablishment: async () => ({ id: 'e1', name: 'Loja' }),
    listMine: async () => [{ id: 'e1' }],
    submitEstablishment: async () => { throw new AppError('ESTABLISHMENT_NOT_READY', 422, 'not ready'); },
    listCatalog: async () => [{ id: 'e1', name: 'Loja', boostPlan: null }],
    getCatalogEstablishment: async () => ({ establishment: { id: 'e1' }, products: [] }),
    getCatalogProduct: async () => ({ id: 'p1', name: 'Pizza' }),
    listPending: async () => [{ id: 'e1' }],
    approve: async () => {},
    ...over
  } as never;
  const app = express();
  app.use(express.json());
  app.use('/catalog-api', catalogRouter({
    service: svc,
    accessSecret: 'x'.repeat(20),
    lookupRole: async () => 'operator',
    authedUserId: 'owner1'
  }));
  app.use(errorMiddleware);
  return app;
}

describe('catalog routes', () => {
  it('public catalog list needs no token', async () => {
    const res = await request(makeApp()).get('/catalog-api/catalog/establishments');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Loja');
  });

  it('public product detail needs no token', async () => {
    const res = await request(makeApp()).get('/catalog-api/catalog/products/p1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Pizza');
  });

  it('creating an establishment validates the body', async () => {
    const res = await request(makeApp()).post('/catalog-api/establishments').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('creating an establishment with a valid body returns 201', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments').send({ name: 'Loja' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('e1');
  });

  it('submit surfaces ESTABLISHMENT_NOT_READY as 422', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments/e1/submit').send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ESTABLISHMENT_NOT_READY');
  });

  it('operator approve passes through the operator gate', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments/e1/approve').send({});
    expect(res.status).toBe(200);
  });

  it('operator approve is blocked for non-operators', async () => {
    const res = await request(makeApp({ }))
      .post('/catalog-api/establishments/e1/approve')
      .set('x-test-role', 'merchant').send({});
    const app2 = express();
    app2.use(express.json());
    app2.use('/c', catalogRouter({
      service: { approve: async () => {} } as never,
      accessSecret: 'x'.repeat(20),
      lookupRole: async () => 'merchant',
      authedUserId: 'u1'
    }));
    app2.use(errorMiddleware);
    const blocked = await request(app2).post('/c/establishments/e1/approve').send({});
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('FORBIDDEN_ROLE');
    void res;
  });
});
