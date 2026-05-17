import { describe, it, expect, vi } from 'vitest';
import { ResendEmailSender } from '../../src/lib/resendEmail.js';

describe('ResendEmailSender', () => {
  it('POSTs to the Resend API with auth header and resolves', async () => {
    const calls: any[] = [];
    const fakeFetch = vi.fn(async (url: string, init: any) => {
      calls.push({ url, init });
      return { ok: true, status: 200, text: async () => '' } as any;
    });
    const s = new ResendEmailSender('re_test_key', 'no-reply@levo.app', fakeFetch as any);
    await s.sendVerificationCode('a@b.com', '123456');
    expect(calls.length).toBe(1);
    expect(calls[0].url).toContain('api.resend.com');
    expect(calls[0].init.headers.Authorization).toBe('Bearer re_test_key');
    const body = JSON.parse(calls[0].init.body);
    expect(body.to).toBe('a@b.com');
    expect(JSON.stringify(body)).toContain('123456');
  });
  it('throws on non-ok response', async () => {
    const fakeFetch = vi.fn(async () => ({ ok: false, status: 422, text: async () => 'bad' } as any));
    const s = new ResendEmailSender('k', 'f@x.com', fakeFetch as any);
    await expect(s.sendPasswordReset('a@b.com', 'http://l')).rejects.toThrow();
  });
});
