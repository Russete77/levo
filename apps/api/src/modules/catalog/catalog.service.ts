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
    }
  };
}
