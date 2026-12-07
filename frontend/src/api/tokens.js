// JWT storage. Kept in localStorage so a page refresh keeps the user logged in
// (the refresh token lives 24 h on the server, NFR-04).
const ACCESS = 'pc_access';
const REFRESH = 'pc_refresh';

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  set({ access, refresh }) {
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};
