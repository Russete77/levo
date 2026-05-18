import { Router, type RequestHandler } from 'express';
import {
  CreateEstablishmentRequest, UpdateEstablishmentRequest, CreateProductRequest,
  UpdateProductRequest, SetHoursRequest, PauseRequest, BoostRequest, RejectRequest
} from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeCatalogService } from './catalog.service.js';
import { catalogRepo } from './catalog.repository.js';
import { requireAuth, requireRole } from '../../http/middleware/auth.js';
import { env } from '../../config/env.js';

const validate = (
  schema: { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: unknown } }
): RequestHandler => (req, _res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return next(new AppError('VALIDATION', 400, 'Invalid request body', r.error));
  req.body = r.data;
  next();
};

const uid = (req: unknown): string => (req as { userId: string }).userId;

export interface CatalogRouterOpts {
  service: ReturnType<typeof makeCatalogService>;
  accessSecret: string;
  lookupRole: (userId: string) => Promise<string | null>;
  /** Test-only: when set, replaces requireAuth so a fake userId is injected. */
  authedUserId?: string;
}

export function catalogRouter(opts?: Partial<CatalogRouterOpts>): Router {
  const service = opts?.service ?? makeCatalogService({ repo: catalogRepo, now: () => new Date() });
  const accessSecret = opts?.accessSecret ?? env.JWT_ACCESS_SECRET;
  const lookupRole = opts?.lookupRole ?? ((id: string) => catalogRepo.getUserRole(id));
  const auth: RequestHandler = opts?.authedUserId
    ? (req, _res, next) => { (req as unknown as { userId: string }).userId = opts.authedUserId!; next(); }
    : requireAuth(accessSecret);
  const operator = requireRole('operator', lookupRole);

  const r = Router();

  // ---- Public catalog (no auth) ----
  r.get('/catalog/establishments', async (req, res, next) => {
    try {
      res.json(await service.listCatalog({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        openNow: req.query.openNow === 'true'
      }));
    } catch (e) { next(e); }
  });
  r.get('/catalog/establishments/:id', async (req, res, next) => {
    try { res.json(await service.getCatalogEstablishment(req.params.id as string)); }
    catch (e) { next(e); }
  });
  r.get('/catalog/products/:pid', async (req, res, next) => {
    try { res.json(await service.getCatalogProduct(req.params.pid as string)); }
    catch (e) { next(e); }
  });

  // ---- Merchant (auth + ownership in service) ----
  r.post('/establishments', auth, validate(CreateEstablishmentRequest), async (req, res, next) => {
    try { res.status(201).json(await service.createEstablishment(uid(req), req.body)); }
    catch (e) { next(e); }
  });
  r.get('/establishments/mine', auth, async (req, res, next) => {
    try { res.json(await service.listMine(uid(req))); }
    catch (e) { next(e); }
  });
  r.patch('/establishments/:id', auth, validate(UpdateEstablishmentRequest), async (req, res, next) => {
    try { await service.updateEstablishment(uid(req), req.params.id as string, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/submit', auth, async (req, res, next) => {
    try { await service.submitEstablishment(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/pause', auth, validate(PauseRequest), async (req, res, next) => {
    try { await service.pause(uid(req), req.params.id as string, req.body.minutes); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.put('/establishments/:id/hours', auth, validate(SetHoursRequest), async (req, res, next) => {
    try { await service.setHours(uid(req), req.params.id as string, req.body.hours); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/hours-put', auth, validate(SetHoursRequest), async (req, res, next) => {
    try { await service.setHours(uid(req), req.params.id as string, req.body.hours); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/boost', auth, validate(BoostRequest), async (req, res, next) => {
    try { await service.requestBoost(uid(req), req.params.id as string, req.body.plan); res.status(201).json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.delete('/establishments/:id/boost', auth, async (req, res, next) => {
    try { await service.cancelBoost(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/products', auth, validate(CreateProductRequest), async (req, res, next) => {
    try { res.status(201).json(await service.addProduct(uid(req), req.params.id as string, req.body)); }
    catch (e) { next(e); }
  });
  r.patch('/establishments/:id/products/:pid', auth, validate(UpdateProductRequest), async (req, res, next) => {
    try { await service.updateProduct(uid(req), req.params.id as string, req.params.pid as string, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/products/:pid/update', auth, validate(UpdateProductRequest), async (req, res, next) => {
    try { await service.updateProduct(uid(req), req.params.id as string, req.params.pid as string, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.delete('/establishments/:id/products/:pid', auth, async (req, res, next) => {
    try { await service.removeProduct(uid(req), req.params.id as string, req.params.pid as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  // ---- Operator (auth + role) ----
  r.get('/operator/establishments', auth, operator, async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
      res.json(await service.listPending(status));
    } catch (e) { next(e); }
  });
  r.post('/establishments/:id/approve', auth, operator, async (req, res, next) => {
    try { await service.approve(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/reject', auth, operator, validate(RejectRequest), async (req, res, next) => {
    try { await service.reject(req.params.id as string, req.body.reason); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  return r;
}
