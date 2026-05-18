import { describe, it, expect } from 'vitest';
import { CreateOrderRequest, CancelOrderRequest, RejectOrderRequest, CourierAssignedRequest } from '../src/orders.js';

describe('order DTOs', () => {
  it('CreateOrderRequest requires establishmentId uuid and >=1 items with positive int qty', () => {
    const ok = CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111',
      items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 2 }]
    });
    expect(ok.success).toBe(true);
    expect(CreateOrderRequest.safeParse({ establishmentId: 'x', items: [] }).success).toBe(false);
    expect(CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111', items: []
    }).success).toBe(false);
    expect(CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111',
      items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 0 }]
    }).success).toBe(false);
  });
  it('CancelOrderRequest / RejectOrderRequest require a non-empty reason', () => {
    expect(CancelOrderRequest.safeParse({ reason: 'mudei de ideia' }).success).toBe(true);
    expect(CancelOrderRequest.safeParse({ reason: '' }).success).toBe(false);
    expect(RejectOrderRequest.safeParse({ reason: 'sem estoque' }).success).toBe(true);
    expect(RejectOrderRequest.safeParse({}).success).toBe(false);
  });
  it('CourierAssignedRequest requires a courierId uuid', () => {
    expect(CourierAssignedRequest.safeParse({ courierId: '33333333-3333-3333-3333-333333333333' }).success).toBe(true);
    expect(CourierAssignedRequest.safeParse({ courierId: 'nope' }).success).toBe(false);
  });
});
