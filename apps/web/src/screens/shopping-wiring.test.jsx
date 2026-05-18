import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import * as catalog from '../lib/catalog-api.js';
import { ScreenHome } from './Shopping.jsx';

describe('ScreenHome wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('renders establishments returned by listCatalog', async () => {
    vi.spyOn(catalog, 'listCatalog').mockResolvedValue([
      { id: 'e1', name: 'Pizzaria do Mar', category: 'comida', boostPlan: 'ouro', open: true },
      { id: 'e2', name: 'Bar do Zé', category: 'comida', boostPlan: null, open: false }
    ]);
    render(<ScreenHome onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByText('Pizzaria do Mar')).toBeTruthy());
    expect(screen.getByText('Bar do Zé')).toBeTruthy();
  });

  it('falls back to static content when the API fails (no crash)', async () => {
    vi.spyOn(catalog, 'listCatalog').mockRejectedValue(new Error('offline'));
    render(<ScreenHome onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('home-loaded')).toBeTruthy());
  });
});
