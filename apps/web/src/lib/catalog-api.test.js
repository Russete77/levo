import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as api from './api.js';
import * as store from './auth-store.js';
import { listCatalog, getEstablishment, createEstablishment, addProduct } from './catalog-api.js';

describe('catalog-api', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('listCatalog builds the query string and calls apiGet without auth', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue([{ id: 'e1' }]);
    const res = await listCatalog({ category: 'comida', openNow: true });
    expect(spy).toHaveBeenCalledWith('/catalog-api/catalog/establishments?category=comida&openNow=true');
    expect(res[0].id).toBe('e1');
  });

  it('getEstablishment hits the detail endpoint', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue({ establishment: { id: 'e1' }, products: [] });
    await getEstablishment('e1');
    expect(spy).toHaveBeenCalledWith('/catalog-api/catalog/establishments/e1');
  });

  it('createEstablishment posts through withAuthRetry with the access token', async () => {
    vi.spyOn(store, 'getAccess').mockReturnValue('AT');
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'e1' });
    const res = await createEstablishment({ name: 'Loja' });
    expect(spy).toHaveBeenCalledWith('/catalog-api/establishments', { name: 'Loja' }, { accessToken: 'AT' });
    expect(res.id).toBe('e1');
  });

  it('addProduct posts to the nested products path', async () => {
    vi.spyOn(store, 'getAccess').mockReturnValue('AT');
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'p1' });
    await addProduct('e1', { name: 'Pizza', priceCents: 4500 });
    expect(spy).toHaveBeenCalledWith('/catalog-api/establishments/e1/products', { name: 'Pizza', priceCents: 4500 }, { accessToken: 'AT' });
  });
});
