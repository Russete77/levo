import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requireRole } from '../../src/http/middleware/auth.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';

function appWith(userId: string | null, role: string | null) {
  const app = express();
  app.use((req, _res, next) => { (req as unknown as { userId: string | null }).userId = userId; next(); });
  app.get('/op', requireRole('operator', async () => role), (_req, res) => { res.json({ ok: true }); });
  app.use(errorMiddleware);
  return app;
}

describe('requireRole', () => {
  it('passes when role matches', async () => {
    const res = await request(appWith('u1', 'operator')).get('/op');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
  it('403 FORBIDDEN_ROLE when role differs', async () => {
    const res = await request(appWith('u1', 'merchant')).get('/op');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });
  it('401 AUTH_REQUIRED when no authenticated user', async () => {
    const res = await request(appWith(null, null)).get('/op');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});
