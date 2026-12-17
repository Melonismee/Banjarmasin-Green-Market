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

  async getDashboard({ bulan, tahun } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/seller/dashboard', {
        query: { bulan: bulan || undefined, tahun: tahun || undefined },
      });
    }

    await mockDelay(150);
    const db = getMockDb();
    const user = getCurrentMockUser(db);
    const profil = user.profil_penjual;

    if (!profil || profil.status_verifikasi !== 'terverifikasi') {
      throw new ApiError('Dasbor penjual hanya tersedia untuk mitra yang sudah terverifikasi.', { status: 403 });
    }

    const now = new Date();
    const targetMonth = Number(bulan) || now.getMonth() + 1;
    const targetYear = Number(tahun) || now.getFullYear();

    const sellerOrders = db.pesanan.filter((o) => Number(o.id_penjual) === Number(profil.id_penjual));
    const sellerProducts = db.produk.filter((p) => Number(p.id_penjual) === Number(profil.id_penjual));

    const pesananPerluDirespons = sellerOrders
      .filter((o) => ['diajukan', 'disepakati'].includes(o.status_pesanan))
      .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada))
      .map((o) => {
        const buyer = db.pengguna.find((u) => Number(u.id_pengguna) === Number(o.id_pembeli));
        const firstProduct = db.produk.find((p) => Number(p.id_produk) === Number(o.items?.[0]?.id_produk));
        return {
          id_pesanan: o.id_pesanan,
          kode_pesanan: o.kode_pesanan,
          nama_pembeli: buyer?.nama || 'Pembeli',
          ringkasan_item: firstProduct
            ? `${firstProduct.nama_produk}${o.items.length > 1 ? ` +${o.items.length - 1} lainnya` : ''}`
            : `${o.items?.length || 0} item`,
          status_pesanan: o.status_pesanan,
          total_harga: o.total_harga,
          dibuat_pada: o.dibuat_pada,
        };
      });

    const persediaanProduk = sellerProducts
      .slice()
      .sort((a, b) => Number(a.stok) - Number(b.stok))
      .map((p) => ({
        id_produk: p.id_produk,
        nama_produk: p.nama_produk,
        harga: p.harga,
        satuan: p.satuan,
        stok: p.stok,
        status_tayang: p.status_tayang,
        catatan_verifikasi: p.catatan_verifikasi,
      }));

    const completedOrders = sellerOrders.filter((o) => {
      if (o.status_pesanan !== 'selesai') return false;
      const dt = new Date(o.diperbarui_pada || o.dibuat_pada);
      if (Number(bulan) && dt.getMonth() + 1 !== targetMonth) return false;
      if (Number(tahun) && dt.getFullYear() !== targetYear) return false;
      return true;
    });

    const totalPenjualanSelesai = completedOrders.reduce((sum, o) => sum + Number(o.total_harga || 0), 0);
    const jumlahProdukTayang = sellerProducts.filter((p) => p.status_tayang === 'tayang').length;

    return {
      success: true,
      message: 'Ringkasan dasbor penjual berhasil dimuat.',
      data: {
        profil_penjual: profil,
        pesanan_perlu_direspons: pesananPerluDirespons,
        persediaan_produk: persediaanProduk,
        rekap_penjualan: {
          periode: `${targetYear}-${String(targetMonth).padStart(2, '0')}`,
          bulan: targetMonth,
          tahun: targetYear,
          total_penjualan_selesai: totalPenjualanSelesai,
          jumlah_pesanan_selesai: completedOrders.length,
          jumlah_produk_tayang: jumlahProdukTayang,
        },
      },
    };
  },
};
