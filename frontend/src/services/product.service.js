import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function getVerifiedMockSeller(db) {
  const token = authStorage.getToken();
  const idMatch = String(token || '').match(/^mock-token-(\d+)$/);
  if (!idMatch) throw new ApiError('Silakan masuk ke akun Anda terlebih dahulu.', { status: 401 });
  const user = db.pengguna.find((u) => u.id_pengguna === Number(idMatch[1]));
  if (!user || !user.profil_penjual || user.profil_penjual.status_verifikasi !== 'terverifikasi') {
    throw new ApiError('Fitur ini hanya tersedia untuk penjual yang sudah terverifikasi.', { status: 403 });
  }
  return user.profil_penjual;
}

function enrichProduct(product, db) {
  const kategori = db.kategori_produk.find((k) => k.id_kategori === Number(product.id_kategori)) || {
    id_kategori: product.id_kategori,
    nama_kategori: 'Lainnya',
  };
  return {
    ...product,
    kategori,
    foto_utama:
      product.fotos?.find((f) => f.foto_utama)?.url_foto ||
      product.fotos?.[0]?.url_foto ||
      '/images/placeholder-product.svg',
  };
}

export const productService = {
  async getSellerProducts({ q = '', status_tayang = '', page = 1, per_page = 10 } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/seller/products', { query: { q, status_tayang, page, per_page } });
    }

    await mockDelay(140);
    const db = getMockDb();
    const seller = getVerifiedMockSeller(db);

    let list = db.produk
      .filter((p) => Number(p.id_penjual) === Number(seller.id_penjual))
      .map((p) => enrichProduct(p, db))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

    const kw = String(q || '').trim().toLowerCase();
    if (kw) {
      list = list.filter(
        (p) =>
          p.nama_produk.toLowerCase().includes(kw) ||
          (p.kategori?.nama_kategori || '').toLowerCase().includes(kw),
      );
    }

    if (status_tayang) {
      list = list.filter((p) => p.status_tayang === status_tayang);
    }

    const total = list.length;
    const perPage = Math.max(1, Number(per_page) || 10);
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.min(Math.max(1, Number(page) || 1), lastPage);
    const paged = list.slice((currentPage - 1) * perPage, currentPage * perPage);

    return {
      success: true,
      message: 'Daftar produk penjual berhasil diambil.',
      data: paged,
      meta: { current_page: currentPage, per_page: perPage, total, last_page: lastPage },
    };
  },

  async getSellerProductById(id) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/seller/products/${id}`);
    }

    await mockDelay(120);
    const db = getMockDb();
    const seller = getVerifiedMockSeller(db);
    const found = db.produk.find(
      (p) => Number(p.id_produk) === Number(id) && Number(p.id_penjual) === Number(seller.id_penjual),
    );

    if (!found) {
      throw new ApiError('Produk tidak ditemukan pada daftar usaha Anda.', { status: 404 });
    }

    return {
      success: true,
      message: 'Detail produk berhasil diambil.',
      data: enrichProduct(found, db),
    };
  },

  async createProduct(payload) {
    if (!isMockApiEnabled()) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, val]) => {
        if (key === 'fotos') return;
        if (val !== undefined && val !== null && val !== '') {
          formData.append(key, String(val));
        }
      });
      (payload.fotos || []).forEach((item) => {
        if (item.file instanceof File) {
          formData.append('fotos[]', item.file);
        }
      });
      return apiRequest('/seller/products', { method: 'POST', body: formData });
    }

    await mockDelay(220);
    const db = getMockDb();
    const seller = getVerifiedMockSeller(db);

    if (!payload.fotos || payload.fotos.length === 0) {
      throw new ApiError('Unggah minimal 1 foto asli produk sebelum mengajukan.', {
        status: 422,
        errors: { fotos: ['Unggah minimal 1 foto asli produk.'] },
      });
    }

    const primaryIdx = Math.min(Math.max(0, Number(payload.foto_utama_index || 0)), payload.fotos.length - 1);
    const newId = nextId(db.produk, 'id_produk');

    const newProduct = {
      id_produk: newId,
      id_penjual: seller.id_penjual,
      id_kategori: Number(payload.id_kategori),
      nama_produk: payload.nama_produk,
      deskripsi: payload.deskripsi || null,
      harga: Number(payload.harga),
      satuan: payload.satuan,
      stok: Number(payload.stok),
      kondisi: payload.kondisi,
      mutu_produk: payload.mutu_produk,
      nomor_pendaftaran: payload.nomor_pendaftaran || null,
      kecamatan: payload.kecamatan,
      alamat_pengambilan: payload.alamat_pengambilan,
      status_tayang: 'menunggu_verifikasi',
      catatan_verifikasi: null,
      dibuat_pada: new Date().toISOString(),
      fotos: payload.fotos.map((f, index) => ({
        id_foto: newId * 100 + index + 1,
        url_foto: f.previewUrl || f.url_foto || '/images/placeholder-product.svg',
        foto_utama: index === primaryIdx,
        urutan: index + 1,
      })),
    };

    db.produk.unshift(newProduct);
    saveMockDb(db);

    return {
      success: true,
      message: 'Produk berhasil diajukan untuk diperiksa admin sebelum ditayangkan.',
      data: enrichProduct(newProduct, db),
    };
  },

  async updateProduct(id, payload) {
    if (!isMockApiEnabled()) {
      const formData = new FormData();
      formData.append('_method', 'PUT');
      Object.entries(payload).forEach(([key, val]) => {
        if (key === 'fotos') return;
        if (val !== undefined && val !== null) {
          formData.append(key, String(val));
        }
      });
      (payload.fotos || []).forEach((item) => {
        if (item.file instanceof File) {
          formData.append('fotos[]', item.file);
        }
      });
      return apiRequest(`/seller/products/${id}`, { method: 'POST', body: formData });
    }

    await mockDelay(220);
    const db = getMockDb();
    const seller = getVerifiedMockSeller(db);
    const product = db.produk.find(
      (p) => Number(p.id_produk) === Number(id) && Number(p.id_penjual) === Number(seller.id_penjual),
    );

    if (!product) {
      throw new ApiError('Produk tidak ditemukan.', { status: 404 });
    }

    if (!payload.fotos || payload.fotos.length === 0) {
      throw new ApiError('Produk wajib memiliki minimal 1 foto asli.', {
        status: 422,
        errors: { fotos: ['Unggah minimal 1 foto asli produk.'] },
      });
    }

    const primaryIdx = Math.min(Math.max(0, Number(payload.foto_utama_index || 0)), payload.fotos.length - 1);

    Object.assign(product, {
      id_kategori: Number(payload.id_kategori),
      nama_produk: payload.nama_produk,
      deskripsi: payload.deskripsi || null,
      harga: Number(payload.harga),
      satuan: payload.satuan,
      stok: Number(payload.stok),
      kondisi: payload.kondisi,
      mutu_produk: payload.mutu_produk,
      nomor_pendaftaran: payload.nomor_pendaftaran || null,
      kecamatan: payload.kecamatan,
      alamat_pengambilan: payload.alamat_pengambilan,
      fotos: payload.fotos.map((f, index) => ({
        id_foto: f.id_foto || Number(id) * 100 + index + 1,
        url_foto: f.previewUrl || f.url_foto || '/images/placeholder-product.svg',
        foto_utama: index === primaryIdx,
        urutan: index + 1,
      })),
    });

    // Sesuai state machine RULES.md: jika sebelumnya perlu_perbaikan, ditolak, draft, atau nonaktif, ajukan ulang ke pemeriksaan admin
    if (['perlu_perbaikan', 'ditolak', 'draft', 'nonaktif'].includes(product.status_tayang)) {
      product.status_tayang = 'menunggu_verifikasi';
      product.catatan_verifikasi = null;
    }

    saveMockDb(db);

    return {
      success: true,
      message: 'Perubahan produk berhasil disimpan dan diajukan.',
      data: enrichProduct(product, db),
    };
  },

  async deactivateProduct(id) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/seller/products/${id}/deactivate`, { method: 'PATCH' });
    }

    await mockDelay(160);
    const db = getMockDb();
    const seller = getVerifiedMockSeller(db);
    const product = db.produk.find(
      (p) => Number(p.id_produk) === Number(id) && Number(p.id_penjual) === Number(seller.id_penjual),
    );

    if (!product) {
      throw new ApiError('Produk tidak ditemukan.', { status: 404 });
    }

    product.status_tayang = 'nonaktif';
    saveMockDb(db);

    return {
      success: true,
      message: 'Produk berhasil dinonaktifkan dan disembunyikan dari katalog. Riwayat pesanan tetap tersimpan.',
      data: enrichProduct(product, db),
    };
  },
};
