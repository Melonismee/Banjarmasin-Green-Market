import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function requireCurrentUser(db) {
  const stored = authStorage.getUser();
  if (!stored) {
    throw new ApiError('Silakan masuk terlebih dahulu untuk mengakses pelaporan.', { status: 401 });
  }
  const user = db.pengguna.find((u) => Number(u.id_pengguna) === Number(stored.id_pengguna));
  if (!user) {
    throw new ApiError('Sesi akun tidak ditemukan. Silakan masuk kembali.', { status: 401 });
  }
  return user;
}

function hydrateReport(db, rep) {
  const product = db.produk.find((p) => Number(p.id_produk) === Number(rep.id_produk)) || null;
  const order = rep.id_pesanan
    ? db.pesanan.find((o) => Number(o.id_pesanan) === Number(rep.id_pesanan)) || null
    : null;
  const sellerUser = product
    ? db.pengguna.find((u) => Number(u.profil_penjual?.id_penjual) === Number(product.id_penjual))
    : null;

  return {
    ...rep,
    produk: product
      ? {
          id_produk: product.id_produk,
          nama_produk: product.nama_produk,
          nama_usaha: sellerUser?.profil_penjual?.nama_usaha || 'Mitra Penjual',
        }
      : null,
    pesanan: order
      ? {
          id_pesanan: order.id_pesanan,
          kode_pesanan: order.kode_pesanan,
        }
      : null,
  };
}

export const reportService = {
  async getMyReports() {
    if (!isMockApiEnabled()) {
      return apiRequest('/reports');
    }

    await mockDelay(140);
    const db = getMockDb();
    const user = requireCurrentUser(db);

    const mine = db.laporan_ketidaksesuaian
      .filter((r) => Number(r.id_pelapor) === Number(user.id_pengguna))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada))
      .map((r) => hydrateReport(db, r));

    return {
      success: true,
      message: 'Daftar laporan Anda berhasil dimuat.',
      data: mine,
    };
  },

  async createReport({ id_produk, id_pesanan = null, jenis_masalah, deskripsi, foto_bukti = null }) {
    if (!isMockApiEnabled()) {
      const formData = new FormData();
      formData.append('id_produk', String(id_produk));
      if (id_pesanan) formData.append('id_pesanan', String(id_pesanan));
      formData.append('jenis_masalah', jenis_masalah);
      formData.append('deskripsi', deskripsi.trim());
      if (foto_bukti instanceof File) {
        formData.append('foto_bukti', foto_bukti);
      }
      return apiRequest('/reports', {
        method: 'POST',
        body: formData,
      });
    }

    await mockDelay(210);
    const db = getMockDb();
    const user = requireCurrentUser(db);

    if (user.peran === 'admin') {
      throw new ApiError('Akun admin tidak dapat membuat laporan pembeli.', { status: 403 });
    }

    const product = db.produk.find((p) => Number(p.id_produk) === Number(id_produk));
    if (!product) {
      throw new ApiError('Pilih produk yang ingin dilaporkan.', { status: 422 });
    }

    const cleanDesc = String(deskripsi || '').trim();
    if (cleanDesc.length < 15) {
      throw new ApiError('Jelaskan ketidaksesuaian minimal 15 karakter agar mudah ditindaklanjuti admin.', {
        status: 422,
      });
    }

    const created = {
      id_laporan: nextId(db.laporan_ketidaksesuaian, 'id_laporan'),
      id_pelapor: user.id_pengguna,
      id_produk: product.id_produk,
      id_pesanan: id_pesanan ? Number(id_pesanan) : null,
      id_penangan: null,
      jenis_masalah,
      deskripsi: cleanDesc,
      foto_bukti: typeof foto_bukti === 'string' ? foto_bukti : foto_bukti?.name || null,
      status_laporan: 'baru',
      catatan_admin: null,
      dibuat_pada: new Date().toISOString(),
      selesai_pada: null,
    };

    db.laporan_ketidaksesuaian.unshift(created);
    saveMockDb(db);

    return {
      success: true,
      message: 'Laporan ketidaksesuaian berhasil dikirim dan akan ditinjau oleh admin.',
      data: hydrateReport(db, created),
    };
  },
};
