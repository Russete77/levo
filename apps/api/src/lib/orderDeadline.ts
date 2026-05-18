import type { OrderState } from './orderState.js';
import type { ActorType } from './orderStateMachine.js';

export type DeadlineKind = 'pix_initial' | 'merchant_accept' | 'delivery_confirm' | 'post_delivery';

const MIN = 60 * 1000;

export function isExpired(deadlineAt: string | null, now: Date): boolean {
  if (!deadlineAt) return false;
  return new Date(deadlineAt).getTime() <= now.getTime();
}

// cap. 10.2 — deadline a state carries on entry. Any state not listed clears it.
export function deadlineForState(
  to: OrderState, now: Date
): { deadline_kind: DeadlineKind | null; deadline_at: string | null } {
  if (to === 'PAYMENT_PENDING') {
    return { deadline_kind: 'pix_initial', deadline_at: new Date(now.getTime() + 15 * MIN).toISOString() };
  }
  if (to === 'AWAITING_MERCHANT_ACCEPT') {
    return { deadline_kind: 'merchant_accept', deadline_at: new Date(now.getTime() + 5 * MIN).toISOString() };
  }
  if (to === 'DELIVERED') {
    return { deadline_kind: 'post_delivery', deadline_at: new Date(now.getTime() + 24 * 60 * MIN).toISOString() };
  }
  return { deadline_kind: null, deadline_at: null };
}

// cap. 10.2 — what a fired deadline does. `delivery_confirm` is reserved/forward-defined
// for #6 (no #3 transition sets it); its action is a no-state-change audit alert.
export const EXPIRY_ACTION: Record<DeadlineKind, { event: string; actor: ActorType }> = {
  pix_initial: { event: 'payment_failed', actor: 'system' },
  merchant_accept: { event: 'merchant_timeout', actor: 'system' },
  post_delivery: { event: 'auto_complete', actor: 'system' },
  delivery_confirm: { event: 'delivery_confirm_timeout', actor: 'system' }
};
