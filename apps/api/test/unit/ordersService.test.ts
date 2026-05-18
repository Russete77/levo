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
