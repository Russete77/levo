import { db } from '../../db/supabase.js';

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  email_verified_at: string | null;
}

export const authRepo = {
  async findUserByEmail(email: string): Promise<UserRow | null> {
    const { data } = await db.from('users')
      .select('id,email,password_hash,full_name,email_verified_at')
      .eq('email', email).maybeSingle();
    return (data as UserRow) ?? null;
  },

  async findUserById(id: string): Promise<UserRow | null> {
    const { data } = await db.from('users')
      .select('id,email,password_hash,full_name,email_verified_at')
      .eq('id', id).maybeSingle();
    return (data as UserRow) ?? null;
  },

  async createUser(email: string, passwordHash: string, fullName: string): Promise<UserRow> {
    const { data, error } = await db.from('users')
      .insert({ email, password_hash: passwordHash, full_name: fullName })
      .select('id,email,password_hash,full_name,email_verified_at').single();
    if (error) throw error;
    return data as UserRow;
  },

  async insertCode(userId: string, code: string, expiresAt: Date): Promise<void> {
    const { error } = await db.from('email_verification_codes')
      .insert({ user_id: userId, code, expires_at: expiresAt.toISOString() });
    if (error) throw error;
  },

  async findActiveCode(userId: string, code: string) {
    const { data } = await db.from('email_verification_codes')
      .select('id,expires_at,consumed_at')
      .eq('user_id', userId).eq('code', code)
      .is('consumed_at', null).maybeSingle();
    return data as { id: string; expires_at: string; consumed_at: string | null } | null;
  },

  async consumeCode(id: string): Promise<void> {
    const { error } = await db.from('email_verification_codes')
      .update({ consumed_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async markEmailVerified(userId: string): Promise<void> {
    const { error } = await db.from('users')
      .update({ email_verified_at: new Date().toISOString() }).eq('id', userId);
    if (error) throw error;
  },

  async storeRefresh(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    const { error } = await db.from('refresh_tokens')
      .insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt.toISOString() });
    if (error) throw error;
  },

  async findRefresh(tokenHash: string) {
    const { data } = await db.from('refresh_tokens')
      .select('id,user_id,expires_at,revoked_at')
      .eq('token_hash', tokenHash).maybeSingle();
    return data as { id: string; user_id: string; expires_at: string; revoked_at: string | null } | null;
  },

  async revokeRefresh(id: string): Promise<void> {
    const { error } = await db.from('refresh_tokens')
      .update({ revoked_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async deleteUserByEmail(email: string): Promise<void> {
    await db.from('users').delete().eq('email', email);
  },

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
};
