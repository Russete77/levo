import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { AppError } from '../../src/errors/AppError.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';

describe('errorMiddleware', () => {
  it('maps AppError to its status and code', async () => {
    const app = express();
    app.get('/boom', () => { throw new AppError('AUTH_INVALID_CREDENTIALS', 401, 'bad creds'); });
    app.use(errorMiddleware);
    const res = await request(app).get('/boom');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'bad creds' }
    });
  });
  it('maps unknown errors to 500 without leaking', async () => {
    const app = express();
    app.get('/boom', () => { throw new Error('secret stack detail'); });
    app.use(errorMiddleware);
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Internal error' } });
  });
});
