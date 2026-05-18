import { db } from '../../db/supabase.js';
import type { OrderState } from '../../lib/orderState.js';

export interface OrderRow {
  id: string;
  customer_id: string;
  establishment_id: string | null;
  flow: 'verified' | 'freeform';
  state: OrderState;
  total_cents: number;
  items_total_cents: number;
  commission_bps_snapshot: number | null;
  deadline_at: string | null;
  deadline_kind: string | null;
  canceled_reason: string | null;
  delivery_code: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  name_snapshot: string;
  unit_price_cents_snapshot: number;
  qty: number;
  created_at: string;
}

export interface EstablishmentLite {
  id: string; owner_user_id: string | null; status: string; commission_bps: number;
}
export interface ProductLite {
  id: string; establishment_id: string; name: string; price_cents: number; active: boolean;
}

export interface AppendEventInput {
  order_id: string;
  event_type: string;
  from_state: OrderState | null;
  to_state: OrderState | null;
  actor_type: string;
  actor_id: string | null;
  triggered_by: string;
  payload_json: unknown | null;
  ip_address: string | null;
  user_agent: string | null;
}

const ORDER_COLS =
  'id,customer_id,establishment_id,flow,state,total_cents,items_total_cents,commission_bps_snapshot,deadline_at,deadline_kind,canceled_reason,delivery_code,created_at';
const ITEM_COLS =
  'id,order_id,product_id,name_snapshot,unit_price_cents_snapshot,qty,created_at';

export interface OrdersRepo {
  getApprovedEstablishment(id: string): Promise<EstablishmentLite | null>;
  getActiveProduct(id: string): Promise<ProductLite | null>;
  createOrder(o: {
    customer_id: string; establishment_id: string; flow: 'verified';
    state: OrderState; total_cents: number; items_total_cents: number;
    commission_bps_snapshot: number; delivery_code: string;
  }): Promise<OrderRow>;
  insertItems(items: Array<{
    order_id: string; product_id: string; name_snapshot: string;
    unit_price_cents_snapshot: number; qty: number;
  }>): Promise<void>;
  getOrderById(id: string): Promise<OrderRow | null>;
  listItems(orderId: string): Promise<OrderItemRow[]>;
  listOrdersByCustomer(customerId: string): Promise<OrderRow[]>;
  listOrdersByEstablishmentOwner(ownerUserId: string, state?: string): Promise<OrderRow[]>;
  updateOrder(id: string, patch: Record<string, unknown>): Promise<void>;
  appendEvent(e: AppendEventInput): Promise<void>;
  listDueOrders(nowIso: string): Promise<OrderRow[]>;
}

export const ordersRepo: OrdersRepo = {
  async getApprovedEstablishment(id) {
    const { data } = await db.from('establishments')
      .select('id,owner_user_id,status,commission_bps').eq('id', id).maybeSingle();
    return (data as EstablishmentLite) ?? null;
  },

  async getActiveProduct(id) {
    const { data } = await db.from('products')
      .select('id,establishment_id,name,price_cents,active').eq('id', id).maybeSingle();
    return (data as ProductLite) ?? null;
  },

  async createOrder(o) {
    const { data, error } = await db.from('orders')
      .insert({
        customer_id: o.customer_id, establishment_id: o.establishment_id, flow: o.flow,
        state: o.state, total_cents: o.total_cents, items_total_cents: o.items_total_cents,
        commission_bps_snapshot: o.commission_bps_snapshot, delivery_code: o.delivery_code
      })
      .select(ORDER_COLS).single();
    if (error) throw error;
    return data as OrderRow;
  },

  async insertItems(items) {
    const { error } = await db.from('order_items').insert(items);
    if (error) throw error;
  },

  async getOrderById(id) {
    const { data } = await db.from('orders').select(ORDER_COLS).eq('id', id).maybeSingle();
    return (data as OrderRow) ?? null;
  },

  async listItems(orderId) {
    const { data } = await db.from('order_items').select(ITEM_COLS)
      .eq('order_id', orderId).order('created_at', { ascending: true });
    return (data as OrderItemRow[]) ?? [];
  },

  async listOrdersByCustomer(customerId) {
    const { data } = await db.from('orders').select(ORDER_COLS)
      .eq('customer_id', customerId).order('created_at', { ascending: false });
    return (data as OrderRow[]) ?? [];
  },

  async listOrdersByEstablishmentOwner(ownerUserId, state) {
    const { data: ests } = await db.from('establishments')
      .select('id').eq('owner_user_id', ownerUserId);
    const ids = ((ests as { id: string }[]) ?? []).map((e) => e.id);
    if (ids.length === 0) return [];
    let q = db.from('orders').select(ORDER_COLS).in('establishment_id', ids);
    if (state) q = q.eq('state', state);
    const { data } = await q.order('created_at', { ascending: false });
    return (data as OrderRow[]) ?? [];
  },

  async updateOrder(id, patch) {
    const { error } = await db.from('orders')
      .update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async appendEvent(e) {
    const { error } = await db.from('order_events').insert({
      order_id: e.order_id, event_type: e.event_type, from_state: e.from_state,
      to_state: e.to_state, actor_type: e.actor_type, actor_id: e.actor_id,
      triggered_by: e.triggered_by, payload_json: e.payload_json,
      ip_address: e.ip_address, user_agent: e.user_agent
    });
    if (error) throw error;
  },

  async listDueOrders(nowIso) {
    const { data } = await db.from('orders').select(ORDER_COLS)
      .not('deadline_at', 'is', null).lte('deadline_at', nowIso);
    return (data as OrderRow[]) ?? [];
  }
};
