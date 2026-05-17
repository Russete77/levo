import { describe, it, expect } from 'vitest';
import { signAccess, signRefresh, verifyAccess, verifyRefresh } from '../../src/lib/jwt.js';

const secrets = { access: 'a'.repeat(20), refresh: 'r'.repeat(20) };

describe('jwt', () => {
  it('round-trips an access token', () => {
    const t = signAccess({ sub: 'user-1' }, secrets.access);
    expect(verifyAccess(t, secrets.access).sub).toBe('user-1');
  });
  it('round-trips a refresh token', () => {
    const t = signRefresh({ sub: 'user-1' }, secrets.refresh);
    expect(verifyRefresh(t, secrets.refresh).sub).toBe('user-1');
  });
  it('rejects an access token verified with the refresh secret', () => {
    const t = signAccess({ sub: 'user-1' }, secrets.access);
    expect(() => verifyAccess(t, secrets.refresh)).toThrow();
  });
});
