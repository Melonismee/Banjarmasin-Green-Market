import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

export const authService = {
  async login({ email, kata_sandi }) {
    if (!isMockApiEnabled()) {
      return apiRequest('/auth/login', {
        method: 'POST',
        body: { email, kata_sandi },
        skipAuth: true,
      });
    }

    await mockDelay();
    const db = getMockDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = db.pengguna.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user || !kata_sandi || kata_sandi.length < 6) {
      throw new ApiError('Email atau kata sandi tidak sesuai.', {
        status: 401,
        errors: { email: ['Periksa kembali alamat email dan kata sandi Anda.'] },
      });
    }

    if (user.status_akun === 'ditangguhkan') {
      throw new ApiError('Akun Anda sedang ditangguhkan oleh pengelola.', { status: 403 });
    }

    return {
      success: true,
      message: 'Login berhasil.',
      data: {
        token: `mock-token-${user.id_pengguna}`,
        user,
      },
    };
  },

  async register({ nama, email, kata_sandi, no_telepon = null, kecamatan = null }) {
    if (!isMockApiEnabled()) {
      return apiRequest('/auth/register', {
        method: 'POST',
        body: { nama, email, kata_sandi, no_telepon, kecamatan },
        skipAuth: true,
      });
    }

    await mockDelay();
    const db = getMockDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (db.pengguna.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiError('Email sudah terdaftar. Silakan masuk dengan akun Anda.', {
        status: 422,
        errors: { email: ['Alamat email ini sudah digunakan.'] },
      });
    }

    const newUser = {
      id_pengguna: nextId(db.pengguna, 'id_pengguna'),
      nama: String(nama).trim(),
      email: normalizedEmail,
      no_telepon: no_telepon ? String(no_telepon).trim() : null,
      kecamatan: kecamatan || null,
      peran: 'pembeli',
      status_akun: 'aktif',
      dibuat_pada: new Date().toISOString(),
      profil_penjual: null,
    };

    db.pengguna.push(newUser);
    saveMockDb(db);

    return {
      success: true,
      message: 'Akun berhasil dibuat.',
      data: {
        token: `mock-token-${newUser.id_pengguna}`,
        user: newUser,
      },
    };
  },

  async getMe() {
    if (!isMockApiEnabled()) {
      return apiRequest('/auth/me');
    }

    await mockDelay(80);
    const token = authStorage.getToken();
    if (!token) {
      throw new ApiError('Sesi tidak ditemukan.', { status: 401 });
    }

    const idMatch = String(token).match(/^mock-token-(\d+)$/);
    const db = getMockDb();
    const user = idMatch
      ? db.pengguna.find((u) => u.id_pengguna === Number(idMatch[1]))
      : authStorage.getUser();

    if (!user) {
      throw new ApiError('Sesi pengguna tidak valid.', { status: 401 });
    }

    return {
      success: true,
      message: 'Profil pengguna berhasil diambil.',
      data: user,
    };
  },

  async updateProfile({ nama, no_telepon = null, kecamatan = null }) {
    if (!isMockApiEnabled()) {
      return apiRequest('/profile', {
        method: 'PUT',
        body: { nama, no_telepon, kecamatan },
      });
    }

    await mockDelay();
    const me = await this.getMe();
    const db = getMockDb();
    const target = db.pengguna.find((u) => u.id_pengguna === me.data.id_pengguna);

    if (!target) {
      throw new ApiError('Pengguna tidak ditemukan.', { status: 404 });
    }

    target.nama = String(nama).trim();
    target.no_telepon = no_telepon ? String(no_telepon).trim() : null;
    target.kecamatan = kecamatan || null;
    saveMockDb(db);

    return {
      success: true,
      message: 'Profil berhasil diperbarui.',
      data: target,
    };
  },

  async logout() {
    if (!isMockApiEnabled()) {
      return apiRequest('/auth/logout', { method: 'POST' });
    }
    await mockDelay(80);
    return { success: true, message: 'Berhasil keluar dari akun.' };
  },
};
