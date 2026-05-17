import { describe, it, expect } from 'vitest';
import { ORDER_STATES, canTransition } from '../../src/lib/orderState.js';

describe('orderState', () => {
  it('includes canonical common, verified and freeform states', () => {
    expect(ORDER_STATES).toContain('CREATED');
    expect(ORDER_STATES).toContain('AWAITING_MERCHANT_ACCEPT');
    expect(ORDER_STATES).toContain('BROADCASTING');
    expect(ORDER_STATES).toContain('COMPLETED');
  });
  it('allows CREATED -> PAYMENT_PENDING', () => {
    expect(canTransition('CREATED', 'PAYMENT_PENDING')).toBe(true);
  });
  it('forbids CREATED -> COMPLETED', () => {
    expect(canTransition('CREATED', 'COMPLETED')).toBe(false);
  });
  it('forbids leaving a terminal state', () => {
    expect(canTransition('COMPLETED', 'IN_DELIVERY')).toBe(false);
  });
});
