# Auth Completo (Subsistema #1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the lean "Auth completo" backend slice (real-email seam, password reset, new-device login alert, CAPTCHA gate) and connect the frontend auth screens to the real API.

**Architecture:** Approach A — extend the existing `apps/api` `auth` module (service/repository/routes), reuse the #0 seams (`EmailSender`, `AppError`, Zod `@levo/shared`), add adapters in `lib/`, add migration `0002`. Frontend gets a shared API client + token store in `apps/web/src/lib/` and the 4 auth screens call real endpoints. Business logic stays in the service layer.

**Tech Stack:** Node 22, Express 5, TypeScript, Zod, bcryptjs, jsonwebtoken, @supabase/supabase-js, Vitest, supertest (backend); React 18 + Vite 5 + Vitest (frontend).

**Scope:** ONLY subsystem #1 lean slice per `docs/superpowers/specs/2026-05-17-auth-completo-design.md`. NO phone/OTP, NO checkout gate, NO real Resend/CAPTCHA provider wiring, NO React Router/i18n. Live Supabase + FE↔BE e2e verification is deferred (user applies migrations `0001`+`0002` and fills `apps/api/.env` later); build + unit/fake tests are the gate here.

---

## Pre-flight (every backend task)

`apps/api` is ESM/NodeNext: relative imports use `.js` specifiers. After Task 8, `app.ts` transitively imports `config/env.ts` which `process.exit(1)`s on invalid env and the repo `.env` is placeholder — so for Tasks 8+ the verification is `npm run build -w apps/api` exit 0 (NOT `npm test`), exactly as in the #0 plan Task 13. Tasks 1–7 do not import `app.ts`, so their unit tests run normally. Branch: `feat/backend-foundation` (continue on it). Use the Bash tool.

## File Structure

```
supabase/migrations/0002_auth_completo.sql        # NEW (user applies later)
packages/shared/src/auth.ts                        # MODIFY (+3 contracts)
apps/api/src/errors/AppError.ts                    # MODIFY (+2 codes)
apps/api/src/lib/email.ts                           # MODIFY (interface +2 methods, DevEmailSender +2)
apps/api/src/lib/resendEmail.ts                     # NEW (ResendEmailSender)
apps/api/src/lib/captcha.ts                         # NEW (CaptchaVerifier + Dev)
apps/api/src/config/env.ts                          # MODIFY (+3 optional vars)
apps/api/src/modules/auth/auth.repository.ts        # MODIFY (+8 methods)
apps/api/src/modules/auth/auth.service.ts           # MODIFY (+forgot/reset, login ctx)
apps/api/src/modules/auth/auth.routes.ts            # MODIFY (+2 routes, login ctx, provider select)
apps/api/src/http/app.ts                            # MODIFY (+CORS)
apps/api/test/unit/*.test.ts                        # NEW/MODIFY tests
apps/web/package.json                               # MODIFY (+vitest devdeps + test script)
apps/web/vitest.config.js                           # NEW
apps/web/.env.example                               # NEW (VITE_API_URL)
apps/web/src/lib/api.js                             # NEW
apps/web/src/lib/auth-store.js                      # NEW
apps/web/src/lib/api.test.js                        # NEW
apps/web/src/lib/auth-store.test.js                 # NEW
apps/web/src/screens/AuthExtras.jsx                 # MODIFY (wire Forgot/Reset)
apps/web/src/screens/Onboarding.jsx                 # MODIFY (wire Login/OTP)
```

---

### Task 1: Migration 0002 (reset tokens, login devices, login attempts)

**Files:** Create `supabase/migrations/0002_auth_completo.sql`

- [ ] **Step 1: Write the migration SQL**

Create `supabase/migrations/0002_auth_completo.sql`:
```sql
create table password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table login_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  device_hash text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (user_id, device_hash)
);

create table login_attempts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  ip text,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index login_attempts_email_created_idx on login_attempts (email, created_at);

alter table password_reset_tokens enable row level security;
alter table login_devices enable row level security;
alter table login_attempts enable row level security;
```

- [ ] **Step 2: Verify it is valid SQL shape (static)**

Run: `node -e "const s=require('fs').readFileSync('supabase/migrations/0002_auth_completo.sql','utf8'); if(!/create table password_reset_tokens/.test(s)||!/create index login_attempts_email_created_idx/.test(s)||(s.match(/enable row level security/g)||[]).length!==3) process.exit(1); console.log('ok')"`
Expected: prints `ok`. (No DB application here — the user applies `0001`+`0002` in the Supabase SQL Editor at destrave time.)

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0002_auth_completo.sql
git commit -m "feat(db): migration 0002 — reset tokens, login devices, login attempts"
```

---

### Task 2: @levo/shared auth contracts

**Files:** Modify `packages/shared/src/auth.ts`; Test `packages/shared/src/auth.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `packages/shared/src/auth.test.ts` (inside the existing file, after the last test, before the final `});` of the top-level describe — if structure differs, add a new `describe` block at end of file):
```ts
import { ForgotPasswordRequest, ResetPasswordRequest, LoginRequest as LoginReq2 } from './auth.js';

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/src/auth.test.ts`
Expected: FAIL — `ForgotPasswordRequest`/`ResetPasswordRequest` not exported.

- [ ] **Step 3: Implement contracts**

In `packages/shared/src/auth.ts`, add (after the existing `LoginRequest` export, and modify `LoginRequest` to add the optional field):

Change the existing `LoginRequest` object to add `captchaToken`:
```ts
export const LoginRequest = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  captchaToken: z.string().optional()
});
export type LoginRequest = z.infer<typeof LoginRequest>;
```
Add new exports:
```ts
export const ForgotPasswordRequest = z.object({
  email: z.string().email()
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequest>;

export const ResetPasswordRequest = z.object({
  token: z.string().min(1),
  password: z.string().min(8)
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequest>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/src/auth.test.ts`
Expected: PASS (existing + 3 new tests).

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/auth.ts packages/shared/src/auth.test.ts
git commit -m "feat(shared): forgot/reset contracts + optional captchaToken on login"
```

---

### Task 3: AppError codes + EmailSender interface extension

**Files:** Modify `apps/api/src/errors/AppError.ts`, `apps/api/src/lib/email.ts`; Test `apps/api/test/unit/email.test.ts`

- [ ] **Step 1: Add failing test**

Append to `apps/api/test/unit/email.test.ts`:
```ts
import { DevEmailSender as DevEmailSender2 } from '../../src/lib/email.js';

describe('DevEmailSender extra methods', () => {
  it('logs password reset and new-device alert', async () => {
    const logs: string[] = [];
    const s = new DevEmailSender2((m) => logs.push(m));
    await s.sendPasswordReset('a@b.com', 'https://x/reset?token=abc');
    await s.sendNewDeviceAlert('a@b.com', 'Chrome / 1.2.3.4');
    const all = logs.join(' ');
    expect(all).toContain('a@b.com');
    expect(all).toContain('https://x/reset?token=abc');
    expect(all).toContain('Chrome / 1.2.3.4');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/email.test.ts -w apps/api`
Expected: FAIL — `sendPasswordReset`/`sendNewDeviceAlert` not on `DevEmailSender`.

- [ ] **Step 3: Implement**

Replace `apps/api/src/lib/email.ts` entirely with:
```ts
export interface EmailSender {
  sendVerificationCode(to: string, code: string): Promise<void>;
  sendPasswordReset(to: string, link: string): Promise<void>;
  sendNewDeviceAlert(to: string, info: string): Promise<void>;
}

export class DevEmailSender implements EmailSender {
  constructor(private readonly log: (msg: string) => void = console.log) {}
  async sendVerificationCode(to: string, code: string): Promise<void> {
    this.log(`[DEV EMAIL] verification code for ${to}: ${code}`);
  }
  async sendPasswordReset(to: string, link: string): Promise<void> {
    this.log(`[DEV EMAIL] password reset for ${to}: ${link}`);
  }
  async sendNewDeviceAlert(to: string, info: string): Promise<void> {
    this.log(`[DEV EMAIL] new device login for ${to}: ${info}`);
  }
}
```

Add two codes to the `AppErrorCode` union in `apps/api/src/errors/AppError.ts` (add to the existing union, do not remove any):
```ts
  | 'CAPTCHA_REQUIRED'
  | 'RESET_TOKEN_INVALID'
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/email.test.ts -w apps/api`
Expected: PASS (existing email test + the new one).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/email.ts apps/api/src/errors/AppError.ts apps/api/test/unit/email.test.ts
git commit -m "feat(api): EmailSender reset/new-device methods + AppError codes"
```

---

### Task 4: CaptchaVerifier seam

**Files:** Create `apps/api/src/lib/captcha.ts`; Test `apps/api/test/unit/captcha.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/captcha.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { DevCaptchaVerifier } from '../../src/lib/captcha.js';

describe('DevCaptchaVerifier', () => {
  it('accepts any non-empty token and rejects empty', async () => {
    const v = new DevCaptchaVerifier();
    expect(await v.verify('anything')).toBe(true);
    expect(await v.verify('')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/captcha.test.ts -w apps/api`
Expected: FAIL — cannot resolve `captcha.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/captcha.ts`:
```ts
export interface CaptchaVerifier {
  verify(token: string): Promise<boolean>;
}

// Dev seam: accepts any non-empty token. Real provider (Turnstile/hCaptcha)
// is a deferred subsystem; wired by env CAPTCHA_SECRET when added.
export class DevCaptchaVerifier implements CaptchaVerifier {
  async verify(token: string): Promise<boolean> {
    return token.length > 0;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/captcha.test.ts -w apps/api`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/captcha.ts apps/api/test/unit/captcha.test.ts
git commit -m "feat(api): CaptchaVerifier seam + dev verifier"
```

---

### Task 5: env optional vars + ResendEmailSender

**Files:** Modify `apps/api/src/config/env.ts`; Create `apps/api/src/lib/resendEmail.ts`; Test `apps/api/test/unit/resendEmail.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/resendEmail.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/resendEmail.test.ts -w apps/api`
Expected: FAIL — cannot resolve `resendEmail.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/resendEmail.ts`:
```ts
import type { EmailSender } from './email.js';

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchImpl: FetchLike = fetch as unknown as FetchLike
  ) {}

  private async send(to: string, subject: string, text: string): Promise<void> {
    const res = await this.fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from: this.from, to, subject, text })
    });
    if (!res.ok) {
      throw new Error(`Resend failed: ${res.status} ${await res.text()}`);
    }
  }

  async sendVerificationCode(to: string, code: string): Promise<void> {
    await this.send(to, 'Seu código LEVÔ', `Seu código de verificação: ${code}`);
  }
  async sendPasswordReset(to: string, link: string): Promise<void> {
    await this.send(to, 'Redefinir senha LEVÔ', `Redefina sua senha: ${link}`);
  }
  async sendNewDeviceAlert(to: string, info: string): Promise<void> {
    await this.send(to, 'Novo acesso à sua conta LEVÔ', `Login de um novo dispositivo: ${info}`);
  }
}
```

In `apps/api/src/config/env.ts`, add three OPTIONAL fields to the `Env` Zod object (add inside the `z.object({ ... })`, keep all existing fields):
```ts
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM: z.string().optional(),
  CAPTCHA_SECRET: z.string().optional(),
  WEB_ORIGIN: z.string().optional()
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/resendEmail.test.ts -w apps/api`
Expected: PASS (2 tests).

- [ ] **Step 5: Run full apps/api suite (Tasks 1–5 are env-independent)**

Run: `npm test -w apps/api`
Expected: all pass (previous 19 + email extra + captcha 1 + resend 2). No regression.

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/lib/resendEmail.ts apps/api/src/config/env.ts apps/api/test/unit/resendEmail.test.ts
git commit -m "feat(api): ResendEmailSender + optional email/captcha/web env"
```

---

### Task 6: auth.repository new methods

**Files:** Modify `apps/api/src/modules/auth/auth.repository.ts` (no test — thin repo, exercised by deferred e2e; writes throw on error per #0 convention)

- [ ] **Step 1: Implement**

Add these methods to the `authRepo` object in `apps/api/src/modules/auth/auth.repository.ts` (insert before the closing `};` of `export const authRepo = { ... }`; keep all existing methods unchanged; note the trailing comma after the previous last method `deleteUserByEmail`):
```ts
  async createResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    const { error } = await db.from('password_reset_tokens')
      .insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt.toISOString() });
    if (error) throw error;
  },

  async findResetToken(tokenHash: string) {
    const { data } = await db.from('password_reset_tokens')
      .select('id,user_id,expires_at,consumed_at')
      .eq('token_hash', tokenHash).maybeSingle();
    return data as { id: string; user_id: string; expires_at: string; consumed_at: string | null } | null;
  },

  async consumeResetToken(id: string): Promise<void> {
    const { error } = await db.from('password_reset_tokens')
      .update({ consumed_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async setPassword(userId: string, passwordHash: string): Promise<void> {
    const { error } = await db.from('users')
      .update({ password_hash: passwordHash }).eq('id', userId);
    if (error) throw error;
  },

  async revokeAllRefreshForUser(userId: string): Promise<void> {
    const { error } = await db.from('refresh_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', userId).is('revoked_at', null);
    if (error) throw error;
  },

  async recordLoginAttempt(email: string, ip: string | null, success: boolean): Promise<void> {
    const { error } = await db.from('login_attempts')
      .insert({ email, ip, success });
    if (error) throw error;
  },

  async countRecentFailures(email: string, sinceISO: string): Promise<number> {
    const { count } = await db.from('login_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('email', email).eq('success', false).gte('created_at', sinceISO);
    return count ?? 0;
  },

  async touchDevice(userId: string, deviceHash: string): Promise<{ isNew: boolean }> {
    const { data } = await db.from('login_devices')
      .select('id').eq('user_id', userId).eq('device_hash', deviceHash).maybeSingle();
    if (data) {
      await db.from('login_devices')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('user_id', userId).eq('device_hash', deviceHash);
      return { isNew: false };
    }
    const { error } = await db.from('login_devices')
      .insert({ user_id: userId, device_hash: deviceHash });
    if (error) throw error;
    return { isNew: true };
  }
```

- [ ] **Step 2: Type-check**

Run: `npm run build -w apps/api`
Expected: exit 0 (tsc clean; the new methods compile under strict + the supabase-js types).

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/auth/auth.repository.ts
git commit -m "feat(api): auth repository methods for reset/devices/attempts"
```

---

### Task 7: auth.service — forgotPassword, resetPassword, login(ctx)

**Files:** Modify `apps/api/src/modules/auth/auth.service.ts`; Test `apps/api/test/unit/authService.test.ts`

- [ ] **Step 1: Write the failing tests**

Append to `apps/api/test/unit/authService.test.ts` a new describe block (the existing `fakeDeps()` builds an in-memory repo; this block extends it). Add at end of file:
```ts
import { makeAuthService as mkSvc2, type AuthDeps as AuthDeps2 } from '../../src/modules/auth/auth.service.js';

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/authService.test.ts -w apps/api`
Expected: FAIL — `forgotPassword`/`resetPassword` not on service; `AuthDeps` has no `captcha`; `login` signature has no `ctx`.

- [ ] **Step 3: Implement**

In `apps/api/src/modules/auth/auth.service.ts`:

(a) Extend imports at top — add:
```ts
import type { CaptchaVerifier } from '../../lib/captcha.js';
```

(b) Extend `AuthDeps` interface — add `email` methods are already typed via `EmailSender` (now has the 3 methods from Task 3, so no change needed there); add `captcha` and `webOrigin`:
```ts
export interface AuthDeps {
  repo: typeof authRepo;
  email: EmailSender;
  captcha: CaptchaVerifier;
  secrets: { access: string; refresh: string };
  webOrigin: string;
}
```
(review-driven: webOrigin injected via AuthDeps, not read from process.env, to keep service DI-pure)

(c) Destructure `captcha` and `webOrigin` where `{ repo, email, secrets }` is destructured:
```ts
  const { repo, email, captcha, secrets, webOrigin } = deps;
```

(d) Add a `LoginCtx` type and the two new methods, and replace the existing `login` method. Add this type near the top of the module (after imports):
```ts
export interface LoginCtx { ip: string | null; userAgent: string; captchaToken?: string; }

const CAPTCHA_AFTER = 3;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

function deviceHash(userAgent: string, ip: string | null): string {
  return crypto.createHash('sha256').update(`${userAgent}|${ip ?? ''}`).digest('hex');
}
```
Replace the existing `async login(...)` method body with:
```ts
    async login(emailAddr: string, password: string, ctx: LoginCtx): Promise<TokenPair> {
      const since = new Date(Date.now() - FAILURE_WINDOW_MS).toISOString();
      const failures = await repo.countRecentFailures(emailAddr, since);
      if (failures >= CAPTCHA_AFTER) {
        const ok = ctx.captchaToken ? await captcha.verify(ctx.captchaToken) : false;
        if (!ok) throw new AppError('CAPTCHA_REQUIRED', 403, 'Captcha required');
      }
      const user = await repo.findUserByEmail(emailAddr);
      const ok = !!user && (await verifyPassword(password, user.password_hash));
      await repo.recordLoginAttempt(emailAddr, ctx.ip, ok);
      if (!ok || !user) {
        throw new AppError('AUTH_INVALID_CREDENTIALS', 401, 'Invalid credentials');
      }
      try {
        const { isNew } = await repo.touchDevice(user.id, deviceHash(ctx.userAgent, ctx.ip));
        if (isNew) {
          await email.sendNewDeviceAlert(user.email, `${ctx.userAgent} / ${ctx.ip ?? 'unknown'}`);
        }
      } catch {
        // best-effort: new-device alerting must never break login
      }
      return issueTokens(user.id);
    },
```
(review-driven: device/alert wrapped best-effort so touchDevice race can't 500 login)

Add the two new methods inside the returned object (next to `login`):
```ts
    async forgotPassword(emailAddr: string): Promise<void> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user) return; // silent — never reveal existence
      const raw = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(raw);
      await repo.createResetToken(user.id, tokenHash, new Date(Date.now() + 60 * 60 * 1000));
      const base = webOrigin;
      await email.sendPasswordReset(user.email, `${base}/reset?token=${raw}`);
    },

    async resetPassword(rawToken: string, newPassword: string): Promise<void> {
      const row = await repo.findResetToken(sha256(rawToken));
      if (!row || row.consumed_at || new Date(row.expires_at).getTime() < Date.now()) {
        throw new AppError('RESET_TOKEN_INVALID', 400, 'Invalid or expired reset token');
      }
      await repo.setPassword(row.user_id, await hashPassword(newPassword));
      await repo.consumeResetToken(row.id);
      await repo.revokeAllRefreshForUser(row.user_id);
    },
```
(`crypto`, `sha256`, `hashPassword`, `verifyPassword`, `issueTokens`, `AppError`, `EmailSender` are already imported/defined in this file from #0 Task 11; `crypto` is `import crypto from 'node:crypto'`.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/authService.test.ts -w apps/api`
Expected: PASS (existing 4 + 3 new).

- [ ] **Step 5: Run full env-independent suite**

Run: `npm test -w apps/api`
Expected: all green (no app.ts import yet; Task 8 introduces it). No regression.

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/modules/auth/auth.service.ts apps/api/test/unit/authService.test.ts
git commit -m "feat(api): forgot/reset password + login captcha gate + new-device alert"
```

---

### Task 8: auth.routes + CORS (build-only verification)

**Files:** Modify `apps/api/src/modules/auth/auth.routes.ts`, `apps/api/src/http/app.ts`

- [ ] **Step 1: Implement routes**

In `apps/api/src/modules/auth/auth.routes.ts`:

(a) Add imports:
```ts
import { ForgotPasswordRequest, ResetPasswordRequest } from '@levo/shared';
import { DevCaptchaVerifier } from '../../lib/captcha.js';
import { ResendEmailSender } from '../../lib/resendEmail.js';
```

(b) In `authRouter()`, replace the `svc = makeAuthService({...})` construction with env-driven provider selection:
```ts
  const emailSender = env.RESEND_API_KEY
    ? new ResendEmailSender(env.RESEND_API_KEY, env.RESEND_FROM ?? 'no-reply@levo.app')
    : new DevEmailSender();
  const svc = makeAuthService({
    repo: authRepo,
    email: emailSender,
    captcha: new DevCaptchaVerifier(),
    secrets: { access: env.JWT_ACCESS_SECRET, refresh: env.JWT_REFRESH_SECRET },
    webOrigin: env.WEB_ORIGIN ?? 'http://localhost:5173'
  });
```
(Keep the existing `import { DevEmailSender } from '../../lib/email.js';` — it is already imported in this file from #0 Task 13.)

(c) Replace the `/login` handler to pass ctx:
```ts
  r.post('/login', authRateLimit, validate(LoginRequest), async (req, res, next) => {
    try {
      res.json(await svc.login(req.body.email, req.body.password, {
        ip: req.ip ?? null,
        userAgent: req.header('user-agent') ?? '',
        captchaToken: req.body.captchaToken
      }));
    } catch (e) { next(e); }
  });
```
(Add `LoginRequest` to the existing `@levo/shared` import if not already there — it is imported in #0 Task 13.)

(d) Add the two new routes (after `/logout`, before `/me`):
```ts
  r.post('/forgot-password', authRateLimit, validate(ForgotPasswordRequest), async (req, res, next) => {
    try { await svc.forgotPassword(req.body.email); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.post('/reset-password', authRateLimit, validate(ResetPasswordRequest), async (req, res, next) => {
    try { await svc.resetPassword(req.body.token, req.body.password); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
```

- [ ] **Step 2: Add CORS to the app**

Replace `apps/api/src/http/app.ts` entirely with:
```ts
import express, { type Express, type RequestHandler } from 'express';
import { errorMiddleware } from './middleware/error.js';
import { requestId } from './middleware/requestId.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { env } from '../config/env.js';

const cors: RequestHandler = (req, res, next) => {
  const origin = env.WEB_ORIGIN ?? 'http://localhost:5173';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
  next();
};

export function createApp(): Express {
  const app = express();
  app.use(requestId);
  app.use(cors);
  app.use(express.json());
  app.get('/health', (_req, res) => { res.status(200).json({ status: 'ok' }); });
  app.use('/auth', authRouter());
  app.use(errorMiddleware);
  return app;
}
```

- [ ] **Step 3: Verify (build-only — see Pre-flight)**

Run: `npm run build -w apps/api`
Expected: exit 0 (tsc clean). Do NOT run `npm test` as the criterion — `app.ts` now imports `env.ts`; with placeholder `.env` it aborts by design until the destrave (same as #0 Task 13).

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/modules/auth/auth.routes.ts apps/api/src/http/app.ts
git commit -m "feat(api): forgot/reset routes, login ctx, provider select, CORS"
```

---

### Task 9: Frontend API client + token store + tests

**Files:** Modify `apps/web/package.json`; Create `apps/web/vitest.config.js`, `apps/web/.env.example`, `apps/web/src/lib/api.js`, `apps/web/src/lib/auth-store.js`, `apps/web/src/lib/api.test.js`, `apps/web/src/lib/auth-store.test.js`

- [ ] **Step 1: Add vitest to apps/web**

Modify `apps/web/package.json`: add `"test": "vitest run"` to `scripts`, and add to `devDependencies`: `"vitest": "^2.1.1"`. Then run `npm install` from repo root.

Create `apps/web/vitest.config.js`:
```js
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { environment: 'node', include: ['src/**/*.test.js'] }
});
```

Create `apps/web/.env.example`:
```
VITE_API_URL=http://localhost:3000
```

- [ ] **Step 2: Write failing tests**

Create `apps/web/src/lib/api.test.js`:
```js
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
```

Create `apps/web/src/lib/auth-store.test.js`:
```js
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -w apps/web`
Expected: FAIL — cannot resolve `./api.js` / `./auth-store.js`.

- [ ] **Step 4: Implement**

Create `apps/web/src/lib/api.js`:
```js
const BASE = import.meta.env?.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message || code);
    this.code = code;
    this.status = status;
  }
}

async function handle(res) {
  if (res.ok) return res.json();
  let body = {};
  try { body = await res.json(); } catch { /* non-json */ }
  const err = body && body.error ? body.error : {};
  throw new ApiError(err.code || 'UNKNOWN', err.message || 'Request failed', res.status);
}

export async function apiPost(path, body, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;
  const res = await fetch(BASE + path, { method: 'POST', headers, body: JSON.stringify(body) });
  return handle(res);
}

export async function apiGet(path, opts = {}) {
  const headers = {};
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;
  const res = await fetch(BASE + path, { method: 'GET', headers });
  return handle(res);
}
```

Create `apps/web/src/lib/auth-store.js`:
```js
import { apiPost, ApiError } from './api.js';

const AK = 'levo.access';
const RK = 'levo.refresh';

export function setTokens({ accessToken, refreshToken }) {
  localStorage.setItem(AK, accessToken);
  localStorage.setItem(RK, refreshToken);
}
export function getAccess() { return localStorage.getItem(AK); }
export function getRefresh() { return localStorage.getItem(RK); }
export function clearTokens() {
  localStorage.removeItem(AK);
  localStorage.removeItem(RK);
}

export async function withAuthRetry(call) {
  try {
    return await call(getAccess());
  } catch (e) {
    const isAuth = e instanceof ApiError && (e.status === 401 || e.code === 'AUTH_REQUIRED');
    if (!isAuth) throw e;
    const refreshToken = getRefresh();
    if (!refreshToken) throw e;
    const tokens = await apiPost('/auth/refresh', { refreshToken });
    setTokens(tokens);
    return call(getAccess());
  }
}

export async function logout() {
  const refreshToken = getRefresh();
  try {
    if (refreshToken) await apiPost('/auth/logout', { refreshToken });
  } catch {
    /* best-effort: always clear local tokens */
  } finally {
    clearTokens();
  }
}
```
(final-review: spec §6/§8 — added withAuthRetry+logout & tests)

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -w apps/web`
Expected: PASS (api 2 + auth-store 1).

- [ ] **Step 6: Verify web still builds**

Run: `npm run build -w apps/web`
Expected: exit 0 (the new lib files don't break the Vite build).

- [ ] **Step 7: Commit**

```bash
git add apps/web/package.json apps/web/vitest.config.js apps/web/.env.example apps/web/src/lib package-lock.json
git commit -m "feat(web): API client + token store + vitest"
```

---

### Task 10: Wire the 4 auth screens to the API

**Files:** Modify `apps/web/src/screens/AuthExtras.jsx` (ScreenForgotPassword, ScreenResetPassword), `apps/web/src/screens/Onboarding.jsx` (ScreenLogin, ScreenOTP)

These screens are presentational and currently call `onContinue` directly on the primary button. The wiring contract is identical for all four: convert the relevant `<Input>`s to controlled React state, add an async submit handler that calls the API, show the error message on `ApiError`, and call `onContinue()` only on success. The `<Input>` component accepts standard props (`value`, `onChange`, `type`, `placeholder`); replace any `defaultValue` with `value` + `onChange`. Keep all styling/markup otherwise unchanged.

- [ ] **Step 1: Wire `ScreenForgotPassword` (worked reference implementation)**

In `apps/web/src/screens/AuthExtras.jsx`, at the top ensure:
```jsx
import { useState } from 'react';
import { apiPost, ApiError } from '../lib/api.js';
```
Rewrite `ScreenForgotPassword` so the email `<Input>` is controlled and the primary `<Button>` submits:
```jsx
function ScreenForgotPassword({ onContinue, onBack }) {
  const [email, setEmail] = useState('mariana@email.com');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true); setError('');
    try {
      await apiPost('/auth/forgot-password', { email });
      onContinue();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Falha de conexão');
    } finally { setBusy(false); }
  }
  // ... keep the existing JSX structure; replace the email <Input> with:
  //   <Input type="email" value={email} onChange={(ev)=>setEmail(ev.target.value)} placeholder="seu@email.com" />
  // replace the primary <Button ... onClick={onContinue}> with onClick={submit} and disabled={busy};
  // render {error && <p style={{color:'var(--danger,#c00)'}}>{error}</p>} above the button.
  // (Preserve all surrounding layout, IconButton back button -> onBack, headings.)
}
```
Apply exactly that pattern to the actual JSX already in the function (read the current body, swap the email input to controlled, swap the button handler, inject the error line). Do not change unrelated markup.

- [ ] **Step 2: Wire `ScreenResetPassword`**

Same file. Add controlled state for the two password fields (`pw`, `pw2`) and a `token` (read from `new URLSearchParams(window.location.search).get('token') || ''`). On submit: if `pw !== pw2` set error "As senhas não coincidem"; else `await apiPost('/auth/reset-password', { token, password: pw })` then `onContinue()`, catching `ApiError` (e.g. `RESET_TOKEN_INVALID` → show message). Replace the two password `<Input defaultValue=...>` with controlled `value`/`onChange`; primary `<Button>` `onClick={submit}` `disabled={busy}`; render the error line. Preserve markup.

- [ ] **Step 3: Wire `ScreenLogin`**

In `apps/web/src/screens/Onboarding.jsx` add at top:
```jsx
import { apiPost, ApiError } from '../lib/api.js';
import { setTokens } from '../lib/auth-store.js';
```
(`useState` is already imported as `useStateOnboarding`.) In `ScreenLogin`, add controlled state for `email`, `password`, and `captcha` (string, default ''), plus `error`/`busy`. On submit:
```jsx
async function submit() {
  setBusy(true); setError('');
  try {
    const t = await apiPost('/auth/login', { email, password, captchaToken: captcha || undefined });
    setTokens(t);
    onContinue();
  } catch (e) {
    if (e instanceof ApiError && e.code === 'CAPTCHA_REQUIRED') { setNeedCaptcha(true); setError('Confirme que você não é um robô'); }
    else setError(e instanceof ApiError ? e.message : 'Falha de conexão');
  } finally { setBusy(false); }
}
```
Add a `needCaptcha` state; when true render a simple `<Input value={captcha} onChange=... placeholder="captcha (dev: qualquer texto)" />` above the button (the dev CaptchaVerifier accepts any non-empty value). Convert the email/password `<Input defaultValue=...>` to controlled. Primary `<Button>` → `onClick={submit}` `disabled={busy}`. Render `error`. Keep the signup/login `mode` toggle markup and all other layout intact (note: registration via `/auth/register` is out of this slice's wiring scope — only the login path is wired; leave the signup branch calling `onContinue` as before).

- [ ] **Step 4: Wire `ScreenOTP`**

Same file. Add controlled state for the 6-digit `code` (the screen shows individual digit boxes — collect them into one string; if the existing markup uses N separate inputs, back them with an array state and join). The email for verification is not collected on this screen; accept it via a module-level note: use `window.__levoSignupEmail` if set by ScreenLogin signup, else fall back to a controlled email input added above the code boxes (placeholder "seu@email.com"). On submit: `await apiPost('/auth/verify-email', { email, code })` then `onContinue()`, catching `ApiError`. Add a small dev hint line: "Em desenvolvimento, o código aparece no log do servidor da API." Preserve the digit-box visual layout. Primary `<Button>` → `onClick={submit}` `disabled={busy}`; render error.

- [ ] **Step 5: Verify build + frontend unit tests**

Run: `npm run build -w apps/web`
Expected: exit 0 (screens compile; controlled inputs valid JSX).
Run: `npm test -w apps/web`
Expected: PASS (api 2 + auth-store 5 — unchanged; no screen tests added: screen behaviour is covered by the deferred live FE↔BE verification).

Note (final-review): ScreenLogin primary button label is mode-aware (`mode === 'login'` → "Entrar", else "Criar conta"). ScreenForgotPassword copy updated to say "1 hora" (was "15 minutos") to match the backend's 1-hour reset token TTL.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/screens/AuthExtras.jsx apps/web/src/screens/Onboarding.jsx
git commit -m "feat(web): wire login/otp/forgot/reset screens to the auth API"
```

---

## Self-Review

**1. Spec coverage:**
- Spec §1/§3 migration 0002 (3 tables, RLS) → Task 1. §1/§4 EmailSender +2 methods + ResendEmailSender seam → Tasks 3,5. §4 CaptchaVerifier seam → Task 4. §3/§5 repo methods → Task 6. §5 forgotPassword/resetPassword/login ctx (captcha gate after 3 fails in 15min window, new-device alert) → Task 7. §5 routes + provider select by env + AppError codes → Tasks 3,8. §6 frontend api/auth-store + CORS + .env.example → Tasks 8,9. §6 wire 4 screens → Task 10. §7 error envelope → Task 9 (ApiError). §8 tests (unit/fake; FE unit) → Tasks 2–7,9; live e2e deferred per §8/§9 → stated in Pre-flight + Tasks 8/10.
- Gap check: §2 "revoke all refresh on reset" → Task 7 `revokeAllRefreshForUser`. §2 15-min window + HTTP 403 → Task 7 (`FAILURE_WINDOW_MS`, `AppError('CAPTCHA_REQUIRED',403,...)`). No uncovered requirement. Phone-OTP correctly absent (out of scope).

**2. Placeholder scan:** No TBD/TODO. Task 10 intentionally gives a complete worked reference (Step 1) plus an explicit identical contract for the other 3 screens because the pre-existing screen JSX must be read and adapted in place rather than blindly replaced — the pattern, handlers, state, and exact API calls are fully specified (not "handle it"). All code steps include code.

**3. Type/name consistency:** `AuthDeps` gains `captcha: CaptchaVerifier` (Task 7) consumed in Task 8 router (`new DevCaptchaVerifier()`). `login(email,password,ctx)` signature (Task 7) matches the Task 8 route call (`{ip,userAgent,captchaToken}`) and the Task 7 tests. `EmailSender` 3-method interface (Task 3) is what `ResendEmailSender` (Task 5) and `DevEmailSender` implement and `AuthDeps.email` expects. `ApiError`/`apiPost`/`setTokens` names consistent between Task 9 definitions and Task 10 usage. `AppError` codes `CAPTCHA_REQUIRED`/`RESET_TOKEN_INVALID` added in Task 3, thrown in Task 7. Repo method names (Task 6) match the Task 7 fake + service calls. `@levo/shared` `ForgotPasswordRequest`/`ResetPasswordRequest`/`LoginRequest.captchaToken` (Task 2) match Task 8 imports.

No issues outstanding.
