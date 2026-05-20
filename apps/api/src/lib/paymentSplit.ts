import { bps, sumCents } from './money.js';

// Locked fee constants (#4a plan decision — orders does not yet snapshot fees).
export const SERVICE_FEE_BPS = 1000;       // 10% taxa de serviço sobre itens
export const DELIVERY_FEE_CENTS = 1200;    // frete flat R$12,00
export const COURIER_TAKE_RATE_BPS = 1500; // 15% take rate sobre o frete

export type LedgerKind = 'blocked' | 'available';
export type SplitUserType = 'merchant' | 'platform_suspense' | 'platform';

export interface SplitLine {
  userType: SplitUserType;
  kind: LedgerKind;
  amountCents: number;
}

export interface SplitInput {
  itemsTotalCents: number;
  commissionBps: number;
}

/** Total charged to the customer: items + flat delivery + service fee on items. */
export function chargeAmountCents(itemsTotalCents: number): number {
  return Math.trunc(itemsTotalCents) + DELIVERY_FEE_CENTS + bps(itemsTotalCents, SERVICE_FEE_BPS);
}

/**
 * Verified-flow split. Establishment gets items minus commission (blocked).
 * Net delivery (delivery minus take rate) goes blocked to platform_suspense
 * (transferred to the real courier in #6). Platform gets commission + service
 * fee + take rate (available). Any rounding residue is added to the platform
 * so the lines always sum exactly to chargeAmountCents.
 */
export function computeVerifiedSplit(input: SplitInput): SplitLine[] {
  const items = Math.trunc(input.itemsTotalCents);
  const charge = chargeAmountCents(items);
  const commission = bps(items, input.commissionBps);
  const serviceFee = bps(items, SERVICE_FEE_BPS);
  const takeRate = bps(DELIVERY_FEE_CENTS, COURIER_TAKE_RATE_BPS);

  const merchant = items - commission;
  const courierNet = DELIVERY_FEE_CENTS - takeRate;
  const platformBase = commission + serviceFee + takeRate;
  const residue = charge - sumCents([merchant, courierNet, platformBase]);

  return [
    { userType: 'merchant', kind: 'blocked', amountCents: merchant },
    { userType: 'platform_suspense', kind: 'blocked', amountCents: courierNet },
    { userType: 'platform', kind: 'available', amountCents: platformBase + residue }
  ];
}

/**
 * Refund/chargeback reversal lines (cap. 11.9). #4a scope: full reversal of
 * the verified split (pre-accept / accepted-not-prepared). Partial-loss
 * matrices for in-prep / post-pickup are deferred (handled by support / #8).
 */
export function refundLines(orderState: string, input: SplitInput): SplitLine[] {
  // Reverse exactly what computeVerifiedSplit credited; kinds preserved so the
  // RPC posts debit_chargeback (blocked) / debit_adjustment (available).
  void orderState;
  return computeVerifiedSplit(input);
}
