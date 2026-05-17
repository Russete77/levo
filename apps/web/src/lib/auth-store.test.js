import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setTokens, getAccess, getRefresh, clearTokens, withAuthRetry, logout } from './auth-store.js';

describe('auth-store', () => {
  beforeEach(() => {
    const store = {};
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    };
  });
  it('persists and clears tokens', () => {
    setTokens({ accessToken: 'A', refreshToken: 'R' });
    expect(getAccess()).toBe('A');
    clearTokens();
    expect(getAccess()).toBe(null);
  });
});

describe('withAuthRetry', () => {
  beforeEach(() => {
    const store = { 'levo.access': 'OLD', 'levo.refresh': 'R1' };
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    };
    globalThis.fetch = vi.fn();
  });
  it('refreshes once on 401 then retries the call', async () => {
    globalThis.fetch.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ accessToken: 'NEW', refreshToken: 'R2' }) });
    let calls = 0;
    const result = await withAuthRetry(async (token) => {
      calls++;
      if (calls === 1) throw new (await import('./api.js')).ApiError('AUTH_REQUIRED', 'no', 401);
      return `ok:${token}`;
    });
    expect(result).toBe('ok:NEW');
    expect(getAccess()).toBe('NEW');
    expect(calls).toBe(2);
  });
  it('propagates non-auth errors without refreshing', async () => {
    await expect(withAuthRetry(async () => { throw new (await import('./api.js')).ApiError('VALIDATION', 'bad', 400); }))
      .rejects.toMatchObject({ code: 'VALIDATION' });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});

describe('logout', () => {
  beforeEach(() => {
    const store = { 'levo.access': 'A', 'levo.refresh': 'R' };
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    };
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'ok' }) });
  });
  it('calls /auth/logout and clears tokens', async () => {
    await logout();
    expect(globalThis.fetch).toHaveBeenCalled();
    expect(getAccess()).toBe(null);
  });
  it('clears tokens even if the logout call fails', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ error: { code: 'INTERNAL', message: 'x' } }) });
    await logout();
    expect(getAccess()).toBe(null);
  });
});
