import { describe, it, expect, beforeEach } from 'vitest';
import { makeOrdersService, type OrdersDeps } from '../../src/modules/orders/orders.service.js';
import type {
  OrderRow, OrderItemRow, EstablishmentLite, ProductLite, OrdersRepo, AppendEventInput
} from '../../src/modules/orders/orders.repository.js';

export function fakeOrdersDeps(nowIso = '2026-05-18T10:00:00Z'): OrdersDeps & {
  _orders: OrderRow[]; _items: OrderItemRow[]; _events: AppendEventInput[];
  _ests: EstablishmentLite[]; _prods: ProductLite[];
} {
  const orders: OrderRow[] = [];
  const items: OrderItemRow[] = [];
  const events: AppendEventInput[] = [];
  const ests: EstablishmentLite[] = [
    { id: 'est1', owner_user_id: 'merch1', status: 'approved', commission_bps: 800 },
    { id: 'estDraft', owner_user_id: 'merch1', status: 'draft', commission_bps: 900 }
  ];
  const prods: ProductLite[] = [
    { id: 'p1', establishment_id: 'est1', name: 'Pizza', price_cents: 4500, active: true },
    { id: 'p2', establishment_id: 'est1', name: 'Refri', price_cents: 800, active: true },
    { id: 'pInactive', establishment_id: 'est1', name: 'Old', price_cents: 100, active: false }
  ];
  let n = 0;
  const repo: OrdersRepo = {
    getApprovedEstablishment: async (id) => ests.find((e) => e.id === id) ?? null,
    getActiveProduct: async (id) => prods.find((p) => p.id === id) ?? null,
    createOrder: async (o) => {
      const row: OrderRow = {
        id: 'o' + ++n, customer_id: o.customer_id, establishment_id: o.establishment_id,
        flow: o.flow, state: o.state, total_cents: o.total_cents,
        items_total_cents: o.items_total_cents, commission_bps_snapshot: o.commission_bps_snapshot,
        deadline_at: null, deadline_kind: null, canceled_reason: null,
        delivery_code: o.delivery_code, created_at: nowIso
      };
      orders.push(row); return row;
    },
    insertItems: async (its) => {
      for (const it of its) items.push({ id: 'i' + ++n, created_at: nowIso, ...it });
    },
    getOrderById: async (id) => orders.find((o) => o.id === id) ?? null,
    listItems: async (oid) => items.filter((i) => i.order_id === oid),
    listOrdersByCustomer: async (cid) => orders.filter((o) => o.customer_id === cid),
    listOrdersByEstablishmentOwner: async (owner, state) => {
      const ids = ests.filter((e) => e.owner_user_id === owner).map((e) => e.id);
      return orders.filter((o) => o.establishment_id && ids.includes(o.establishment_id)
        && (!state || o.state === state));
    },
    updateOrder: async (id, patch) => {
      const o = orders.find((x) => x.id === id); if (o) Object.assign(o, patch);
    },
    appendEvent: async (e) => { events.push(e); },
    listDueOrders: async (iso) => orders.filter(
      (o) => o.deadline_at != null && new Date(o.deadline_at).getTime() <= new Date(iso).getTime())
  };
  return {
    repo, now: () => new Date(nowIso),
    _orders: orders, _items: items, _events: events, _ests: ests, _prods: prods
  };
}

describe('ordersService — create + read', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  it('creates a verified order with snapshots, totals, commission freeze, code, and goes to PAYMENT_PENDING', async () => {
    const svc = makeOrdersService(deps);
    const o = await svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'p1', qty: 2 }, { productId: 'p2', qty: 1 }]
    });
    expect(o.state).toBe('PAYMENT_PENDING');
    expect(o.itemsTotalCents).toBe(4500 * 2 + 800);
    expect(o.totalCents).toBe(9800);
    expect(o.commissionBpsSnapshot).toBe(800);
    expect(o.deliveryCode).toMatch(/^\d{4}$/);
    expect(o.items.map((i) => [i.name, i.unitPriceCents, i.qty])).toEqual([
      ['Pizza', 4500, 2], ['Refri', 800, 1]
    ]);
    expect(o.deadlineKind).toBe('pix_initial');
    expect(deps._events.map((e) => e.event_type)).toEqual(['order_created', 'payment_pending']);
  });

  it('rejects creation against a non-approved establishment', async () => {
    const svc = makeOrdersService(deps);
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'estDraft', items: [{ productId: 'p1', qty: 1 }]
    })).rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_FOUND' });
  });

  it('rejects a product not active or from another establishment', async () => {
    const svc = makeOrdersService(deps);
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'pInactive', qty: 1 }]
    })).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'nope', qty: 1 }]
    })).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });

  it('getOrder enforces visibility (customer owner, establishment owner, or operator)', async () => {
    const svc = makeOrdersService(deps);
    const o = await svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }]
    });
    expect((await svc.getOrder({ userId: 'cust1', role: 'customer' }, o.id)).id).toBe(o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).id).toBe(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).id).toBe(o.id);
    await expect(svc.getOrder({ userId: 'intruder', role: 'customer' }, o.id))
      .rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
  });

  it('getOrder 404s an unknown order; listMine returns only the caller orders', async () => {
    const svc = makeOrdersService(deps);
    await svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
    await svc.createVerifiedOrder('cust2', { establishmentId: 'est1', items: [{ productId: 'p2', qty: 1 }] });
    await expect(svc.getOrder({ userId: 'cust1', role: 'customer' }, 'missing'))
      .rejects.toMatchObject({ code: 'ORDER_NOT_FOUND' });
    const mine = await svc.listMine('cust1');
    expect(mine.length).toBe(1);
    expect(mine[0].customerId).toBe('cust1');
  });
});

describe('ordersService — customer/merchant transitions', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  async function pendingOrder(svc: ReturnType<typeof makeOrdersService>) {
    return svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
  }

  it('customer cancels from PAYMENT_PENDING with a reason', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.cancelOrder('cust1', o.id, 'mudei de ideia', { ip: null, userAgent: null });
    const after = await svc.getOrder({ userId: 'cust1', role: 'customer' }, o.id);
    expect(after.state).toBe('CANCELED_BY_CUSTOMER');
    expect(after.canceledReason).toBe('mudei de ideia');
  });

  it('cancel rejects a non-owner and a non-cancelable state', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await expect(svc.cancelOrder('intruder', o.id, 'x', { ip: null, userAgent: null }))
      .rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
    await svc.paymentConfirmed(o.id);                 // -> AWAITING_MERCHANT_ACCEPT
    await svc.acceptOrder('merch1', o.id);            // -> MERCHANT_ACCEPTED
    await svc.setPreparing('merch1', o.id);           // -> PREPARING
    await expect(svc.cancelOrder('cust1', o.id, 'tarde demais', { ip: null, userAgent: null }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('merchant accept/reject/preparing enforce establishment ownership', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    await expect(svc.acceptOrder('intruder', o.id)).rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
    await svc.acceptOrder('merch1', o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).state).toBe('MERCHANT_ACCEPTED');
    await svc.setPreparing('merch1', o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).state).toBe('PREPARING');
  });

  it('merchant reject records the reason and audits the transition', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    await svc.rejectOrder('merch1', o.id, 'sem ingredientes');
    const after = await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id);
    expect(after.state).toBe('MERCHANT_REJECTED');
    expect(after.canceledReason).toBe('sem ingredientes');
    expect(deps._events.some((e) => e.event_type === 'merchant_reject')).toBe(true);
  });

  it('listMerchantOrders returns the owner orders filtered by state', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    const all = await svc.listMerchantOrders('merch1');
    expect(all.length).toBe(1);
    const accepted = await svc.listMerchantOrders('merch1', 'MERCHANT_ACCEPTED');
    expect(accepted.length).toBe(0);
  });
});

describe('ordersService — system hooks + expiry', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  async function flowTo(svc: ReturnType<typeof makeOrdersService>, stopAfter: string) {
    const o = await svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
    if (stopAfter === 'PAYMENT_PENDING') return o;
    await svc.paymentConfirmed(o.id);
    if (stopAfter === 'AWAITING_MERCHANT_ACCEPT') return o;
    await svc.acceptOrder('merch1', o.id);
    await svc.setPreparing('merch1', o.id);
    await svc.seekCourier(o.id);
    await svc.courierAssigned(o.id, 'cour1');
    await svc.courierAtPickup(o.id);
    await svc.pickedUp(o.id);
    await svc.inDelivery(o.id);
    await svc.markDelivered(o.id);
    return o;
  }

  it('system hooks drive the verified happy path to DELIVERED with audit', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'DELIVERED');
    const v = await svc.getOrder({ userId: 'op', role: 'operator' }, o.id);
    expect(v.state).toBe('DELIVERED');
    expect(v.deadlineKind).toBe('post_delivery');
    expect(deps._events.filter((e) => e.event_type === 'courier_assigned')[0].payload_json)
      .toEqual({ courierId: 'cour1' });
  });

  it('paymentFailed moves PAYMENT_PENDING -> PAYMENT_FAILED', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    await svc.paymentFailed(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_FAILED');
  });

  it('expireOrder on a due pix_initial deadline fails the payment', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    deps.now = () => new Date('2026-05-18T10:20:00Z');
    await svc.expireOrder(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_FAILED');
  });

  it('expireOrder is a no-op when the deadline is not yet due', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    await svc.expireOrder(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_PENDING');
  });

  it('expireDue processes every order whose deadline has passed', async () => {
    const svc = makeOrdersService(deps);
    const a = await flowTo(svc, 'PAYMENT_PENDING');
    const b = await flowTo(svc, 'AWAITING_MERCHANT_ACCEPT');
    deps.now = () => new Date('2026-05-18T10:30:00Z');
    const res = await svc.expireDue();
    expect(res.processed).toBe(2);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, a.id)).state).toBe('PAYMENT_FAILED');
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, b.id)).state).toBe('MERCHANT_TIMEOUT');
  });
});
