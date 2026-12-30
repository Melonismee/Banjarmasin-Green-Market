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

export function getDefaultHomeForUser(user) {
  if (!user) return '/';
  if (user.peran === 'admin') return '/admin';
  if (user.peran === 'penjual' && user.profil_penjual?.status_verifikasi === 'terverifikasi') {
    return '/penjual/dasbor';
  }
  return '/katalog';
}

export function resolvePostAuthRedirect(redirectTo, user) {
  const fallback = getDefaultHomeForUser(user);
  if (!redirectTo || !redirectTo.startsWith('/') || redirectTo.startsWith('//')) {
    return fallback;
  }

  const pathname = redirectTo.split('?')[0];
  const isAdmin = user?.peran === 'admin';
  const isVerifiedSeller =
    user?.peran === 'penjual' && user?.profil_penjual?.status_verifikasi === 'terverifikasi';

  if (pathname === '/masuk' || pathname === '/daftar') {
    return fallback;
  }
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return isAdmin ? redirectTo : fallback;
  }
  if (pathname === '/penjual/verifikasi') {
    return !isAdmin ? redirectTo : fallback;
  }
  if (pathname === '/penjual' || pathname.startsWith('/penjual/')) {
    return isVerifiedSeller ? redirectTo : fallback;
  }
  if (
    pathname === '/pesanan' ||
    pathname.startsWith('/pesanan/') ||
    pathname === '/chat' ||
    pathname.startsWith('/chat/') ||
    pathname === '/laporan' ||
    pathname.startsWith('/laporan/') ||
    pathname === '/notifikasi'
  ) {
    return !isAdmin ? redirectTo : fallback;
  }

  return redirectTo;
}
