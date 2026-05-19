import { apiGet, apiPost } from './api.js';
import { withAuthRetry } from './auth-store.js';
import { getAccess } from './auth-store.js';

export function createOrder(body) {
  return withAuthRetry(() => apiPost('/orders-api/orders', body, { accessToken: getAccess() }));
}
export function listMyOrders() {
  return withAuthRetry(() => apiGet('/orders-api/orders/mine', { accessToken: getAccess() }));
}
export function getOrder(id) {
  return withAuthRetry(() => apiGet(`/orders-api/orders/${id}`, { accessToken: getAccess() }));
}
export function cancelOrder(id, reason) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/cancel`, { reason }, { accessToken: getAccess() }));
}
export function listMerchantOrders(state) {
  const qs = state ? `?state=${encodeURIComponent(state)}` : '';
  return withAuthRetry(() => apiGet(`/orders-api/merchant/orders${qs}`, { accessToken: getAccess() }));
}
export function acceptOrder(id) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/accept`, {}, { accessToken: getAccess() }));
}
export function rejectOrder(id, reason) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/reject`, { reason }, { accessToken: getAccess() }));
}
export function setPreparing(id) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/preparing`, {}, { accessToken: getAccess() }));
}
