import { describe, it, expect } from 'vitest';
import { PayOrderRequest, RefundOrderRequest } from '../src/payments.js';

describe('payment DTOs', () => {
  it('PayOrderRequest accepts an empty object (no body needed)', () => {
    expect(PayOrderRequest.safeParse({}).success).toBe(true);
  });
  it('RefundOrderRequest requires a non-empty reason', () => {
    expect(RefundOrderRequest.safeParse({ reason: '' }).success).toBe(false);
    expect(RefundOrderRequest.safeParse({ reason: 'fraude' }).success).toBe(true);
  });
});
