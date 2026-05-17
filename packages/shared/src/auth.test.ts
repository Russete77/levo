import { describe, it, expect } from 'vitest';
import { RegisterRequest, VerifyEmailRequest } from './auth.js';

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
