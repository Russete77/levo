import { describe, it, expect } from 'vitest';
import { RegisterRequest, VerifyEmailRequest } from './auth.js';
import { ForgotPasswordRequest, ResetPasswordRequest, LoginRequest as LoginReq2 } from './auth.js';

describe('auth contracts', () => {
  it('accepts a valid register payload', () => {
    const r = RegisterRequest.safeParse({
      email: 'a@b.com', password: '12345678', fullName: 'Ana'
    });
    expect(r.success).toBe(true);
  });
  it('rejects short password', () => {
    const r = RegisterRequest.safeParse({
      email: 'a@b.com', password: '123', fullName: 'Ana'
    });
    expect(r.success).toBe(false);
  });
  it('requires a 6-digit code', () => {
    const r = VerifyEmailRequest.safeParse({ email: 'a@b.com', code: '12' });
    expect(r.success).toBe(false);
  });
});

describe('auth contracts #1', () => {
  it('ForgotPasswordRequest needs a valid email', () => {
    expect(ForgotPasswordRequest.safeParse({ email: 'a@b.com' }).success).toBe(true);
    expect(ForgotPasswordRequest.safeParse({ email: 'x' }).success).toBe(false);
  });
  it('ResetPasswordRequest needs token + min8 password', () => {
    expect(ResetPasswordRequest.safeParse({ token: 't', password: '12345678' }).success).toBe(true);
    expect(ResetPasswordRequest.safeParse({ token: 't', password: 'short' }).success).toBe(false);
  });
  it('LoginRequest accepts optional captchaToken', () => {
    expect(LoginReq2.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(LoginReq2.safeParse({ email: 'a@b.com', password: 'x', captchaToken: 'c' }).success).toBe(true);
  });
});
