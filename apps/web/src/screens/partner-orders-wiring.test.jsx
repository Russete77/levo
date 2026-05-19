import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as orders from '../lib/orders-api.js';
import { ScreenPartnerOrders, ScreenPartnerOrder } from './Partner.jsx';

describe('ScreenPartnerOrders wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('lists merchant orders from the API', async () => {
    vi.spyOn(orders, 'listMerchantOrders').mockResolvedValue([
      { id: 'o1', state: 'AWAITING_MERCHANT_ACCEPT', totalCents: 9800 }
    ]);
    render(<ScreenPartnerOrders onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('partnerorders-loaded')).toBeTruthy());
  });

  it('does not crash when the API fails', async () => {
    vi.spyOn(orders, 'listMerchantOrders').mockRejectedValue(new Error('offline'));
    render(<ScreenPartnerOrders onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('partnerorders-loaded')).toBeTruthy());
  });
});

describe('ScreenPartnerOrder wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('accept calls the API then advances', async () => {
    vi.spyOn(orders, 'getOrder').mockResolvedValue({ id: 'o1', state: 'AWAITING_MERCHANT_ACCEPT', items: [] });
    vi.spyOn(orders, 'acceptOrder').mockResolvedValue({ status: 'ok' });
    const onContinue = vi.fn();
    render(<ScreenPartnerOrder onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partnerorder-accept'));
    await waitFor(() => expect(orders.acceptOrder).toHaveBeenCalledWith('o1'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });
});
