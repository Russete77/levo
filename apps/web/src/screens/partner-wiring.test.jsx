import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import * as catalog from '../lib/catalog-api.js';
import { ScreenPartnerOnboarding } from './PartnerExtras2.jsx';

describe('ScreenPartnerOnboarding wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });
  afterEach(() => { cleanup(); });

  it('creates + submits the establishment then calls onContinue', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockResolvedValue({ id: 'e1' });
    vi.spyOn(catalog, 'submitEstablishment').mockResolvedValue({ status: 'ok' });
    const onContinue = vi.fn();
    render(<ScreenPartnerOnboarding onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    expect(catalog.createEstablishment).toHaveBeenCalled();
  });

  it('shows the API error message when submit is not ready', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockResolvedValue({ id: 'e1' });
    vi.spyOn(catalog, 'submitEstablishment').mockRejectedValue(
      Object.assign(new Error('Need >=5 active products'), { code: 'ESTABLISHMENT_NOT_READY' })
    );
    render(<ScreenPartnerOnboarding onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() =>
      expect(screen.getByTestId('partner-onboarding-error').textContent).toContain('Need >=5'));
  });
});
