import { z } from 'zod';

export const OrderItemInput = z.object({
  productId: z.string().uuid(),
  qty: z.number().int().positive()
});
export type OrderItemInput = z.infer<typeof OrderItemInput>;

export const CreateOrderRequest = z.object({
  establishmentId: z.string().uuid(),
  items: z.array(OrderItemInput).min(1)
});
export type CreateOrderRequest = z.infer<typeof CreateOrderRequest>;

export const CancelOrderRequest = z.object({ reason: z.string().min(1) });
export type CancelOrderRequest = z.infer<typeof CancelOrderRequest>;

export const RejectOrderRequest = z.object({ reason: z.string().min(1) });
export type RejectOrderRequest = z.infer<typeof RejectOrderRequest>;

export const CourierAssignedRequest = z.object({ courierId: z.string().uuid() });
export type CourierAssignedRequest = z.infer<typeof CourierAssignedRequest>;

export interface OrderItemView {
  id: string;
  productId: string;
  name: string;
  unitPriceCents: number;
  qty: number;
}

export interface OrderView {
  id: string;
  customerId: string;
  establishmentId: string | null;
  flow: 'verified' | 'freeform';
  state: string;
  itemsTotalCents: number;
  totalCents: number;
  commissionBpsSnapshot: number | null;
  deadlineAt: string | null;
  deadlineKind: string | null;
  deliveryCode: string | null;
  canceledReason: string | null;
  createdAt: string;
  items: OrderItemView[];
}
