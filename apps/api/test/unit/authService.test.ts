import { describe, it, expect, beforeEach } from 'vitest';
import { makeAuthService, type AuthDeps } from '../../src/modules/auth/auth.service.js';
import { AppError } from '../../src/errors/AppError.js';

function fakeDeps(): AuthDeps {
  const users: any[] = [];
  const codes: any[] = [];
  const refresh: any[] = [];
  return {
    repo: {
      findUserByEmail: async (e) => users.find(u => u.email === e) ?? null,
      findUserById: async (id) => users.find(u => u.id === id) ?? null,
      createUser: async (email, password_hash, full_name) => {
        const u = { id: 'u' + (users.length + 1), email, password_hash, full_name, email_verified_at: null };
        users.push(u); return u;
      },
      insertCode: async (user_id, code, expiresAt) =>
        { codes.push({ id: 'c' + (codes.length + 1), user_id, code, expires_at: expiresAt.toISOString(), consumed_at: null }); },
      findActiveCode: async (user_id, code) =>
        codes.find(c => c.user_id === user_id && c.code === code && !c.consumed_at) ?? null,
      consumeCode: async (id) => { const c = codes.find(x => x.id === id); if (c) c.consumed_at = 'now'; },
      markEmailVerified: async (id) => { const u = users.find(x => x.id === id); if (u) u.email_verified_at = 'now'; },
      storeRefresh: async (user_id, token_hash, expiresAt) =>
        { refresh.push({ id: 'r' + (refresh.length + 1), user_id, token_hash, expires_at: expiresAt.toISOString(), revoked_at: null }); },
      findRefresh: async (h) => refresh.find(r => r.token_hash === h) ?? null,
      revokeRefresh: async (id) => { const r = refresh.find(x => x.id === id); if (r) r.revoked_at = 'now'; },
      deleteUserByEmail: async (e) => { const i = users.findIndex(u => u.email === e); if (i >= 0) users.splice(i, 1); }
    },
    email: { sendVerificationCode: async () => {} },
    secrets: { access: 'a'.repeat(20), refresh: 'r'.repeat(20) }
  };
}

describe('authService', () => {
  let deps: AuthDeps;
  beforeEach(() => { deps = fakeDeps(); });

  it('registers, verifies, logs in and returns tokens', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    const codeSpy: string[] = [];
    // re-register path not needed; pull the code via a second deps capture:
    deps.email.sendVerificationCode = async (_to, code) => { codeSpy.push(code); };
    await svc.register('c@d.com', 'password1', 'Cid');
    await svc.verifyEmail('c@d.com', codeSpy[0]);
    const tokens = await svc.login('c@d.com', 'password1');
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
  });

  it('rejects duplicate email', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    await expect(svc.register('a@b.com', 'password1', 'Ana'))
      .rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('rejects bad login credentials', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    await expect(svc.login('a@b.com', 'wrongpass'))
      .rejects.toBeInstanceOf(AppError);
  });

  it('refresh rotates and old token stops working', async () => {
    const svc = makeAuthService(deps);
    const codeSpy: string[] = [];
    deps.email.sendVerificationCode = async (_t, c) => { codeSpy.push(c); };
    await svc.register('a@b.com', 'password1', 'Ana');
    await svc.verifyEmail('a@b.com', codeSpy[0]);
    const t1 = await svc.login('a@b.com', 'password1');
    const t2 = await svc.refresh(t1.refreshToken);
    expect(t2.refreshToken).not.toBe(t1.refreshToken);
    await expect(svc.refresh(t1.refreshToken)).rejects.toMatchObject({ code: 'REFRESH_INVALID' });
  });
});
