import { describe, it, expect } from 'vitest';
import { isExpired, deadlineForState, EXPIRY_ACTION } from '../../src/lib/orderDeadline.js';

const at = (iso: string) => new Date(iso);

describe('isExpired', () => {
  it('null deadline is never expired', () => {
    expect(isExpired(null, at('2026-05-18T10:00:00Z'))).toBe(false);
  });
  it('future deadline not expired; exactly-now and past are expired', () => {
    expect(isExpired('2026-05-18T10:01:00Z', at('2026-05-18T10:00:00Z'))).toBe(false);
    expect(isExpired('2026-05-18T10:00:00Z', at('2026-05-18T10:00:00Z'))).toBe(true);
    expect(isExpired('2026-05-18T09:59:00Z', at('2026-05-18T10:00:00Z'))).toBe(true);
  });
});

describe('deadlineForState', () => {
  const now = at('2026-05-18T10:00:00Z');
  it('PAYMENT_PENDING -> pix_initial +15min', () => {
    expect(deadlineForState('PAYMENT_PENDING', now)).toEqual({
      deadline_kind: 'pix_initial', deadline_at: '2026-05-18T10:15:00.000Z'
    });
  });
  it('AWAITING_MERCHANT_ACCEPT -> merchant_accept +5min', () => {
    expect(deadlineForState('AWAITING_MERCHANT_ACCEPT', now)).toEqual({
      deadline_kind: 'merchant_accept', deadline_at: '2026-05-18T10:05:00.000Z'
    });
  });
  it('DELIVERED -> post_delivery +24h', () => {
    expect(deadlineForState('DELIVERED', now)).toEqual({
      deadline_kind: 'post_delivery', deadline_at: '2026-05-19T10:00:00.000Z'
    });
  });
  it('any other state clears the deadline', () => {
    expect(deadlineForState('PREPARING', now)).toEqual({ deadline_kind: null, deadline_at: null });
    expect(deadlineForState('COMPLETED', now)).toEqual({ deadline_kind: null, deadline_at: null });
  });
});

describe('EXPIRY_ACTION', () => {
  it('maps all four deadline kinds to a system event', () => {
    expect(EXPIRY_ACTION.pix_initial).toEqual({ event: 'payment_failed', actor: 'system' });
    expect(EXPIRY_ACTION.merchant_accept).toEqual({ event: 'merchant_timeout', actor: 'system' });
    expect(EXPIRY_ACTION.post_delivery).toEqual({ event: 'auto_complete', actor: 'system' });
    expect(EXPIRY_ACTION.delivery_confirm).toEqual({ event: 'delivery_confirm_timeout', actor: 'system' });
  });
});
