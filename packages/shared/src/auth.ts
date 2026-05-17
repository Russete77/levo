import { z } from 'zod';

export const RegisterRequest = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1)
});
export type RegisterRequest = z.infer<typeof RegisterRequest>;

export const VerifyEmailRequest = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/)
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequest>;

export const LoginRequest = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});
export type LoginRequest = z.infer<typeof LoginRequest>;

export const RefreshRequest = z.object({ refreshToken: z.string().min(1) });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

export const TokenPair = z.object({
  accessToken: z.string(),
  refreshToken: z.string()
});
export type TokenPair = z.infer<typeof TokenPair>;

export const MeResponse = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  emailVerified: z.boolean()
});
export type MeResponse = z.infer<typeof MeResponse>;
