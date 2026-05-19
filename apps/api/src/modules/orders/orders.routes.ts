import { Router, type RequestHandler } from 'express';
import { CreateOrderRequest, CancelOrderRequest, RejectOrderRequest, CourierAssignedRequest } from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeOrdersService } from './orders.service.js';
import { ordersRepo } from './orders.repository.js';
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

export interface OrdersRouterOpts {
  service: ReturnType<typeof makeOrdersService>;
  accessSecret: string;
  lookupRole: (userId: string) => Promise<string | null>;
  authedUserId?: string;
}

export function ordersRouter(opts?: Partial<OrdersRouterOpts>): Router {
  const service = opts?.service ?? makeOrdersService({ repo: ordersRepo, now: () => new Date() });
  const accessSecret = opts?.accessSecret ?? env.JWT_ACCESS_SECRET;
  // Role lookup: injected in tests; in prod resolve via catalogRepo.getUserRole
  // (same source #2 uses for the operator gate). Single binding, no dead code.
  const resolveRole: (userId: string) => Promise<string | null> =
    opts?.lookupRole ?? (async (userId: string) => {
      const { catalogRepo } = await import('../catalog/catalog.repository.js');
      return catalogRepo.getUserRole(userId);
    });
  const auth: RequestHandler = opts?.authedUserId
    ? (req, _res, next) => { (req as unknown as { userId: string }).userId = opts.authedUserId!; next(); }
    : requireAuth(accessSecret);
  const operator = requireRole('operator', resolveRole);

  const r = Router();

  // ---- Customer ----
  r.post('/orders', auth, validate(CreateOrderRequest), async (req, res, next) => {
    try { res.status(201).json(await service.createVerifiedOrder(uid(req), req.body)); }
    catch (e) { next(e); }
  });
  r.get('/orders/mine', auth, async (req, res, next) => {
    try { res.json(await service.listMine(uid(req))); }
    catch (e) { next(e); }
  });
  r.get('/orders/:id', auth, async (req, res, next) => {
    try {
      const role = await resolveRole(uid(req)) ?? 'customer';
      res.json(await service.getOrder({ userId: uid(req), role }, req.params.id as string));
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/cancel', auth, validate(CancelOrderRequest), async (req, res, next) => {
    try {
      await service.cancelOrder(uid(req), req.params.id as string, req.body.reason,
        { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null });
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });

  // ---- Merchant ----
  r.get('/merchant/orders', auth, async (req, res, next) => {
    try {
      const state = typeof req.query.state === 'string' ? req.query.state : undefined;
      res.json(await service.listMerchantOrders(uid(req), state));
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/accept', auth, async (req, res, next) => {
    try { await service.acceptOrder(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/reject', auth, validate(RejectOrderRequest), async (req, res, next) => {
    try { await service.rejectOrder(uid(req), req.params.id as string, req.body.reason); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/preparing', auth, async (req, res, next) => {
    try { await service.setPreparing(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  // ---- System / operator (stand-in for #4/#6/#10) ----
  const op: RequestHandler[] = [auth, operator];
  r.post('/orders/:id/payment-confirmed', ...op, async (req, res, next) => {
    try { await service.paymentConfirmed(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/payment-failed', ...op, async (req, res, next) => {
    try { await service.paymentFailed(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/seek-courier', ...op, async (req, res, next) => {
    try { await service.seekCourier(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/courier-assigned', ...op, validate(CourierAssignedRequest), async (req, res, next) => {
    try { await service.courierAssigned(req.params.id as string, req.body.courierId); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/courier-at-pickup', ...op, async (req, res, next) => {
    try { await service.courierAtPickup(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/picked-up', ...op, async (req, res, next) => {
    try { await service.pickedUp(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/in-delivery', ...op, async (req, res, next) => {
    try { await service.inDelivery(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/delivered', ...op, async (req, res, next) => {
    try { await service.markDelivered(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/expire', ...op, async (req, res, next) => {
    try { await service.expireOrder(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/expire-due', ...op, async (_req, res, next) => {
    try { res.json(await service.expireDue()); }
    catch (e) { next(e); }
  });

  return r;
}
