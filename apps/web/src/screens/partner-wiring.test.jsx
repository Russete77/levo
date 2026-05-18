import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import * as catalog from '../lib/catalog-api.js';
import { ScreenPartnerOnboarding } from './PartnerExtras2.jsx';

describe('ScreenPartnerOnboarding wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });
  afterEach(() => { cleanup(); });

  it('creates the establishment draft then calls onContinue (no submit)', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockResolvedValue({ id: 'e1' });
    const onContinue = vi.fn();
    render(<ScreenPartnerOnboarding onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    expect(catalog.createEstablishment).toHaveBeenCalled();
  });

  it('shows the API error message when create fails', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockRejectedValue(
      Object.assign(new Error('Falha ao criar'), { code: 'VALIDATION' })
    );
    render(<ScreenPartnerOnboarding onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() =>
      expect(screen.getByTestId('partner-onboarding-error').textContent).toContain('Falha ao criar'));
  });
});
