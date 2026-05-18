import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const ownerEmail = `cat_${crypto.randomUUID()}@levo.test`;
let createdEstId: string | null = null;

afterAll(async () => {
  if (createdEstId) await db.from('establishments').delete().eq('id', createdEstId);
  await db.from('users').delete().eq('email', ownerEmail);
});

describe('catalog flow (e2e against hosted Supabase) — deferred', () => {
  it('register owner -> create establishment -> add 5 products -> submit -> operator approve -> public catalog', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email: ownerEmail, password: 'password1', fullName: 'Owner' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', ownerEmail).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();
    await request(app).post('/auth/verify-email').send({ email: ownerEmail, code: codeRow!.code });
    const login = await request(app).post('/auth/login')
      .send({ email: ownerEmail, password: 'password1' });
    const token = login.body.accessToken as string;

    const create = await request(app).post('/catalog-api/establishments')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'E2E Loja', cnpj: '12.345.678/0001-90', pixKey: 'e2e@pix' });
    expect(create.status).toBe(201);
    createdEstId = create.body.id;

    await request(app).patch(`/catalog-api/establishments/${createdEstId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ photoUrls: ['https://x/a.jpg', 'https://x/b.jpg', 'https://x/c.jpg'] });

    for (let i = 0; i < 5; i++) {
      await request(app).post(`/catalog-api/establishments/${createdEstId}/products`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: `Prod ${i}`, priceCents: 1500 + i });
    }

    const submit = await request(app).post(`/catalog-api/establishments/${createdEstId}/submit`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(submit.status).toBe(200);

    await db.from('users').update({ role: 'operator' }).eq('id', user!.id);
    const approve = await request(app).post(`/catalog-api/establishments/${createdEstId}/approve`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(approve.status).toBe(200);

    const list = await request(app).get('/catalog-api/catalog/establishments');
    expect(list.status).toBe(200);
    expect(list.body.some((e: { id: string }) => e.id === createdEstId)).toBe(true);
  });
});
