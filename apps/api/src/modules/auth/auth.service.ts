import crypto from 'node:crypto';
import type { authRepo } from './auth.repository.js';
import type { EmailSender } from '../../lib/email.js';
import type { CaptchaVerifier } from '../../lib/captcha.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { signAccess, signRefresh, verifyRefresh } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';
import type { TokenPair } from '@levo/shared';

export interface AuthDeps {
  repo: typeof authRepo;
  email: EmailSender;
  captcha: CaptchaVerifier;
  secrets: { access: string; refresh: string };
}

export interface LoginCtx { ip: string | null; userAgent: string; captchaToken?: string; }

const CAPTCHA_AFTER = 3;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

function deviceHash(userAgent: string, ip: string | null): string {
  return crypto.createHash('sha256').update(`${userAgent}|${ip ?? ''}`).digest('hex');
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}
function sixDigitCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function makeAuthService(deps: AuthDeps) {
  const { repo, email, captcha, secrets } = deps;

  async function issueTokens(userId: string): Promise<TokenPair> {
    const accessToken = signAccess({ sub: userId }, secrets.access);
    // jti makes each refresh token unique within a 1s window; cast satisfies TokenClaims (sub) without widening jwt.ts
    const refreshToken = signRefresh(
      { sub: userId, jti: crypto.randomUUID() } as { sub: string },
      secrets.refresh
    );
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await repo.storeRefresh(userId, sha256(refreshToken), expires);
    return { accessToken, refreshToken };
  }

  return {
    async register(emailAddr: string, password: string, fullName: string): Promise<void> {
      if (await repo.findUserByEmail(emailAddr)) {
        throw new AppError('EMAIL_TAKEN', 409, 'Email already registered');
      }
      const user = await repo.createUser(emailAddr, await hashPassword(password), fullName);
      const code = sixDigitCode();
      await repo.insertCode(user.id, code, new Date(Date.now() + 15 * 60 * 1000));
      await email.sendVerificationCode(emailAddr, code);
    },

    async verifyEmail(emailAddr: string, code: string): Promise<void> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user) throw new AppError('CODE_INVALID', 400, 'Invalid code');
      const row = await repo.findActiveCode(user.id, code);
      if (!row) throw new AppError('CODE_INVALID', 400, 'Invalid code');
      if (new Date(row.expires_at).getTime() < Date.now()) {
        throw new AppError('CODE_EXPIRED', 400, 'Code expired');
      }
      await repo.consumeCode(row.id);
      await repo.markEmailVerified(user.id);
    },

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

    async forgotPassword(emailAddr: string): Promise<void> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user) return; // silent — never reveal existence
      const raw = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(raw);
      await repo.createResetToken(user.id, tokenHash, new Date(Date.now() + 60 * 60 * 1000));
      const base = process.env.WEB_ORIGIN ?? 'http://localhost:5173';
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

    async refresh(refreshToken: string): Promise<TokenPair> {
      let sub: string;
      try { sub = verifyRefresh(refreshToken, secrets.refresh).sub; }
      catch { throw new AppError('REFRESH_INVALID', 401, 'Invalid refresh token'); }
      const row = await repo.findRefresh(sha256(refreshToken));
      if (!row || row.revoked_at || new Date(row.expires_at).getTime() < Date.now()) {
        throw new AppError('REFRESH_INVALID', 401, 'Invalid refresh token');
      }
      await repo.revokeRefresh(row.id);
      return issueTokens(sub);
    },

    async logout(refreshToken: string): Promise<void> {
      const row = await repo.findRefresh(sha256(refreshToken));
      if (row && !row.revoked_at) await repo.revokeRefresh(row.id);
    },

    async me(userId: string) {
      const user = await repo.findUserById(userId);
      if (!user) throw new AppError('AUTH_REQUIRED', 401, 'Not authenticated');
      return {
        id: user.id, email: user.email, fullName: user.full_name,
        emailVerified: !!user.email_verified_at
      };
    }
  };
}
