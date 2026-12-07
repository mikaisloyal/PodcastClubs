import { api, ApiError } from './client';
import { MOCK_AUTH } from './config';
import { tokens } from './tokens';

export const LOCKOUT_MESSAGE = 'Too many failed attempts. Try again in 15 minutes.';

// Accept the field names Django is likely to send and turn them into one shape.
export function normalizeUser(u = {}) {
  const displayName =
    u.display_name || u.displayName || u.username ||
    [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email || 'Me';
  return { id: u.id ?? u.pk ?? u.email, email: u.email, displayName };
}

function isLockout(err) {
  return err instanceof ApiError &&
    (err.status === 429 || (err.status === 403 && /lock|attempt/i.test(err.message)));
}

/* ---------- real Django endpoints ---------- */

const real = {
  async login(email, password) {
    try {
      const data = await api('/api/login/', { method: 'POST', body: { email, password }, auth: false });
      tokens.set(data.tokens || data); // {access, refresh} (or nested under "tokens")
      return data.user ? normalizeUser(data.user) : real.profile();
    } catch (err) {
      if (isLockout(err)) throw new Error(LOCKOUT_MESSAGE);
      if (err instanceof ApiError && err.status === 401) throw new Error('Incorrect email or password.');
      throw err;
    }
  },
  async register({ username, email, password }) {
    await api('/api/register/', {
      method: 'POST',
      auth: false,
      body: { username, email, password },
    });
    return real.login(email, password); // log straight in after creating the account
  },
  async logout() {
    try {
      if (tokens.refresh) await api('/api/logout/', { method: 'POST', body: { refresh: tokens.refresh } });
    } finally {
      tokens.clear();
    }
  },
  async profile() {
    return normalizeUser(await api('/api/profile/'));
  },
};

/* ---------- fake version for design work (VITE_MOCK_AUTH=true) ---------- */

const USERS_KEY = 'pc_mock_users';
const FAILS_KEY = 'pc_mock_fails';
const users = () => JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

const mock = {
  async login(email, password) {
    await wait();
    const fails = JSON.parse(localStorage.getItem(FAILS_KEY) || '[]').filter((t) => Date.now() - t < 15 * 60e3);
    if (fails.length >= 5) throw new Error(LOCKOUT_MESSAGE);
    const all = users();
    // Demo account always works: jasmine@example.com / Password1!
    const u = all[email.toLowerCase()] ||
      (email.toLowerCase() === 'jasmine@example.com' && { email, displayName: 'Jasmine Tuiachieva', password: 'Password1!' });
    if (!u || u.password !== password) {
      localStorage.setItem(FAILS_KEY, JSON.stringify([...fails, Date.now()]));
      throw new Error(fails.length + 1 >= 5 ? LOCKOUT_MESSAGE : 'Incorrect email or password.');
    }
    localStorage.removeItem(FAILS_KEY);
    tokens.set({ access: 'mock', refresh: 'mock' });
    localStorage.setItem('pc_mock_me', JSON.stringify(u));
    return normalizeUser({ id: 'me', email: u.email, display_name: u.displayName });
  },
  async register({ username, email, password }) {
    await wait();
    const all = users();
    if (Object.values(all).some((u) => u.displayName.toLowerCase() === username.toLowerCase())) {
      throw new Error('This user name is already taken.');
    }
    if (all[email.toLowerCase()] || email.toLowerCase() === 'jasmine@example.com') {
      throw new Error('An account with this email already exists.');
    }
    all[email.toLowerCase()] = { email, displayName: username, password };
    localStorage.setItem(USERS_KEY, JSON.stringify(all));
    return mock.login(email, password);
  },
  async logout() {
    tokens.clear();
    localStorage.removeItem('pc_mock_me');
  },
  async profile() {
    const u = JSON.parse(localStorage.getItem('pc_mock_me') || 'null');
    if (!u) throw new ApiError(401, { detail: 'Not logged in' });
    return normalizeUser({ id: 'me', email: u.email, display_name: u.displayName });
  },
};

export const authApi = MOCK_AUTH ? mock : real;
