import { apiGet, apiPost } from './api.js';
import { getAccess, withAuthRetry } from './auth-store.js';

// ---- Public catalog (no auth) ----
export function listCatalog({ category, openNow } = {}) {
  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (openNow) qs.set('openNow', 'true');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiGet(`/catalog-api/catalog/establishments${suffix}`);
}
export function getEstablishment(id) {
  return apiGet(`/catalog-api/catalog/establishments/${id}`);
}
export function getProduct(pid) {
  return apiGet(`/catalog-api/catalog/products/${pid}`);
}

// ---- Merchant (authenticated, refresh-on-401) ----
export function createEstablishment(body) {
  return withAuthRetry(() => apiPost('/catalog-api/establishments', body, { accessToken: getAccess() }));
}
export function listMine() {
  return withAuthRetry(() => apiGet('/catalog-api/establishments/mine', { accessToken: getAccess() }));
}
export function submitEstablishment(id) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${id}/submit`, {}, { accessToken: getAccess() }));
}
export function addProduct(estId, body) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${estId}/products`, body, { accessToken: getAccess() }));
}
export function setHours(estId, hours) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${estId}/hours-put`, { hours }, { accessToken: getAccess() }));
}
export function pauseEstablishment(estId, minutes) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${estId}/pause`, { minutes }, { accessToken: getAccess() }));
}
export function requestBoost(estId, plan) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${estId}/boost`, { plan }, { accessToken: getAccess() }));
}
export function updateProduct(estId, pid, body) {
  return withAuthRetry(() => apiPost(`/catalog-api/establishments/${estId}/products/${pid}/update`, body, { accessToken: getAccess() }));
}
