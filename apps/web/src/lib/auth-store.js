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
