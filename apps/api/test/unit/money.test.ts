import { describe, it, expect } from 'vitest';
import { bps, sumCents } from '../../src/lib/money.js';

describe('money', () => {
  it('bps floors the basis-point fraction of an integer-cent amount', () => {
    expect(bps(8000, 900)).toBe(720);   // 9% of R$80,00
    expect(bps(1200, 1500)).toBe(180);  // 15% of R$12,00
    expect(bps(101, 900)).toBe(9);      // floor(9.09)
    expect(bps(0, 900)).toBe(0);
  });
  it('bps clamps negative input to 0', () => {
    expect(bps(-500, 900)).toBe(0);
  });
  it('sumCents adds a list of integer cents', () => {
    expect(sumCents([720, 1020, 1700])).toBe(3440);
    expect(sumCents([])).toBe(0);
  });
});
