import { describe, it, expect } from 'vitest';
import {
  SERVICE_FEE_BPS, DELIVERY_FEE_CENTS, COURIER_TAKE_RATE_BPS,
  chargeAmountCents, computeVerifiedSplit, refundLines
} from '../../src/lib/paymentSplit.js';

describe('paymentSplit', () => {
  it('exposes the locked fee constants', () => {
    expect(SERVICE_FEE_BPS).toBe(1000);
    expect(DELIVERY_FEE_CENTS).toBe(1200);
    expect(COURIER_TAKE_RATE_BPS).toBe(1500);
  });

  it('chargeAmountCents = items + delivery + service fee on items', () => {
    // items R$80,00 -> service fee 10% = R$8,00 ; delivery R$12,00 ; total R$100,00
    expect(chargeAmountCents(8000)).toBe(10000);
  });

  it('computeVerifiedSplit matches the cap. 11.5 example (commission 9%)', () => {
    const s = computeVerifiedSplit({ itemsTotalCents: 8000, commissionBps: 900 });
    const est = s.find((l) => l.userType === 'merchant');
    const sus = s.find((l) => l.userType === 'platform_suspense');
    const plat = s.find((l) => l.userType === 'platform');
    expect(est).toMatchObject({ kind: 'blocked', amountCents: 7280 });   // 8000 - 720
    expect(sus).toMatchObject({ kind: 'blocked', amountCents: 1020 });   // 1200 - 180
    expect(plat).toMatchObject({ kind: 'available', amountCents: 1700 }); // 720 + 800 + 180
    expect(est!.amountCents + sus!.amountCents + plat!.amountCents).toBe(10000);
  });

  it('split residue from rounding goes to the platform (sum always equals charge)', () => {
    const s = computeVerifiedSplit({ itemsTotalCents: 101, commissionBps: 900 });
    const total = s.reduce((a, l) => a + l.amountCents, 0);
    expect(total).toBe(chargeAmountCents(101));
  });

  it('refundLines reverses the verified split for a pre-accept refund', () => {
    const lines = refundLines('PAYMENT_CONFIRMED', { itemsTotalCents: 8000, commissionBps: 900 });
    // full reversal: same magnitudes, kinds preserved
    expect(lines.find((l) => l.userType === 'merchant')).toMatchObject({ kind: 'blocked', amountCents: 7280 });
    expect(lines.find((l) => l.userType === 'platform')).toMatchObject({ kind: 'available', amountCents: 1700 });
  });
});
