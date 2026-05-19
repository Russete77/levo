import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const email = `ord_${crypto.randomUUID()}@levo.test`;
let orderId: string | null = null;

afterAll(async () => {
  if (orderId) await db.from('orders').delete().eq('id', orderId);
  await db.from('users').delete().eq('email', email);
});

describe('orders flow (e2e against hosted Supabase) — deferred', () => {
  it('register -> create verified order -> payment-confirmed -> accept -> preparing', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email, password: 'password1', fullName: 'Ord' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', email).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();
    await request(app).post('/auth/verify-email').send({ email, code: codeRow!.code });
    const login = await request(app).post('/auth/login').send({ email, password: 'password1' });
    const token = login.body.accessToken as string;

    const { data: est } = await db.from('establishments')
      .select('id').eq('status', 'approved').limit(1).single();
    const { data: prod } = await db.from('products')
      .select('id').eq('establishment_id', est!.id).eq('active', true).limit(1).single();

    const create = await request(app).post('/orders-api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ establishmentId: est!.id, items: [{ productId: prod!.id, qty: 1 }] });
    expect(create.status).toBe(201);
    orderId = create.body.id;
    expect(create.body.state).toBe('PAYMENT_PENDING');

    await db.from('users').update({ role: 'operator' }).eq('id', user!.id);
    const pay = await request(app).post(`/orders-api/orders/${orderId}/payment-confirmed`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(pay.status).toBe(200);

    const accept = await request(app).post(`/orders-api/orders/${orderId}/accept`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(accept.status).toBe(200);
  });
});
