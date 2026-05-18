import { describe, it, expect } from 'vitest';
import { allowedEvents, canApply, applyEvent } from '../../src/lib/orderStateMachine.js';
import { AppError } from '../../src/errors/AppError.js';

describe('orderStateMachine', () => {
  it('CREATED --payment_pending(system)--> PAYMENT_PENDING', () => {
    expect(applyEvent('CREATED', 'payment_pending', 'system')).toBe('PAYMENT_PENDING');
  });
  it('PAYMENT_PENDING --payment_confirmed(system)--> AWAITING_MERCHANT_ACCEPT', () => {
    expect(applyEvent('PAYMENT_PENDING', 'payment_confirmed', 'system')).toBe('AWAITING_MERCHANT_ACCEPT');
  });
  it('AWAITING_MERCHANT_ACCEPT --merchant_accept(merchant)--> MERCHANT_ACCEPTED', () => {
    expect(applyEvent('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'merchant')).toBe('MERCHANT_ACCEPTED');
  });
  it('customer may cancel from PAYMENT_PENDING and AWAITING_MERCHANT_ACCEPT', () => {
    expect(applyEvent('PAYMENT_PENDING', 'cancel', 'customer')).toBe('CANCELED_BY_CUSTOMER');
    expect(applyEvent('AWAITING_MERCHANT_ACCEPT', 'cancel', 'customer')).toBe('CANCELED_BY_CUSTOMER');
  });
  it('full happy verified path to COMPLETED', () => {
    let s = applyEvent('CREATED', 'payment_pending', 'system');
    s = applyEvent(s, 'payment_confirmed', 'system');
    s = applyEvent(s, 'merchant_accept', 'merchant');
    s = applyEvent(s, 'preparing', 'merchant');
    s = applyEvent(s, 'seek_courier', 'system');
    s = applyEvent(s, 'courier_assigned', 'system');
    s = applyEvent(s, 'courier_at_pickup', 'courier');
    s = applyEvent(s, 'picked_up', 'courier');
    s = applyEvent(s, 'in_delivery', 'courier');
    s = applyEvent(s, 'delivered', 'courier');
    s = applyEvent(s, 'auto_complete', 'system');
    expect(s).toBe('COMPLETED');
  });
  it('unknown event from a state throws INVALID_STATE (409)', () => {
    try { applyEvent('CREATED', 'merchant_accept', 'merchant'); throw new Error('should have thrown'); }
    catch (e) { expect(e).toBeInstanceOf(AppError); expect((e as AppError).code).toBe('INVALID_STATE'); expect((e as AppError).status).toBe(409); }
  });
  it('wrong actor for a valid edge throws FORBIDDEN_TRANSITION (403)', () => {
    try { applyEvent('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'customer'); throw new Error('should have thrown'); }
    catch (e) { expect(e).toBeInstanceOf(AppError); expect((e as AppError).code).toBe('FORBIDDEN_TRANSITION'); expect((e as AppError).status).toBe(403); }
  });
  it('canApply mirrors applyEvent without throwing', () => {
    expect(canApply('CREATED', 'payment_pending', 'system')).toBe(true);
    expect(canApply('CREATED', 'merchant_accept', 'merchant')).toBe(false);
    expect(canApply('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'customer')).toBe(false);
  });
  it('allowedEvents lists outgoing events for a state', () => {
    expect(allowedEvents('AWAITING_MERCHANT_ACCEPT').sort())
      .toEqual(['cancel', 'merchant_accept', 'merchant_reject', 'merchant_timeout'].sort());
  });
  it('freeform states have no #3 edges', () => {
    expect(allowedEvents('BROADCASTING')).toEqual([]);
    expect(canApply('BROADCASTING', 'anything', 'system')).toBe(false);
  });
});
