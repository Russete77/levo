import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as orders from '../lib/orders-api.js';
import { ScreenCart } from './Checkout.jsx';
import { ScreenOrderDetail } from './TrackingPlus.jsx';

describe('ScreenCart wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('creates an order then advances; sets window.__levoOrderId', async () => {
    vi.spyOn(orders, 'createOrder').mockResolvedValue({ id: 'o1', state: 'PAYMENT_PENDING' });
    const onContinue = vi.fn();
    render(<ScreenCart onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('cart-checkout'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    expect(orders.createOrder).toHaveBeenCalled();
    expect(window.__levoOrderId).toBe('o1');
  });

  it('shows the API error and does not crash on failure', async () => {
    vi.spyOn(orders, 'createOrder').mockRejectedValue(
      Object.assign(new Error('Estabelecimento indisponível'), { code: 'ESTABLISHMENT_NOT_FOUND' }));
    render(<ScreenCart onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('cart-checkout'));
    await waitFor(() =>
      expect(screen.getByTestId('cart-error').textContent).toContain('Estabelecimento indisponível'));
  });
});

describe('ScreenOrderDetail wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('loads the order and renders its state', async () => {
    vi.spyOn(orders, 'getOrder').mockResolvedValue({
      id: 'o1', state: 'PAYMENT_PENDING', items: [], totalCents: 9800, deliveryCode: '1234'
    });
    render(<ScreenOrderDetail onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('orderdetail-loaded')).toBeTruthy());
    expect(screen.getByText(/PAYMENT_PENDING/)).toBeTruthy();
  });
});
