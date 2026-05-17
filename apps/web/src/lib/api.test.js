import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiPost, ApiError } from './api.js';

describe('api', () => {
  beforeEach(() => { globalThis.fetch = vi.fn(); });
  it('POSTs JSON and returns parsed body on ok', async () => {
    globalThis.fetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ a: 1 }) });
    const out = await apiPost('/x', { b: 2 });
    expect(out).toEqual({ a: 1 });
    const [, init] = globalThis.fetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ b: 2 });
  });
  it('throws ApiError carrying the envelope code on non-ok', async () => {
    globalThis.fetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'bad' } }) });
    await expect(apiPost('/x', {})).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
  });
});
