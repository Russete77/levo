export const ORDER_STATES = [
  // common (cap. 10.1.1)
  'CREATED', 'PAYMENT_PENDING', 'PAYMENT_FAILED', 'IN_DELIVERY',
  'DELIVERED', 'COMPLETED', 'CANCELED_BY_CUSTOMER', 'DISPUTED', 'REFUNDED',
  // verified (cap. 10.1.2)
  'AWAITING_MERCHANT_ACCEPT', 'MERCHANT_ACCEPTED', 'MERCHANT_REJECTED',
  'MERCHANT_TIMEOUT', 'PREPARING', 'AWAITING_COURIER', 'COURIER_ASSIGNED',
  'COURIER_AT_PICKUP', 'PICKED_UP', 'NO_COURIER_AVAILABLE',
  // freeform (cap. 10.1.3)
  'BROADCASTING', 'NEGOTIATING_VALUE', 'VALUE_AGREED', 'AWAITING_PAYMENT',
  'PURCHASING', 'RECEIPT_PHOTO_PENDING', 'VALUE_OVERFLOW_ALERT', 'RECONCILED'
] as const;

export type OrderState = (typeof ORDER_STATES)[number];

const TERMINAL: ReadonlySet<OrderState> = new Set([
  'COMPLETED', 'CANCELED_BY_CUSTOMER', 'REFUNDED'
]);

// Minimal legal map for subsystem #0. Subsystem #3 extends this.
const ALLOWED: Partial<Record<OrderState, OrderState[]>> = {
  CREATED: ['PAYMENT_PENDING', 'CANCELED_BY_CUSTOMER'],
  PAYMENT_PENDING: ['AWAITING_MERCHANT_ACCEPT', 'BROADCASTING', 'PAYMENT_FAILED'],
  IN_DELIVERY: ['DELIVERED'],
  DELIVERED: ['COMPLETED', 'DISPUTED']
};

export function canTransition(from: OrderState, to: OrderState): boolean {
  if (TERMINAL.has(from)) return false;
  return (ALLOWED[from] ?? []).includes(to);
}
