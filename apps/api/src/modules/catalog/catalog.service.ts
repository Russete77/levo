import type {
  CatalogRepo, EstablishmentRow, ProductRow
} from './catalog.repository.js';
import { AppError } from '../../errors/AppError.js';
import { commissionBpsForVolume } from '../../lib/commission.js';
import { isOpenNow, isWithinWindow, type HoursJson } from '../../lib/catalogTime.js';
import type {
  CreateEstablishmentRequest, UpdateEstablishmentRequest,
  CreateProductRequest, UpdateProductRequest
} from '@levo/shared';

export interface CatalogDeps {
  repo: CatalogRepo;
  now: () => Date;
}

const BOOST_DAYS = 30;
const BOOST_RANK: Record<string, number> = { ouro: 3, prata: 2, bronze: 1 };

export interface CatalogListItem {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  photoUrls: string[];
  open: boolean;
  boostPlan: 'bronze' | 'prata' | 'ouro' | null;
}

export interface CatalogProductView {
  id: string;
  name: string;
  priceCents: number;
  description: string | null;
  category: string | null;
  photoUrl: string | null;
  availableNow: boolean;
}

export interface CatalogEstablishmentDetail {
  establishment: CatalogListItem & { commissionBps: number };
  products: CatalogProductView[];
}

export function makeCatalogService(deps: CatalogDeps) {
  const { repo, now } = deps;

  async function ownedOrThrow(ownerUserId: string, id: string): Promise<EstablishmentRow> {
    const est = await repo.getEstablishmentById(id);
    if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
    if (est.owner_user_id !== ownerUserId) {
      throw new AppError('NOT_ESTABLISHMENT_OWNER', 403, 'Not the establishment owner');
    }
    return est;
  }

  function availabilityPatch(
    from: string | undefined, to: string | undefined
  ): { available_from: string | null; available_to: string | null } {
    const hasFrom = from !== undefined;
    const hasTo = to !== undefined;
    if (hasFrom !== hasTo) {
      throw new AppError('VALIDATION', 400, 'availableFrom and availableTo must be set together');
    }
    return { available_from: from ?? null, available_to: to ?? null };
  }

  return {
    async createEstablishment(ownerUserId: string, req: CreateEstablishmentRequest): Promise<EstablishmentRow> {
      const est = await repo.createEstablishment(ownerUserId, {
        name: req.name,
        cnpj: req.cnpj ?? null,
        pix_key: req.pixKey ?? null,
        description: req.description ?? null,
        category: req.category ?? null,
        photo_urls: req.photoUrls ?? []
      });
      await repo.setUserRoleIfCustomer(ownerUserId);
      return est;
    },

    async updateEstablishment(
      ownerUserId: string, id: string, req: UpdateEstablishmentRequest
    ): Promise<void> {
      const est = await ownedOrThrow(ownerUserId, id);
      const patch: Record<string, unknown> = {};
      if (req.name !== undefined) patch.name = req.name;
      if (req.cnpj !== undefined) patch.cnpj = req.cnpj;
      if (req.pixKey !== undefined) patch.pix_key = req.pixKey;
      if (req.description !== undefined) patch.description = req.description;
      if (req.category !== undefined) patch.category = req.category;
      if (req.photoUrls !== undefined) patch.photo_urls = req.photoUrls;
      if (est.status === 'rejected') {
        patch.status = 'draft';
        patch.rejected_reason = null;
      }
      await repo.updateEstablishment(id, patch);
    },

    async submitEstablishment(ownerUserId: string, id: string): Promise<void> {
      const est = await ownedOrThrow(ownerUserId, id);
      const activeProducts = await repo.countActiveProducts(id);
      const ready =
        activeProducts >= 5 &&
        est.photo_urls.length >= 3 &&
        !!est.cnpj && est.cnpj.trim() !== '' &&
        !!est.pix_key && est.pix_key.trim() !== '';
      if (!ready) {
        throw new AppError(
          'ESTABLISHMENT_NOT_READY', 422,
          'Need >=5 active products, 3 photos, CNPJ and PIX before submitting'
        );
      }
      await repo.updateEstablishment(id, {
        status: 'pending',
        submitted_at: now().toISOString()
      });
    },

    async listMine(ownerUserId: string): Promise<EstablishmentRow[]> {
      return repo.listEstablishmentsByOwner(ownerUserId);
    },

    async addProduct(
      ownerUserId: string, estId: string, req: CreateProductRequest
    ): Promise<ProductRow> {
      await ownedOrThrow(ownerUserId, estId);
      const av = availabilityPatch(req.availableFrom, req.availableTo);
      return repo.createProduct(estId, {
        name: req.name,
        price_cents: req.priceCents,
        description: req.description ?? null,
        category: req.category ?? null,
        photo_url: req.photoUrl ?? null,
        available_from: av.available_from,
        available_to: av.available_to
      });
    },

    async updateProduct(
      ownerUserId: string, estId: string, pid: string, req: UpdateProductRequest
    ): Promise<void> {
      await ownedOrThrow(ownerUserId, estId);
      const product = await repo.getProduct(pid);
      if (!product || product.establishment_id !== estId) {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      const patch: Record<string, unknown> = {};
      if (req.name !== undefined) patch.name = req.name;
      if (req.priceCents !== undefined) patch.price_cents = req.priceCents;
      if (req.description !== undefined) patch.description = req.description;
      if (req.category !== undefined) patch.category = req.category;
      if (req.photoUrl !== undefined) patch.photo_url = req.photoUrl;
      if (req.active !== undefined) patch.active = req.active;
      if (req.availableFrom !== undefined || req.availableTo !== undefined) {
        const av = availabilityPatch(req.availableFrom, req.availableTo);
        patch.available_from = av.available_from;
        patch.available_to = av.available_to;
      }
      await repo.updateProduct(pid, patch);
    },

    async removeProduct(ownerUserId: string, estId: string, pid: string): Promise<void> {
      await ownedOrThrow(ownerUserId, estId);
      const product = await repo.getProduct(pid);
      if (!product || product.establishment_id !== estId) {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      await repo.updateProduct(pid, { active: false });
    },

    async listPending(status = 'pending'): Promise<EstablishmentRow[]> {
      return repo.listEstablishmentsByStatus(status);
    },

    async approve(id: string): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      if (est.status !== 'pending') {
        throw new AppError('INVALID_STATE', 409, 'Only pending establishments can be approved');
      }
      await repo.updateEstablishment(id, { status: 'approved', approved_at: now().toISOString() });
    },

    async reject(id: string, reason: string): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      if (est.status !== 'pending') {
        throw new AppError('INVALID_STATE', 409, 'Only pending establishments can be rejected');
      }
      await repo.updateEstablishment(id, { status: 'rejected', rejected_reason: reason });
    },

    // cap. 6.3 — volume input comes from #3 Pedidos / #4 Pagamentos later;
    // here it is a parameter so the tier logic is testable now.
    async recomputeCommission(id: string, monthlyVolumeCents: number): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      await repo.updateEstablishment(id, { commission_bps: commissionBpsForVolume(monthlyVolumeCents) });
    },

    async requestBoost(ownerUserId: string, id: string, plan: string): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      if (!(plan in BOOST_RANK)) {
        throw new AppError('BOOST_PLAN_INVALID', 400, 'Unknown boost plan');
      }
      const startsAt = now();
      const expiresAt = new Date(startsAt.getTime() + BOOST_DAYS * 24 * 60 * 60 * 1000);
      // TODO(#4): charge the monthly boost price (Bronze R$79 / Prata R$129 / Ouro R$199) via Payments.
      await repo.createBoost(id, plan, startsAt, expiresAt);
    },

    async cancelBoost(ownerUserId: string, id: string): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      await repo.cancelActiveBoost(id);
    },

    async pause(ownerUserId: string, id: string, minutes: number): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      const until = new Date(now().getTime() + minutes * 60 * 1000);
      await repo.updateEstablishment(id, { paused_until: until.toISOString() });
    },

    async setHours(ownerUserId: string, id: string, hours: HoursJson): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      await repo.updateEstablishment(id, { hours_json: hours });
    },

    async listCatalog(
      filter: { category?: string; openNow?: boolean }
    ): Promise<CatalogListItem[]> {
      const clock = now();
      const ests = await repo.listApprovedEstablishments();
      const boosts = await repo.listActiveBoosts(clock);
      const boostByEst = new Map<string, string>();
      for (const b of boosts) {
        const existing = boostByEst.get(b.establishment_id);
        if (!existing || BOOST_RANK[b.plan] > BOOST_RANK[existing]) {
          boostByEst.set(b.establishment_id, b.plan);
        }
      }
      let items = ests.map((e) => ({
        id: e.id,
        name: e.name,
        category: e.category,
        description: e.description,
        photoUrls: e.photo_urls,
        open: isOpenNow(e.hours_json as HoursJson, e.paused_until, clock),
        boostPlan: (boostByEst.get(e.id) ?? null) as CatalogListItem['boostPlan']
      }));
      if (filter.category) items = items.filter((e) => e.category === filter.category);
      if (filter.openNow) items = items.filter((e) => e.open);
      items.sort((a, b) => {
        const ra = a.boostPlan ? BOOST_RANK[a.boostPlan] : 0;
        const rb = b.boostPlan ? BOOST_RANK[b.boostPlan] : 0;
        if (ra !== rb) return rb - ra;
        return a.name.localeCompare(b.name);
      });
      return items;
    },

    async getCatalogEstablishment(id: string): Promise<CatalogEstablishmentDetail> {
      const clock = now();
      const e = await repo.getEstablishmentById(id);
      if (!e || e.status !== 'approved') {
        throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      }
      const boost = await repo.getActiveBoost(id, clock);
      const products = await repo.listActiveProducts(id);
      return {
        establishment: {
          id: e.id,
          name: e.name,
          category: e.category,
          description: e.description,
          photoUrls: e.photo_urls,
          open: isOpenNow(e.hours_json as HoursJson, e.paused_until, clock),
          boostPlan: (boost?.plan ?? null) as CatalogListItem['boostPlan'],
          commissionBps: e.commission_bps
        },
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          priceCents: p.price_cents,
          description: p.description,
          category: p.category,
          photoUrl: p.photo_url,
          availableNow: isWithinWindow(p.available_from, p.available_to, clock)
        }))
      };
    },

    async getCatalogProduct(pid: string): Promise<CatalogProductView> {
      const clock = now();
      const p = await repo.getProduct(pid);
      if (!p || !p.active) throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      const e = await repo.getEstablishmentById(p.establishment_id);
      if (!e || e.status !== 'approved') {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      return {
        id: p.id,
        name: p.name,
        priceCents: p.price_cents,
        description: p.description,
        category: p.category,
        photoUrl: p.photo_url,
        availableNow: isWithinWindow(p.available_from, p.available_to, clock)
      };
    }
  };
}
