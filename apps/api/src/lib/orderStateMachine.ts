import type { OrderState } from './orderState.js';
import { AppError } from '../errors/AppError.js';

export type ActorType = 'customer' | 'merchant' | 'courier' | 'system';

interface Edge { from: OrderState; event: string; to: OrderState; actors: ActorType[]; }

// cap. 10.1/10.2/10.3 — canonical verified + common edges. Freeform states
// (BROADCASTING…RECONCILED) intentionally have no edges here; #5 owns them.
const EDGES: ReadonlyArray<Edge> = [
  { from: 'CREATED', event: 'payment_pending', to: 'PAYMENT_PENDING', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'payment_confirmed', to: 'AWAITING_MERCHANT_ACCEPT', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'payment_failed', to: 'PAYMENT_FAILED', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['customer'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_accept', to: 'MERCHANT_ACCEPTED', actors: ['merchant'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_reject', to: 'MERCHANT_REJECTED', actors: ['merchant'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_timeout', to: 'MERCHANT_TIMEOUT', actors: ['system'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['customer'] },
  { from: 'MERCHANT_ACCEPTED', event: 'preparing', to: 'PREPARING', actors: ['merchant'] },
  { from: 'PREPARING', event: 'seek_courier', to: 'AWAITING_COURIER', actors: ['system'] },
  { from: 'AWAITING_COURIER', event: 'courier_assigned', to: 'COURIER_ASSIGNED', actors: ['system'] },
  { from: 'AWAITING_COURIER', event: 'no_courier', to: 'NO_COURIER_AVAILABLE', actors: ['system'] },
  { from: 'COURIER_ASSIGNED', event: 'courier_at_pickup', to: 'COURIER_AT_PICKUP', actors: ['courier'] },
  { from: 'COURIER_AT_PICKUP', event: 'picked_up', to: 'PICKED_UP', actors: ['courier'] },
  { from: 'PICKED_UP', event: 'in_delivery', to: 'IN_DELIVERY', actors: ['courier'] },
  { from: 'IN_DELIVERY', event: 'delivered', to: 'DELIVERED', actors: ['courier'] },
  { from: 'DELIVERED', event: 'auto_complete', to: 'COMPLETED', actors: ['system'] },
  { from: 'DELIVERED', event: 'dispute', to: 'DISPUTED', actors: ['customer'] },
  { from: 'MERCHANT_REJECTED', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'MERCHANT_TIMEOUT', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'NO_COURIER_AVAILABLE', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'CANCELED_BY_CUSTOMER', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'PAYMENT_FAILED', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['system'] },
  { from: 'DISPUTED', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'DISPUTED', event: 'resolve_complete', to: 'COMPLETED', actors: ['system'] }
];

const BY_KEY = new Map<string, Edge>();
const BY_FROM = new Map<OrderState, string[]>();
for (const e of EDGES) {
  BY_KEY.set(`${e.from}|${e.event}`, e);
  const list = BY_FROM.get(e.from) ?? [];
  list.push(e.event);
  BY_FROM.set(e.from, list);
}

export function allowedEvents(from: OrderState): string[] {
  return [...(BY_FROM.get(from) ?? [])];
}

export function canApply(from: OrderState, event: string, actor: ActorType): boolean {
  const edge = BY_KEY.get(`${from}|${event}`);
  return !!edge && edge.actors.includes(actor);
}

export function applyEvent(from: OrderState, event: string, actor: ActorType): OrderState {
  const edge = BY_KEY.get(`${from}|${event}`);
  if (!edge) {
    throw new AppError('INVALID_STATE', 409, `No transition '${event}' from '${from}'`);
  }
  if (!edge.actors.includes(actor)) {
    throw new AppError('FORBIDDEN_TRANSITION', 403, `Actor '${actor}' cannot apply '${event}' from '${from}'`);
  }
  return edge.to;
}
