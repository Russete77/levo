// Integer-cent money helpers. All amounts are non-negative integer cents.

/** floor(amountCents * bpsValue / 10000), negative input clamped to 0. */
export function bps(amountCents: number, bpsValue: number): number {
  const a = amountCents < 0 ? 0 : Math.trunc(amountCents);
  return Math.floor((a * bpsValue) / 10_000);
}

export function sumCents(parts: number[]): number {
  return parts.reduce((acc, n) => acc + Math.trunc(n), 0);
}
