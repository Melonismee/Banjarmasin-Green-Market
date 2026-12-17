import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function getCurrentMockUser(db) {
  const token = authStorage.getToken();
  const idMatch = String(token || '').match(/^mock-token-(\d+)$/);
  if (!idMatch) throw new ApiError('Sesi pengguna tidak ditemukan. Silakan masuk kembali.', { status: 401 });
  const user = db.pengguna.find((u) => u.id_pengguna === Number(idMatch[1]));
  if (!user) throw new ApiError('Pengguna tidak ditemukan.', { status: 401 });
  return user;
}

export const sellerService = {
  async getVerification() {
    if (!isMockApiEnabled()) {
      return apiRequest('/seller/verification');
    }

    await mockDelay(140);
    const db = getMockDb();
    const user = getCurrentMockUser(db);
    const profil = user.profil_penjual || null;
    const riwayat = profil
      ? db.verifikasi_penjual
          .filter((v) => v.id_penjual === profil.id_penjual)
          .sort((a, b) => new Date(b.diajukan_pada) - new Date(a.diajukan_pada))
      : [];

    return {
      success: true,
      message: 'Status verifikasi penjual berhasil diambil.',
      data: {
        status_verifikasi: profil ? profil.status_verifikasi : 'belum_diajukan',
        profil_penjual: profil,
        pengajuan_terakhir: riwayat[0] || null,
        riwayat_verifikasi: riwayat,
      },
    };
  },

  async submitVerification(payload) {
    if (!isMockApiEnabled()) {
      const formData = new FormData();
      formData.append('nama_usaha', payload.nama_usaha);
      formData.append('jenis_usaha', payload.jenis_usaha);
      formData.append('kecamatan', payload.kecamatan);
      formData.append('alamat', payload.alamat);
      if (payload.deskripsi_usaha) formData.append('deskripsi_usaha', payload.deskripsi_usaha);
      if (payload.latitude !== undefined && payload.latitude !== null) {
        formData.append('latitude', String(payload.latitude));
      }
      if (payload.longitude !== undefined && payload.longitude !== null) {
        formData.append('longitude', String(payload.longitude));
      }
      if (payload.dokumen_identitas instanceof File) {
        formData.append('dokumen_identitas', payload.dokumen_identitas);
      }

      return apiRequest('/seller/verification', {
        method: 'POST',
        body: formData,
      });
    }

    await mockDelay(220);
    const db = getMockDb();
    const user = getCurrentMockUser(db);

    if (user.profil_penjual?.status_verifikasi === 'terverifikasi') {
      throw new ApiError('Akun penjual Anda sudah berstatus terverifikasi.', { status: 409 });
    }

    if (user.profil_penjual?.status_verifikasi === 'menunggu') {
      throw new ApiError('Pengajuan verifikasi sebelumnya masih menunggu pemeriksaan admin.', { status: 409 });
    }

    if (!payload.dokumen_nama && !(payload.dokumen_identitas instanceof File)) {
      throw new ApiError('Unggah dokumen identitas mitra terlebih dahulu.', {
        status: 422,
        errors: { dokumen_identitas: ['Dokumen identitas mitra wajib diunggah.'] },
      });
    }

    const docFileName =
      payload.dokumen_identitas instanceof File
        ? `verifications/${payload.dokumen_identitas.name}`
        : payload.dokumen_nama;

    if (!user.profil_penjual) {
      const existingSellerIds = db.pengguna
        .map((u) => u.profil_penjual?.id_penjual || 0)
        .filter(Boolean);
      const nextSellerId = Math.max(0, ...existingSellerIds) + 1;

      user.profil_penjual = {
        id_penjual: nextSellerId,
        id_pengguna: user.id_pengguna,
        nama_usaha: payload.nama_usaha,
        jenis_usaha: payload.jenis_usaha,
        deskripsi_usaha: payload.deskripsi_usaha || null,
        alamat: payload.alamat,
        kecamatan: payload.kecamatan,
        latitude: payload.latitude ?? -3.3194,
        longitude: payload.longitude ?? 114.5908,
        status_verifikasi: 'menunggu',
      };
    } else {
      user.profil_penjual = {
        ...user.profil_penjual,
        nama_usaha: payload.nama_usaha,
        jenis_usaha: payload.jenis_usaha,
        deskripsi_usaha: payload.deskripsi_usaha || null,
        alamat: payload.alamat,
        kecamatan: payload.kecamatan,
        latitude: payload.latitude ?? user.profil_penjual.latitude,
        longitude: payload.longitude ?? user.profil_penjual.longitude,
        status_verifikasi: 'menunggu',
      };
    }

    if (user.peran === 'pembeli') {
      user.peran = 'penjual';
    }

    const newVerif = {
      id_verifikasi: nextId(db.verifikasi_penjual, 'id_verifikasi'),
      id_penjual: user.profil_penjual.id_penjual,
      id_admin: null,
      dokumen_identitas: docFileName,
      status: 'menunggu',
      catatan: null,
      diajukan_pada: new Date().toISOString(),
      diputuskan_pada: null,
    };

    db.verifikasi_penjual.push(newVerif);
    saveMockDb(db);
    authStorage.setSession(authStorage.getToken(), user);

    return {
      success: true,
      message: 'Pengajuan verifikasi penjual berhasil dikirim dan menunggu pemeriksaan admin.',
      data: {
        user,
        profil_penjual: user.profil_penjual,
        verifikasi: newVerif,
      },
    };
  },
};
