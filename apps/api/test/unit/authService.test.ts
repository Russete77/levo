import { describe, it, expect, beforeEach } from 'vitest';
import { makeAuthService, type AuthDeps } from '../../src/modules/auth/auth.service.js';
import { makeAuthService as mkSvc2, type AuthDeps as AuthDeps2 } from '../../src/modules/auth/auth.service.js';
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
      deleteUserByEmail: async (e) => { const i = users.findIndex(u => u.email === e); if (i >= 0) users.splice(i, 1); },
      createResetToken: async () => {},
      findResetToken: async () => null,
      consumeResetToken: async () => {},
      setPassword: async () => {},
      revokeAllRefreshForUser: async () => {},
      recordLoginAttempt: async () => {},
      countRecentFailures: async () => 0,
      touchDevice: async () => ({ isNew: false })
    },
    email: { sendVerificationCode: async () => {}, sendPasswordReset: async () => {}, sendNewDeviceAlert: async () => {} },
    captcha: { verify: async (t: string) => t.length > 0 },
    secrets: { access: 'a'.repeat(20), refresh: 'r'.repeat(20) },
    webOrigin: 'http://localhost:5173'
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
    const tokens = await svc.login('c@d.com', 'password1', { ip: null, userAgent: '' });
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
    await expect(svc.login('a@b.com', 'wrongpass', { ip: null, userAgent: '' }))
      .rejects.toBeInstanceOf(AppError);
  });

  it('refresh rotates and old token stops working', async () => {
    const svc = makeAuthService(deps);
    const codeSpy: string[] = [];
    deps.email.sendVerificationCode = async (_t, c) => { codeSpy.push(c); };
    await svc.register('a@b.com', 'password1', 'Ana');
    await svc.verifyEmail('a@b.com', codeSpy[0]);
    const t1 = await svc.login('a@b.com', 'password1', { ip: null, userAgent: '' });
    const t2 = await svc.refresh(t1.refreshToken);
    expect(t2.refreshToken).not.toBe(t1.refreshToken);
    await expect(svc.refresh(t1.refreshToken)).rejects.toMatchObject({ code: 'REFRESH_INVALID' });
  });
});

function fakeDeps2(): AuthDeps2 {
  const users: any[] = [];
  const codes: any[] = [];
  const refresh: any[] = [];
  const resets: any[] = [];
  const attempts: any[] = [];
  const devices: any[] = [];
  return {
    repo: {
      findUserByEmail: async (e) => users.find(u => u.email === e) ?? null,
      findUserById: async (id) => users.find(u => u.id === id) ?? null,
      createUser: async (email, password_hash, full_name) => { const u = { id: 'u'+(users.length+1), email, password_hash, full_name, email_verified_at: null }; users.push(u); return u; },
      insertCode: async () => {},
      findActiveCode: async () => null,
      consumeCode: async () => {},
      markEmailVerified: async () => {},
      storeRefresh: async (user_id, token_hash, expiresAt) => { refresh.push({ id: 'r'+(refresh.length+1), user_id, token_hash, expires_at: expiresAt.toISOString(), revoked_at: null }); },
      findRefresh: async (h) => refresh.find(r => r.token_hash === h) ?? null,
      revokeRefresh: async (id) => { const r = refresh.find(x => x.id === id); if (r) r.revoked_at = 'now'; },
      deleteUserByEmail: async () => {},
      createResetToken: async (user_id, token_hash, expiresAt) => { resets.push({ id: 'rt'+(resets.length+1), user_id, token_hash, expires_at: expiresAt.toISOString(), consumed_at: null }); },
      findResetToken: async (h) => resets.find(r => r.token_hash === h) ?? null,
      consumeResetToken: async (id) => { const r = resets.find(x => x.id === id); if (r) r.consumed_at = 'now'; },
      setPassword: async (uid, ph) => { const u = users.find(x => x.id === uid); if (u) u.password_hash = ph; },
      revokeAllRefreshForUser: async (uid) => { refresh.filter(r => r.user_id === uid && !r.revoked_at).forEach(r => r.revoked_at = 'now'); },
      recordLoginAttempt: async (email, ip, success) => { attempts.push({ email, ip, success, created_at: new Date().toISOString() }); },
      countRecentFailures: async (email) => attempts.filter(a => a.email === email && !a.success).length,
      touchDevice: async (uid, dh) => { const found = devices.find(d => d.uid === uid && d.dh === dh); if (found) return { isNew: false }; devices.push({ uid, dh }); return { isNew: true }; }
    },
    email: { sendVerificationCode: async () => {}, sendPasswordReset: async () => {}, sendNewDeviceAlert: async () => {} },
    captcha: { verify: async (t: string) => t.length > 0 },
    secrets: { access: 'a'.repeat(20), refresh: 'r'.repeat(20) },
    webOrigin: 'http://localhost:5173'
  };
}

describe('authService #1', () => {
  it('forgotPassword is silent for unknown email, creates token for known', async () => {
    const d = fakeDeps2();
    const sent: string[] = [];
    d.email.sendPasswordReset = async (to, link) => { sent.push(to + ' ' + link); };
    const svc = mkSvc2(d);
    await svc.forgotPassword('nobody@x.com'); // must not throw, no email
    expect(sent.length).toBe(0);
    await d.repo.createUser('a@b.com', 'h', 'Ana');
    await svc.forgotPassword('a@b.com');
    expect(sent.length).toBe(1);
    expect(sent[0]).toContain('a@b.com');
  });

  it('resetPassword changes password, consumes token, revokes refresh; bad token throws', async () => {
    const d = fakeDeps2();
    let captured = '';
    d.email.sendPasswordReset = async (_to, link) => { captured = new URL(link).searchParams.get('token') || ''; };
    const svc = mkSvc2(d);
    await d.repo.createUser('a@b.com', 'oldhash', 'Ana');
    await svc.forgotPassword('a@b.com');
    await svc.resetPassword(captured, 'newpassword1');
    const u = await d.repo.findUserByEmail('a@b.com');
    expect(u!.password_hash).not.toBe('oldhash');
    await expect(svc.resetPassword(captured, 'another1x')).rejects.toMatchObject({ code: 'RESET_TOKEN_INVALID' });
    await expect(svc.resetPassword('garbage', 'another1x')).rejects.toMatchObject({ code: 'RESET_TOKEN_INVALID' });
  });

  it('login requires captcha after 3 failures and alerts on new device', async () => {
    const d = fakeDeps2();
    const alerts: string[] = [];
    d.email.sendNewDeviceAlert = async (to) => { alerts.push(to); };
    const svc = mkSvc2(d);
    // create a verified-ish user with a known bcrypt hash via service.register path is heavy;
    // instead seed directly and use service.login through the real verifyPassword:
    const { hashPassword } = await import('../../src/lib/password.js');
    const u = await d.repo.createUser('a@b.com', await hashPassword('rightpass1'), 'Ana');
    void u;
    const ctx = { ip: '1.2.3.4', userAgent: 'UA/1' };
    for (let i = 0; i < 3; i++) {
      await expect(svc.login('a@b.com', 'wrong', ctx)).rejects.toBeTruthy();
    }
    // 4th attempt with correct password but no captcha -> CAPTCHA_REQUIRED
    await expect(svc.login('a@b.com', 'rightpass1', ctx)).rejects.toMatchObject({ code: 'CAPTCHA_REQUIRED' });
    // with captcha token -> success + new-device alert
    const tokens = await svc.login('a@b.com', 'rightpass1', { ...ctx, captchaToken: 'ok' });
    expect(tokens.accessToken).toBeTruthy();
    expect(alerts).toContain('a@b.com');
    // same device again -> no new alert
    alerts.length = 0;
    await svc.login('a@b.com', 'rightpass1', { ...ctx, captchaToken: 'ok' });
    expect(alerts.length).toBe(0);
  });
});
