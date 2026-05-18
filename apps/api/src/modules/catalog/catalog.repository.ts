import { db } from '../../db/supabase.js';

export interface EstablishmentRow {
  id: string;
  owner_user_id: string;
  cnpj: string | null;
  name: string;
  pix_key: string | null;
  status: string;
  commission_bps: number;
  description: string | null;
  category: string | null;
  photo_urls: string[];
  hours_json: Record<string, { open: string; close: string }[]>;
  paused_until: string | null;
  rejected_reason: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface ProductRow {
  id: string;
  establishment_id: string;
  name: string;
  price_cents: number;
  photo_url: string | null;
  active: boolean;
  description: string | null;
  category: string | null;
  available_from: string | null;
  available_to: string | null;
  created_at: string;
}

export interface BoostRow {
  id: string;
  establishment_id: string;
  plan: 'bronze' | 'prata' | 'ouro';
  starts_at: string;
  expires_at: string;
  status: 'active' | 'cancelled' | 'expired';
  created_at: string;
}

const EST_COLS =
  'id,owner_user_id,cnpj,name,pix_key,status,commission_bps,description,category,photo_urls,hours_json,paused_until,rejected_reason,submitted_at,approved_at,created_at';
const PROD_COLS =
  'id,establishment_id,name,price_cents,photo_url,active,description,category,available_from,available_to,created_at';

export interface CatalogRepo {
  createEstablishment(ownerUserId: string, f: {
    name: string; cnpj: string | null; pix_key: string | null;
    description: string | null; category: string | null; photo_urls: string[];
  }): Promise<EstablishmentRow>;
  getEstablishmentById(id: string): Promise<EstablishmentRow | null>;
  updateEstablishment(id: string, patch: Record<string, unknown>): Promise<void>;
  listEstablishmentsByOwner(ownerUserId: string): Promise<EstablishmentRow[]>;
  listEstablishmentsByStatus(status: string): Promise<EstablishmentRow[]>;
  listApprovedEstablishments(): Promise<EstablishmentRow[]>;
  countActiveProducts(estId: string): Promise<number>;
  listActiveProducts(estId: string): Promise<ProductRow[]>;
  createProduct(estId: string, f: {
    name: string; price_cents: number; description: string | null;
    category: string | null; photo_url: string | null;
    available_from: string | null; available_to: string | null;
  }): Promise<ProductRow>;
  getProduct(pid: string): Promise<ProductRow | null>;
  updateProduct(pid: string, patch: Record<string, unknown>): Promise<void>;
  createBoost(estId: string, plan: string, startsAt: Date, expiresAt: Date): Promise<void>;
  getActiveBoost(estId: string, now: Date): Promise<BoostRow | null>;
  cancelActiveBoost(estId: string): Promise<void>;
  listActiveBoosts(now: Date): Promise<BoostRow[]>;
  setUserRoleIfCustomer(userId: string): Promise<void>;
  getUserRole(userId: string): Promise<string | null>;
}

export const catalogRepo: CatalogRepo = {
  async createEstablishment(ownerUserId, f) {
    const { data, error } = await db.from('establishments')
      .insert({
        owner_user_id: ownerUserId, name: f.name, cnpj: f.cnpj, pix_key: f.pix_key,
        description: f.description, category: f.category, photo_urls: f.photo_urls,
        status: 'draft'
      })
      .select(EST_COLS).single();
    if (error) throw error;
    return data as EstablishmentRow;
  },

  async getEstablishmentById(id) {
    const { data } = await db.from('establishments').select(EST_COLS).eq('id', id).maybeSingle();
    return (data as EstablishmentRow) ?? null;
  },

  async updateEstablishment(id, patch) {
    const { error } = await db.from('establishments').update(patch).eq('id', id);
    if (error) throw error;
  },

  async listEstablishmentsByOwner(ownerUserId) {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('owner_user_id', ownerUserId).order('created_at', { ascending: false });
    return (data as EstablishmentRow[]) ?? [];
  },

  async listEstablishmentsByStatus(status) {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('status', status).order('submitted_at', { ascending: true });
    return (data as EstablishmentRow[]) ?? [];
  },

  async listApprovedEstablishments() {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('status', 'approved').order('name', { ascending: true });
    return (data as EstablishmentRow[]) ?? [];
  },

  async countActiveProducts(estId) {
    const { count } = await db.from('products')
      .select('id', { count: 'exact', head: true })
      .eq('establishment_id', estId).eq('active', true);
    return count ?? 0;
  },

  async listActiveProducts(estId) {
    const { data } = await db.from('products').select(PROD_COLS)
      .eq('establishment_id', estId).eq('active', true)
      .order('created_at', { ascending: true });
    return (data as ProductRow[]) ?? [];
  },

  async createProduct(estId, f) {
    const { data, error } = await db.from('products')
      .insert({
        establishment_id: estId, name: f.name, price_cents: f.price_cents,
        description: f.description, category: f.category, photo_url: f.photo_url,
        available_from: f.available_from, available_to: f.available_to, active: true
      })
      .select(PROD_COLS).single();
    if (error) throw error;
    return data as ProductRow;
  },

  async getProduct(pid) {
    const { data } = await db.from('products').select(PROD_COLS).eq('id', pid).maybeSingle();
    return (data as ProductRow) ?? null;
  },

  async updateProduct(pid, patch) {
    const { error } = await db.from('products').update(patch).eq('id', pid);
    if (error) throw error;
  },

  async createBoost(estId, plan, startsAt, expiresAt) {
    const { error } = await db.from('establishment_boost')
      .insert({
        establishment_id: estId, plan,
        starts_at: startsAt.toISOString(), expires_at: expiresAt.toISOString(),
        status: 'active'
      });
    if (error) throw error;
  },

  async getActiveBoost(estId, now) {
    const { data } = await db.from('establishment_boost').select('*')
      .eq('establishment_id', estId).eq('status', 'active')
      .gt('expires_at', now.toISOString())
      .order('expires_at', { ascending: false }).limit(1).maybeSingle();
    return (data as BoostRow) ?? null;
  },

  async cancelActiveBoost(estId) {
    const { error } = await db.from('establishment_boost')
      .update({ status: 'cancelled' })
      .eq('establishment_id', estId).eq('status', 'active');
    if (error) throw error;
  },

  async listActiveBoosts(now) {
    const { data } = await db.from('establishment_boost').select('*')
      .eq('status', 'active').gt('expires_at', now.toISOString());
    return (data as BoostRow[]) ?? [];
  },

  async setUserRoleIfCustomer(userId) {
    const { error } = await db.from('users')
      .update({ role: 'merchant' }).eq('id', userId).eq('role', 'customer');
    if (error) throw error;
  },

  async getUserRole(userId) {
    const { data } = await db.from('users').select('role').eq('id', userId).maybeSingle();
    return (data as { role: string } | null)?.role ?? null;
  }
};
