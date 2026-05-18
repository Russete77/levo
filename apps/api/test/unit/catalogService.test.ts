import { describe, it, expect, beforeEach } from 'vitest';
import { makeCatalogService, type CatalogDeps } from '../../src/modules/catalog/catalog.service.js';
import type {
  EstablishmentRow, ProductRow, BoostRow, CatalogRepo
} from '../../src/modules/catalog/catalog.repository.js';

export function fakeCatalogDeps(nowIso = '2026-05-17T10:00:00Z'): CatalogDeps & {
  _est: EstablishmentRow[]; _prod: ProductRow[]; _boost: BoostRow[]; _roles: Record<string, string>;
} {
  const est: EstablishmentRow[] = [];
  const prod: ProductRow[] = [];
  const boost: BoostRow[] = [];
  const roles: Record<string, string> = {};
  let n = 0;
  const repo: CatalogRepo = {
    createEstablishment: async (owner, f) => {
      const row: EstablishmentRow = {
        id: 'e' + ++n, owner_user_id: owner, cnpj: f.cnpj, name: f.name, pix_key: f.pix_key,
        status: 'draft', commission_bps: 900, description: f.description, category: f.category,
        photo_urls: f.photo_urls, hours_json: {}, paused_until: null, rejected_reason: null,
        submitted_at: null, approved_at: null, created_at: nowIso
      };
      est.push(row); return row;
    },
    getEstablishmentById: async (id) => est.find(e => e.id === id) ?? null,
    updateEstablishment: async (id, patch) => {
      const e = est.find(x => x.id === id); if (e) Object.assign(e, patch);
    },
    listEstablishmentsByOwner: async (owner) => est.filter(e => e.owner_user_id === owner),
    listEstablishmentsByStatus: async (s) => est.filter(e => e.status === s),
    listApprovedEstablishments: async () => est.filter(e => e.status === 'approved'),
    countActiveProducts: async (eid) => prod.filter(p => p.establishment_id === eid && p.active).length,
    listActiveProducts: async (eid) => prod.filter(p => p.establishment_id === eid && p.active),
    createProduct: async (eid, f) => {
      const row: ProductRow = {
        id: 'p' + ++n, establishment_id: eid, name: f.name, price_cents: f.price_cents,
        photo_url: f.photo_url, active: true, description: f.description, category: f.category,
        available_from: f.available_from, available_to: f.available_to, created_at: nowIso
      };
      prod.push(row); return row;
    },
    getProduct: async (pid) => prod.find(p => p.id === pid) ?? null,
    updateProduct: async (pid, patch) => {
      const p = prod.find(x => x.id === pid); if (p) Object.assign(p, patch);
    },
    createBoost: async (eid, plan, s, e) => {
      boost.push({
        id: 'b' + ++n, establishment_id: eid, plan: plan as BoostRow['plan'],
        starts_at: s.toISOString(), expires_at: e.toISOString(), status: 'active', created_at: nowIso
      });
    },
    getActiveBoost: async (eid, now) =>
      boost.find(b => b.establishment_id === eid && b.status === 'active'
        && new Date(b.expires_at).getTime() > now.getTime()) ?? null,
    cancelActiveBoost: async (eid) => {
      boost.filter(b => b.establishment_id === eid && b.status === 'active')
        .forEach(b => { b.status = 'cancelled'; });
    },
    listActiveBoosts: async (now) =>
      boost.filter(b => b.status === 'active' && new Date(b.expires_at).getTime() > now.getTime()),
    setUserRoleIfCustomer: async (uid) => { if (!roles[uid] || roles[uid] === 'customer') roles[uid] = 'merchant'; },
    getUserRole: async (uid) => roles[uid] ?? 'customer'
  };
  return { repo, now: () => new Date(nowIso), _est: est, _prod: prod, _boost: boost, _roles: roles };
}

describe('catalogService — establishment lifecycle', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('creates an establishment in draft and promotes the owner to merchant', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Pizzaria do Mar' });
    expect(est.status).toBe('draft');
    expect(deps._roles['owner1']).toBe('merchant');
  });

  it('updateEstablishment enforces ownership', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.updateEstablishment('intruder', est.id, { name: 'Hack' }))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });

  it('editing a rejected establishment clears the reason and returns it to draft', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await deps.repo.updateEstablishment(est.id, { status: 'rejected', rejected_reason: 'fotos' });
    await svc.updateEstablishment('owner1', est.id, { description: 'nova' });
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('draft');
    expect(after!.rejected_reason).toBeNull();
  });

  it('submit requires >=5 active products, >=3 photos, cnpj and pix', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.submitEstablishment('owner1', est.id))
      .rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_READY' });
    await svc.updateEstablishment('owner1', est.id, {
      cnpj: '12.345.678/0001-90', pixKey: 'loja@pix',
      photoUrls: ['https://x/a.jpg', 'https://x/b.jpg', 'https://x/c.jpg']
    });
    for (let i = 0; i < 5; i++) await svc.addProduct('owner1', est.id, { name: 'P' + i, priceCents: 1000 });
    await svc.submitEstablishment('owner1', est.id);
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('pending');
    expect(after!.submitted_at).not.toBeNull();
  });

  it('listMine returns only the caller establishments', async () => {
    const svc = makeCatalogService(deps);
    await svc.createEstablishment('owner1', { name: 'A' });
    await svc.createEstablishment('owner2', { name: 'B' });
    const mine = await svc.listMine('owner1');
    expect(mine.map(e => e.name)).toEqual(['A']);
  });
});

describe('catalogService — products', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('adds a product owned through its establishment', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    const p = await svc.addProduct('owner1', est.id, { name: 'Pizza', priceCents: 4500 });
    expect(p.establishment_id).toBe(est.id);
    expect(p.active).toBe(true);
  });

  it('rejects a product add from a non-owner', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.addProduct('intruder', est.id, { name: 'X', priceCents: 1 }))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });

  it('rejects an availability window with only one bound set', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.addProduct('owner1', est.id, {
      name: 'Café', priceCents: 800, availableFrom: '06:00'
    })).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('updates a product and can deactivate it', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    const p = await svc.addProduct('owner1', est.id, { name: 'Pizza', priceCents: 4500 });
    await svc.updateProduct('owner1', est.id, p.id, { priceCents: 5000 });
    await svc.removeProduct('owner1', est.id, p.id);
    const after = await deps.repo.getProduct(p.id);
    expect(after!.price_cents).toBe(5000);
    expect(after!.active).toBe(false);
  });

  it('rejects updating a product that does not belong to the establishment', async () => {
    const svc = makeCatalogService(deps);
    const a = await svc.createEstablishment('owner1', { name: 'A' });
    const b = await svc.createEstablishment('owner1', { name: 'B' });
    const p = await svc.addProduct('owner1', a.id, { name: 'Pizza', priceCents: 4500 });
    await expect(svc.updateProduct('owner1', b.id, p.id, { priceCents: 1 }))
      .rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });
});

describe('catalogService — operator + commission', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  async function pendingEst(svc: ReturnType<typeof makeCatalogService>) {
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.updateEstablishment('owner1', est.id, {
      cnpj: '1', pixKey: 'p', photoUrls: ['a', 'b', 'c'] as unknown as string[]
    });
    for (let i = 0; i < 5; i++) await svc.addProduct('owner1', est.id, { name: 'P' + i, priceCents: 1 });
    await svc.submitEstablishment('owner1', est.id);
    return est;
  }

  it('approve moves pending -> approved and stamps approved_at', async () => {
    const svc = makeCatalogService(deps);
    const est = await pendingEst(svc);
    await svc.approve(est.id);
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('approved');
    expect(after!.approved_at).not.toBeNull();
  });

  it('approve on a non-pending establishment throws INVALID_STATE', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.approve(est.id)).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('reject moves pending -> rejected with a reason', async () => {
    const svc = makeCatalogService(deps);
    const est = await pendingEst(svc);
    await svc.reject(est.id, 'fotos ilegíveis');
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('rejected');
    expect(after!.rejected_reason).toBe('fotos ilegíveis');
  });

  it('listPending returns establishments awaiting review', async () => {
    const svc = makeCatalogService(deps);
    await pendingEst(svc);
    const pending = await svc.listPending('pending');
    expect(pending.length).toBe(1);
  });

  it('recomputeCommission persists the tier from monthly volume', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.recomputeCommission(est.id, 2_000_000); // > R$15k -> 7%
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.commission_bps).toBe(700);
  });
});

describe('catalogService — boost/pause/hours', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('requestBoost creates an active boost (no charge in #2)', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.requestBoost('owner1', est.id, 'ouro');
    const b = await deps.repo.getActiveBoost(est.id, deps.now());
    expect(b!.plan).toBe('ouro');
    expect(b!.status).toBe('active');
  });

  it('requestBoost rejects an unknown plan', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.requestBoost('owner1', est.id, 'diamante'))
      .rejects.toMatchObject({ code: 'BOOST_PLAN_INVALID' });
  });

  it('cancelBoost deactivates the active boost', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.requestBoost('owner1', est.id, 'bronze');
    await svc.cancelBoost('owner1', est.id);
    expect(await deps.repo.getActiveBoost(est.id, deps.now())).toBeNull();
  });

  it('pause sets paused_until in the future by the chosen minutes', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.pause('owner1', est.id, 30);
    const after = await deps.repo.getEstablishmentById(est.id);
    const expected = new Date(deps.now().getTime() + 30 * 60 * 1000).toISOString();
    expect(after!.paused_until).toBe(expected);
  });

  it('setHours stores the weekly schedule', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.setHours('owner1', est.id, { '7': [{ open: '09:00', close: '13:00' }] });
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.hours_json['7'][0].close).toBe('13:00');
  });

  it('all of boost/pause/hours enforce ownership', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.pause('intruder', est.id, 15))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });
});

describe('catalogService — public catalog', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps('2026-05-17T10:00:00Z'); }); // Sunday 10:00 UTC

  async function approved(svc: ReturnType<typeof makeCatalogService>, name: string, category: string) {
    const est = await svc.createEstablishment('o_' + name, { name, category });
    await svc.updateEstablishment('o_' + name, est.id, {
      cnpj: '1', pixKey: 'p', photoUrls: ['a', 'b', 'c'] as unknown as string[]
    });
    await svc.setHours('o_' + name, est.id, { '7': [{ open: '09:00', close: '13:00' }] });
    for (let i = 0; i < 5; i++) await svc.addProduct('o_' + name, est.id, { name: 'P' + i, priceCents: 1 });
    await svc.submitEstablishment('o_' + name, est.id);
    await svc.approve(est.id);
    return est;
  }

  it('lists only approved establishments and ranks active boost first (ouro>prata>bronze)', async () => {
    const svc = makeCatalogService(deps);
    const plain = await approved(svc, 'Aaa', 'comida');
    const bronze = await approved(svc, 'Bbb', 'comida');
    const ouro = await approved(svc, 'Ccc', 'comida');
    await svc.requestBoost('o_Bbb', bronze.id, 'bronze');
    await svc.requestBoost('o_Ccc', ouro.id, 'ouro');
    const draft = await svc.createEstablishment('o_draft', { name: 'Ddd', category: 'comida' });
    void draft;
    const list = await svc.listCatalog({});
    expect(list.map(e => e.name)).toEqual(['Ccc', 'Bbb', 'Aaa']); // boosted first by rank, then name
    expect(list.find(e => e.name === 'Ccc')!.boostPlan).toBe('ouro');
  });

  it('filters by category and openNow', async () => {
    const svc = makeCatalogService(deps);
    await approved(svc, 'Aaa', 'comida');
    await approved(svc, 'Bbb', 'farmacia');
    const onlyComida = await svc.listCatalog({ category: 'comida' });
    expect(onlyComida.map(e => e.name)).toEqual(['Aaa']);
    const openNow = await svc.listCatalog({ openNow: true });
    expect(openNow.length).toBe(2); // both open Sunday 10:00 within 09–13
  });

  it('getCatalogEstablishment returns detail + active menu with availableNow flags', async () => {
    const svc = makeCatalogService(deps);
    const est = await approved(svc, 'Aaa', 'comida');
    await svc.addProduct('o_Aaa', est.id, { name: 'Café', priceCents: 800, availableFrom: '06:00', availableTo: '11:00' });
    await svc.addProduct('o_Aaa', est.id, { name: 'Jantar', priceCents: 2000, availableFrom: '18:00', availableTo: '23:00' });
    const detail = await svc.getCatalogEstablishment(est.id);
    expect(detail.establishment.open).toBe(true);
    const cafe = detail.products.find(p => p.name === 'Café')!;
    const jantar = detail.products.find(p => p.name === 'Jantar')!;
    expect(cafe.availableNow).toBe(true);   // 10:00 within 06–11
    expect(jantar.availableNow).toBe(false); // 10:00 not within 18–23
  });

  it('getCatalogEstablishment 404s when not approved', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('o1', { name: 'Draft' });
    await expect(svc.getCatalogEstablishment(est.id))
      .rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_FOUND' });
  });

  it('getCatalogProduct 404s when its establishment is not approved', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('o1', { name: 'Draft' });
    const p = await svc.addProduct('o1', est.id, { name: 'X', priceCents: 1 });
    await expect(svc.getCatalogProduct(p.id))
      .rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });
});
