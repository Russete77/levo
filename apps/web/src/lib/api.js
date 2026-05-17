const BASE = import.meta.env?.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message || code);
    this.code = code;
    this.status = status;
  }
}

async function handle(res) {
  if (res.ok) return res.json();
  let body = {};
  try { body = await res.json(); } catch { /* non-json */ }
  const err = body && body.error ? body.error : {};
  throw new ApiError(err.code || 'UNKNOWN', err.message || 'Request failed', res.status);
}

export async function apiPost(path, body, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;
  const res = await fetch(BASE + path, { method: 'POST', headers, body: JSON.stringify(body) });
  return handle(res);
}

export async function apiGet(path, opts = {}) {
  const headers = {};
  if (opts.accessToken) headers.Authorization = `Bearer ${opts.accessToken}`;
  const res = await fetch(BASE + path, { method: 'GET', headers });
  return handle(res);
}
