import { describe, it, expect } from 'vitest';
import { commissionBpsForVolume } from '../../src/lib/commission.js';

describe('commissionBpsForVolume (cap. 6.3)', () => {
  it('9% up to and including R$5.000', () => {
    expect(commissionBpsForVolume(0)).toBe(900);
    expect(commissionBpsForVolume(500_000)).toBe(900);
  });
  it('8% above R$5.000 up to and including R$15.000', () => {
    expect(commissionBpsForVolume(500_001)).toBe(800);
    expect(commissionBpsForVolume(1_500_000)).toBe(800);
  });
  it('7% above R$15.000', () => {
    expect(commissionBpsForVolume(1_500_001)).toBe(700);
    expect(commissionBpsForVolume(99_999_999)).toBe(700);
  });
  it('clamps negative volume to the 9% tier', () => {
    expect(commissionBpsForVolume(-1)).toBe(900);
  });
});
