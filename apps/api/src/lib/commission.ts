// cap. 6.3 — comissão escalonada sobre o valor dos itens (não incide sobre frete/taxa).
// Volume mensal em centavos. Limites: até R$5.000 -> 9%, R$5k–15k -> 8%, > R$15k -> 7%.
export function commissionBpsForVolume(monthlyVolumeCents: number): 900 | 800 | 700 {
  const v = monthlyVolumeCents < 0 ? 0 : monthlyVolumeCents;
  if (v <= 500_000) return 900;
  if (v <= 1_500_000) return 800;
  return 700;
}
