import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, saveMockDb } from '@/mocks/mock-store';

function requireCurrentUser(db) {
  const stored = authStorage.getUser();
  if (!stored) {
    throw new ApiError('Silakan masuk terlebih dahulu untuk melihat notifikasi.', { status: 401 });
  }
  const user = db.pengguna.find((u) => Number(u.id_pengguna) === Number(stored.id_pengguna));
  if (!user) {
    throw new ApiError('Sesi akun tidak ditemukan. Silakan masuk kembali.', { status: 401 });
  }
  return user;
}

export const notificationService = {
  async getNotifications({ filter = 'semua', page = 1, per_page = 12 } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/notifications', {
        query: { filter, page, per_page },
      });
    }

    await mockDelay(120);
    const db = getMockDb();
    const user = requireCurrentUser(db);

    const allMine = db.notifikasi
      .filter((n) => Number(n.id_pengguna) === Number(user.id_pengguna))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

    const unreadCount = allMine.filter((n) => !n.dibaca_pada).length;
    const filtered = filter === 'belum_dibaca' ? allMine.filter((n) => !n.dibaca_pada) : allMine;

    const total = filtered.length;
    const lastPage = Math.max(1, Math.ceil(total / per_page));
    const safePage = Math.min(Math.max(1, Number(page) || 1), lastPage);
    const start = (safePage - 1) * per_page;

    return {
      success: true,
      message: 'Daftar notifikasi berhasil dimuat.',
      data: filtered.slice(start, start + per_page),
      meta: {
        current_page: safePage,
        per_page,
        total,
        last_page: lastPage,
        total_semua: allMine.length,
        unread_count: unreadCount,
      },
    };
  },

  async getUnreadCount() {
    if (!isMockApiEnabled()) {
      return apiRequest('/notifications/unread-count');
    }

    const stored = authStorage.getUser();
    if (!stored) {
      return { success: true, message: 'OK', data: { unread_count: 0 } };
    }

    const db = getMockDb();
    const unreadCount = db.notifikasi.filter(
      (n) => Number(n.id_pengguna) === Number(stored.id_pengguna) && !n.dibaca_pada,
    ).length;

    return {
      success: true,
      message: 'OK',
      data: { unread_count: unreadCount },
    };
  },

  async markRead(id) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    }

    const db = getMockDb();
    const user = requireCurrentUser(db);
    const target = db.notifikasi.find(
      (n) => Number(n.id_notifikasi) === Number(id) && Number(n.id_pengguna) === Number(user.id_pengguna),
    );
    if (!target) {
      throw new ApiError('Notifikasi tidak ditemukan.', { status: 404 });
    }

    if (!target.dibaca_pada) {
      target.dibaca_pada = new Date().toISOString();
      saveMockDb(db);
    }

    return { success: true, message: 'Notifikasi ditandai sudah dibaca.', data: target };
  },

  async markAllRead() {
    if (!isMockApiEnabled()) {
      return apiRequest('/notifications/read-all', { method: 'PATCH' });
    }

    await mockDelay(120);
    const db = getMockDb();
    const user = requireCurrentUser(db);
    const now = new Date().toISOString();

    db.notifikasi.forEach((n) => {
      if (Number(n.id_pengguna) === Number(user.id_pengguna) && !n.dibaca_pada) {
        n.dibaca_pada = now;
      }
    });

    saveMockDb(db);
    return { success: true, message: 'Semua notifikasi ditandai sudah dibaca.', data: null };
  },
};
