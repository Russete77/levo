import { Router, type RequestHandler } from 'express';
import {
  RegisterRequest, VerifyEmailRequest, LoginRequest, RefreshRequest
} from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeAuthService } from './auth.service.js';
import { authRepo } from './auth.repository.js';
import { DevEmailSender } from '../../lib/email.js';
import { requireAuth } from '../../http/middleware/auth.js';
import { authRateLimit } from '../../http/middleware/rateLimit.js';
import { env } from '../../config/env.js';

const validate = (schema: { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: unknown } }): RequestHandler =>
  (req, _res, next) => {
    const r = schema.safeParse(req.body);
    if (!r.success) return next(new AppError('VALIDATION', 400, 'Invalid request body', r.error));
    req.body = r.data;
    next();
  };

export function authRouter(): Router {
  const svc = makeAuthService({
    repo: authRepo,
    email: new DevEmailSender(),
    secrets: { access: env.JWT_ACCESS_SECRET, refresh: env.JWT_REFRESH_SECRET }
  });
  const r = Router();

  r.post('/register', authRateLimit, validate(RegisterRequest), async (req, res, next) => {
    try { await svc.register(req.body.email, req.body.password, req.body.fullName); res.status(201).json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.post('/verify-email', authRateLimit, validate(VerifyEmailRequest), async (req, res, next) => {
    try { await svc.verifyEmail(req.body.email, req.body.code); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.post('/login', authRateLimit, validate(LoginRequest), async (req, res, next) => {
    try { res.json(await svc.login(req.body.email, req.body.password)); }
    catch (e) { next(e); }
  });

  r.post('/refresh', validate(RefreshRequest), async (req, res, next) => {
    try { res.json(await svc.refresh(req.body.refreshToken)); }
    catch (e) { next(e); }
  });

  r.post('/logout', validate(RefreshRequest), async (req, res, next) => {
    try { await svc.logout(req.body.refreshToken); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.get('/me', requireAuth(env.JWT_ACCESS_SECRET), async (req, res, next) => {
    try { res.json(await svc.me((req as unknown as { userId: string }).userId)); }
    catch (e) { next(e); }
  });

  return r;
}
