import { z } from 'zod';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'expected HH:MM');
const weekday = z.enum(['1', '2', '3', '4', '5', '6', '7']);

export const HoursInterval = z.object({ open: hhmm, close: hhmm });
export type HoursInterval = z.infer<typeof HoursInterval>;

export const CreateEstablishmentRequest = z.object({
  name: z.string().min(1),
  cnpj: z.string().optional(),
  pixKey: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrls: z.array(z.string().url()).optional()
});
export type CreateEstablishmentRequest = z.infer<typeof CreateEstablishmentRequest>;

export const UpdateEstablishmentRequest = z.object({
  name: z.string().min(1).optional(),
  cnpj: z.string().optional(),
  pixKey: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrls: z.array(z.string().url()).optional()
});
export type UpdateEstablishmentRequest = z.infer<typeof UpdateEstablishmentRequest>;

export const SetHoursRequest = z.object({
  hours: z.record(weekday, z.array(HoursInterval))
});
export type SetHoursRequest = z.infer<typeof SetHoursRequest>;

export const PauseRequest = z.object({
  minutes: z.union([z.literal(15), z.literal(30), z.literal(60)])
});
export type PauseRequest = z.infer<typeof PauseRequest>;

export const BoostRequest = z.object({ plan: z.enum(['bronze', 'prata', 'ouro']) });
export type BoostRequest = z.infer<typeof BoostRequest>;

export const CreateProductRequest = z.object({
  name: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrl: z.string().url().optional(),
  availableFrom: hhmm.optional(),
  availableTo: hhmm.optional()
});
export type CreateProductRequest = z.infer<typeof CreateProductRequest>;

export const UpdateProductRequest = z.object({
  name: z.string().min(1).optional(),
  priceCents: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrl: z.string().url().optional(),
  active: z.boolean().optional(),
  availableFrom: hhmm.optional(),
  availableTo: hhmm.optional()
});
export type UpdateProductRequest = z.infer<typeof UpdateProductRequest>;

export const RejectRequest = z.object({ reason: z.string().min(1) });
export type RejectRequest = z.infer<typeof RejectRequest>;
