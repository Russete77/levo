import { apiPost, ApiError } from './api.js';

const AK = 'levo.access';
const RK = 'levo.refresh';

export function setTokens({ accessToken, refreshToken }) {
  localStorage.setItem(AK, accessToken);
  localStorage.setItem(RK, refreshToken);
}
export function getAccess() { return localStorage.getItem(AK); }
export function getRefresh() { return localStorage.getItem(RK); }
export function clearTokens() {
  localStorage.removeItem(AK);
  localStorage.removeItem(RK);
}

export async function withAuthRetry(call) {
  try {
    return await call(getAccess());
  } catch (e) {
    const isAuth = e instanceof ApiError && (e.status === 401 || e.code === 'AUTH_REQUIRED');
    if (!isAuth) throw e;
    const refreshToken = getRefresh();
    if (!refreshToken) throw e;
    const tokens = await apiPost('/auth/refresh', { refreshToken });
    setTokens(tokens);
    return call(getAccess());
  }
}

export async function logout() {
  const refreshToken = getRefresh();
  try {
    if (refreshToken) await apiPost('/auth/logout', { refreshToken });
  } catch {
    /* best-effort: always clear local tokens */
  } finally {
    clearTokens();
  }
}
