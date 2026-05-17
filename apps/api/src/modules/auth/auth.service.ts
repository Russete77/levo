import crypto from 'node:crypto';
import type { authRepo } from './auth.repository.js';
import type { EmailSender } from '../../lib/email.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { signAccess, signRefresh, verifyRefresh } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';
import type { TokenPair } from '@levo/shared';

export interface AuthDeps {
  repo: typeof authRepo;
  email: EmailSender;
  secrets: { access: string; refresh: string };
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}
function sixDigitCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function makeAuthService(deps: AuthDeps) {
  const { repo, email, secrets } = deps;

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

    async login(emailAddr: string, password: string): Promise<TokenPair> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        throw new AppError('AUTH_INVALID_CREDENTIALS', 401, 'Invalid credentials');
      }
      return issueTokens(user.id);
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
