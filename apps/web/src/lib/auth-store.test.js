import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setTokens, getAccess, clearTokens } from './auth-store.js';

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
