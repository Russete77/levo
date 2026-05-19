import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as api from './api.js';
import * as store from './auth-store.js';
import { createOrder, getOrder, listMyOrders, cancelOrder, listMerchantOrders, acceptOrder } from './orders-api.js';

describe('orders-api', () => {
  beforeEach(() => { vi.restoreAllMocks(); vi.spyOn(store, 'getAccess').mockReturnValue('AT'); });

  it('createOrder posts the body with the access token', async () => {
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'o1' });
    await createOrder({ establishmentId: 'e1', items: [{ productId: 'p1', qty: 2 }] });
    expect(spy).toHaveBeenCalledWith('/orders-api/orders',
      { establishmentId: 'e1', items: [{ productId: 'p1', qty: 2 }] }, { accessToken: 'AT' });
  });
  it('getOrder hits the detail endpoint with auth', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue({ id: 'o1' });
    await getOrder('o1');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1', { accessToken: 'AT' });
  });
  it('listMyOrders and listMerchantOrders hit their endpoints', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue([]);
    await listMyOrders();
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/mine', { accessToken: 'AT' });
    await listMerchantOrders('PREPARING');
    expect(spy).toHaveBeenCalledWith('/orders-api/merchant/orders?state=PREPARING', { accessToken: 'AT' });
  });
  it('cancelOrder and acceptOrder post to their action paths', async () => {
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ status: 'ok' });
    await cancelOrder('o1', 'mudei de ideia');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1/cancel', { reason: 'mudei de ideia' }, { accessToken: 'AT' });
    await acceptOrder('o1');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1/accept', {}, { accessToken: 'AT' });
  });
});
