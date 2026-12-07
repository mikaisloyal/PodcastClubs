import { API_URL } from './config';
import { tokens } from './tokens';

export class ApiError extends Error {
  constructor(status, data) {
    super(firstMessage(data) || `Request failed (${status})`);
    this.status = status;
    this.data = data;
  }
}

// Django REST Framework errors come as {"detail": "..."} or {"field": ["..."]}.
// Pick the first readable message so pages can show it as-is.
export function firstMessage(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  if (Array.isArray(data)) return firstMessage(data[0]);
  if (data.detail) return firstMessage(data.detail);
  if (data.message) return firstMessage(data.message);
  if (data.non_field_errors) return firstMessage(data.non_field_errors);
  const key = Object.keys(data)[0];
  return key ? firstMessage(data[key]) : '';
}

let onSessionExpired = () => {};
export function setSessionExpiredHandler(fn) { onSessionExpired = fn; }

let refreshing = null;
async function refreshAccess() {
  if (!tokens.refresh) return false;
  // One refresh at a time, even if several requests got a 401 together.
  refreshing ??= fetch(`${API_URL}/api/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false;
      tokens.set(await res.json()); // {access} or {access, refresh} with rotation
      return true;
    })
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

/**
 * api('/api/clubs/')                       GET
 * api('/api/clubs/', { method: 'POST', body: { name } })
 * Adds the JWT, retries once after refreshing an expired token,
 * returns parsed JSON (or null for 204), throws ApiError otherwise.
 */
export async function api(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = {};
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (res.status === 401 && auth && retry) {
    if (await refreshAccess()) return api(path, { method, body, auth, retry: false });
    tokens.clear();
    onSessionExpired();
  }

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
