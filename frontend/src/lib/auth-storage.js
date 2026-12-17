const TOKEN_KEY = 'bgm_auth_token';
const USER_KEY = 'bgm_auth_user';

function isBrowser() {
  return typeof window !== 'undefined';
}

export const authStorage = {
  getToken() {
    if (!isBrowser()) return null;
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  getUser() {
    if (!isBrowser()) return null;
    try {
      const raw = window.localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setSession(token, user) {
    if (!isBrowser()) return;
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Abaikan jika storage penuh atau diblokir
    }
  },

  clearSession() {
    if (!isBrowser()) return;
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    } catch {
      // Abaikan error storage
    }
  },
};
