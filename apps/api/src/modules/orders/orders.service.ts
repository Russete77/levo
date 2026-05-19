import crypto from 'node:crypto';
import type { OrdersRepo, OrderRow } from './orders.repository.js';
import type { OrderState } from '../../lib/orderState.js';
import { applyEvent, type ActorType } from '../../lib/orderStateMachine.js';
import { deadlineForState, EXPIRY_ACTION, isExpired, type DeadlineKind } from '../../lib/orderDeadline.js';
import { AppError } from '../../errors/AppError.js';
import type { CreateOrderRequest, OrderView } from '@levo/shared';

export interface OrdersDeps {
  repo: OrdersRepo;
  now: () => Date;
}

export interface Caller { userId: string; role: string; }
export interface OrderCtx {
  actorId: string | null;
  triggeredBy: string;
  payload?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

function fourDigitCode(): string {
  return String(crypto.randomInt(0, 10_000)).padStart(4, '0');
}

export function makeOrdersService(deps: OrdersDeps) {
  const { repo, now } = deps;

  async function viewOf(o: OrderRow): Promise<OrderView> {
    const items = await repo.listItems(o.id);
    return {
      id: o.id, customerId: o.customer_id, establishmentId: o.establishment_id,
      flow: o.flow, state: o.state, itemsTotalCents: o.items_total_cents,
      totalCents: o.total_cents, commissionBpsSnapshot: o.commission_bps_snapshot,
      deadlineAt: o.deadline_at, deadlineKind: o.deadline_kind,
      deliveryCode: o.delivery_code, canceledReason: o.canceled_reason,
      createdAt: o.created_at,
      items: items.map((i) => ({
        id: i.id, productId: i.product_id, name: i.name_snapshot,
        unitPriceCents: i.unit_price_cents_snapshot, qty: i.qty
      }))
    };
  }

  async function applyTransition(
    order: OrderRow, event: string, actor: ActorType, ctx: OrderCtx,
    extraPatch: Record<string, unknown> = {}
  ): Promise<OrderState> {
    const from = order.state;
    const to = applyEvent(from, event, actor);
    const dl = deadlineForState(to, now());
    await repo.updateOrder(order.id, {
      state: to, deadline_at: dl.deadline_at, deadline_kind: dl.deadline_kind, ...extraPatch
    });
    await repo.appendEvent({
      order_id: order.id, event_type: event, from_state: from, to_state: to,
      actor_type: actor, actor_id: ctx.actorId, triggered_by: ctx.triggeredBy,
      payload_json: ctx.payload ?? null, ip_address: ctx.ip ?? null,
      user_agent: ctx.userAgent ?? null
    });
    return to;
  }

  async function loadOrder(orderId: string): Promise<OrderRow> {
    const o = await repo.getOrderById(orderId);
    if (!o) throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
    return o;
  }

  async function ownEstablishmentOrThrow(ownerUserId: string, order: OrderRow): Promise<void> {
    if (!order.establishment_id) throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order establishment owner');
    const est = await repo.getApprovedEstablishment(order.establishment_id);
    if (!est || est.owner_user_id !== ownerUserId) {
      throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order establishment owner');
    }
  }

  return {
    async createVerifiedOrder(customerId: string, req: CreateOrderRequest): Promise<OrderView> {
      const est = await repo.getApprovedEstablishment(req.establishmentId);
      if (!est || est.status !== 'approved') {
        throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not available');
      }
      if (req.items.length === 0) throw new AppError('EMPTY_ORDER', 422, 'Order has no items');
      const lines: Array<{ product_id: string; name_snapshot: string; unit_price_cents_snapshot: number; qty: number }> = [];
      let itemsTotal = 0;
      for (const it of req.items) {
        const p = await repo.getActiveProduct(it.productId);
        if (!p || !p.active || p.establishment_id !== req.establishmentId) {
          throw new AppError('PRODUCT_NOT_FOUND', 404, `Product ${it.productId} not available`);
        }
        itemsTotal += p.price_cents * it.qty;
        lines.push({
          product_id: p.id, name_snapshot: p.name,
          unit_price_cents_snapshot: p.price_cents, qty: it.qty
        });
      }
      const order = await repo.createOrder({
        customer_id: customerId, establishment_id: req.establishmentId, flow: 'verified',
        state: 'CREATED', total_cents: itemsTotal, items_total_cents: itemsTotal,
        commission_bps_snapshot: est.commission_bps, delivery_code: fourDigitCode()
      });
      await repo.insertItems(lines.map((l) => ({ order_id: order.id, ...l })));
      await repo.appendEvent({
        order_id: order.id, event_type: 'order_created', from_state: null, to_state: 'CREATED',
        actor_type: 'customer', actor_id: customerId, triggered_by: 'api',
        payload_json: null, ip_address: null, user_agent: null
      });
      await applyTransition(order, 'payment_pending', 'system',
        { actorId: customerId, triggeredBy: 'api' });
      const fresh = await loadOrder(order.id);
      return viewOf(fresh);
    },

    async getOrder(caller: Caller, orderId: string): Promise<OrderView> {
      const o = await loadOrder(orderId);
      if (caller.role === 'operator') return viewOf(o);
      if (o.customer_id === caller.userId) return viewOf(o);
      if (o.establishment_id) {
        const est = await repo.getApprovedEstablishment(o.establishment_id);
        if (est && est.owner_user_id === caller.userId) return viewOf(o);
      }
      throw new AppError('NOT_ORDER_OWNER', 403, 'Not allowed to view this order');
    },

    async listMine(customerId: string): Promise<OrderView[]> {
      const rows = await repo.listOrdersByCustomer(customerId);
      return Promise.all(rows.map((r) => viewOf(r)));
    },

    async cancelOrder(
      customerId: string, orderId: string, reason: string,
      ctx: { ip: string | null; userAgent: string | null }
    ): Promise<void> {
      const o = await loadOrder(orderId);
      if (o.customer_id !== customerId) throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order owner');
      await applyTransition(o, 'cancel', 'customer',
        { actorId: customerId, triggeredBy: 'api', ip: ctx.ip, userAgent: ctx.userAgent },
        { canceled_reason: reason });
    },

    async acceptOrder(ownerUserId: string, orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'merchant_accept', 'merchant', { actorId: ownerUserId, triggeredBy: 'api' });
    },

    async rejectOrder(ownerUserId: string, orderId: string, reason: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'merchant_reject', 'merchant',
        { actorId: ownerUserId, triggeredBy: 'api' }, { canceled_reason: reason });
    },

    async setPreparing(ownerUserId: string, orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'preparing', 'merchant', { actorId: ownerUserId, triggeredBy: 'api' });
    },

    async listMerchantOrders(ownerUserId: string, state?: string): Promise<OrderView[]> {
      const rows = await repo.listOrdersByEstablishmentOwner(ownerUserId, state);
      return Promise.all(rows.map((r) => viewOf(r)));
    },

    _internal: { applyTransition, loadOrder, viewOf }
  };
}
