import { z } from 'zod';

export const PayOrderRequest = z.object({}).strip();
export type PayOrderRequest = z.infer<typeof PayOrderRequest>;

export const RefundOrderRequest = z.object({ reason: z.string().min(1) });
export type RefundOrderRequest = z.infer<typeof RefundOrderRequest>;

export interface InitiatePaymentResponse {
  provider: 'asaas' | 'stripe' | 'fake';
  paymentId: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  qr: string | null;
  copiaECola: string | null;
  amountCents: number;
}

export interface PaymentView {
  id: string;
  orderId: string;
  provider: 'asaas' | 'stripe' | 'fake';
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  amountCents: number;
  currency: string;
  method: string | null;
  createdAt: string;
}

export interface WalletView {
  userType: string;
  availableCents: number;
  blockedCents: number;
  currency: string;
}

export interface WalletTxView {
  id: string;
  orderId: string | null;
  type: string;
  amountCents: number;
  balanceAfterCents: number;
  createdAt: string;
}
