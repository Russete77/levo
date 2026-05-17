import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requireAuth } from '../../src/http/middleware/auth.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { signAccess } from '../../src/lib/jwt.js';

const SECRET = 'a'.repeat(20);

function app() {
  const a = express();
  a.get('/p', requireAuth(SECRET), (req, res) =>
    res.json({ uid: (req as any).userId }));
  a.use(errorMiddleware);
  return a;
}

describe('requireAuth', () => {
  it('401 without a token', async () => {
    const res = await request(app()).get('/p');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
  it('passes with a valid bearer token', async () => {
    const token = signAccess({ sub: 'user-9' }, SECRET);
    const res = await request(app()).get('/p').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.uid).toBe('user-9');
  });
});
