import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { authRepo } from '../../src/modules/auth/auth.repository.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const email = `test_${crypto.randomUUID()}@levo.test`;

afterAll(async () => { await authRepo.deleteUserByEmail(email); });

describe('auth flow (e2e against hosted Supabase)', () => {
  it('register -> verify -> login -> /me -> refresh -> logout', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email, password: 'password1', fullName: 'E2E' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', email).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();

    const ver = await request(app).post('/auth/verify-email')
      .send({ email, code: codeRow!.code });
    expect(ver.status).toBe(200);

    const login = await request(app).post('/auth/login')
      .send({ email, password: 'password1' });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();

    const me = await request(app).get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(email);
    expect(me.body.emailVerified).toBe(true);

    const refreshed = await request(app).post('/auth/refresh')
      .send({ refreshToken: login.body.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.refreshToken).not.toBe(login.body.refreshToken);

    const reuse = await request(app).post('/auth/refresh')
      .send({ refreshToken: login.body.refreshToken });
    expect(reuse.status).toBe(401);

    const logout = await request(app).post('/auth/logout')
      .send({ refreshToken: refreshed.body.refreshToken });
    expect(logout.status).toBe(200);
  });
});
