import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { getMockDb, mockDelay } from '@/mocks/mock-store';

function enrichCatalogProduct(product, db) {
  const kategori = db.kategori_produk.find((k) => k.id_kategori === product.id_kategori) || {
    id_kategori: product.id_kategori,
    nama_kategori: 'Lainnya',
  };
  const ownerUser = db.pengguna.find((u) => u.profil_penjual?.id_penjual === product.id_penjual);
  const penjual = ownerUser?.profil_penjual || {
    id_penjual: product.id_penjual,
    nama_usaha: 'Mitra Pengolah Banjarmasin',
    jenis_usaha: 'bank_sampah',
    kecamatan: product.kecamatan,
    alamat: product.alamat_pengambilan,
    latitude: -3.3194,
    longitude: 114.5908,
    status_verifikasi: 'terverifikasi',
  };

  const reviews = db.ulasan.filter((u) => u.id_produk === product.id_produk);
  const jumlah_ulasan = reviews.length;
  const rating_rata_rata =
    jumlah_ulasan > 0
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / jumlah_ulasan).toFixed(1))
      : 0;

  const fotoUtamaObj = product.fotos?.find((f) => f.foto_utama) || product.fotos?.[0];

  return {
    ...product,
    kategori,
    foto_utama: fotoUtamaObj?.url_foto || '/images/placeholder-product.svg',
    fotos: product.fotos?.length
      ? product.fotos
      : [{ id_foto: 0, url_foto: '/images/placeholder-product.svg', foto_utama: true, urutan: 1 }],
    rating_rata_rata,
    jumlah_ulasan,
    penjual,
  };
}

export const catalogService = {
  async getCategories() {
    if (!isMockApiEnabled()) {
      return apiRequest('/categories', { skipAuth: true });
    }

    await mockDelay(100);
    const db = getMockDb();
    return {
      success: true,
      message: 'Daftar kategori berhasil diambil.',
      data: db.kategori_produk,
    };
  },

  async getProducts(params = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/products', { query: params, skipAuth: true });
    }

    await mockDelay(160);
    const db = getMockDb();
    const {
      q = '',
      id_kategori = '',
      kecamatan = '',
      min_harga = '',
      max_harga = '',
      id_penjual = '',
      sort = 'relevan',
      page = 1,
      per_page = 9,
    } = params;

    let list = db.produk
      .filter((p) => p.status_tayang === 'tayang')
      .map((p) => enrichCatalogProduct(p, db));

    const keyword = String(q || '').trim().toLowerCase();
    if (keyword) {
      list = list.filter((item) => {
        const haystack = [
          item.nama_produk,
          item.deskripsi,
          item.mutu_produk,
          item.kondisi,
          item.kategori?.nama_kategori,
          item.kecamatan,
          item.penjual?.nama_usaha,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(keyword);
      });
    }

    if (id_kategori) {
      list = list.filter((item) => Number(item.id_kategori) === Number(id_kategori));
    }

    if (kecamatan) {
      list = list.filter((item) => item.kecamatan === kecamatan);
    }

    if (id_penjual) {
      list = list.filter((item) => Number(item.id_penjual) === Number(id_penjual));
    }

    if (min_harga !== '' && min_harga !== null && min_harga !== undefined) {
      const minVal = Number(min_harga);
      if (!Number.isNaN(minVal)) {
        list = list.filter((item) => Number(item.harga) >= minVal);
      }
    }

    if (max_harga !== '' && max_harga !== null && max_harga !== undefined) {
      const maxVal = Number(max_harga);
      if (!Number.isNaN(maxVal)) {
        list = list.filter((item) => Number(item.harga) <= maxVal);
      }
    }

    if (sort === 'harga_asc') {
      list.sort((a, b) => Number(a.harga) - Number(b.harga));
    } else if (sort === 'harga_desc') {
      list.sort((a, b) => Number(b.harga) - Number(a.harga));
    } else if (sort === 'terbaru') {
      list.sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));
    } else {
      list.sort((a, b) => b.rating_rata_rata - a.rating_rata_rata || b.stok - a.stok);
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.max(1, Number(per_page) || 9);
    const total = list.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(currentPage, lastPage);
    const offset = (safePage - 1) * perPage;
    const paged = list.slice(offset, offset + perPage);

    return {
      success: true,
      message: 'Daftar produk berhasil diambil.',
      data: paged,
      meta: {
        current_page: safePage,
        per_page: perPage,
        total,
        last_page: lastPage,
      },
    };
  },

  async getProductById(id) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/products/${id}`, { skipAuth: true });
    }

    await mockDelay(140);
    const db = getMockDb();
    const product = db.produk.find((p) => Number(p.id_produk) === Number(id) && p.status_tayang === 'tayang');

    if (!product) {
      throw new ApiError('Produk tidak ditemukan atau sudah tidak tayang.', { status: 404 });
    }

    return {
      success: true,
      message: 'Detail produk berhasil diambil.',
      data: enrichCatalogProduct(product, db),
    };
  },

  async getProductReviews(id) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/products/${id}/reviews`, { skipAuth: true });
    }

    await mockDelay(120);
    const db = getMockDb();
    const reviews = db.ulasan
      .filter((u) => Number(u.id_produk) === Number(id))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada))
      .map((u) => {
        const buyer = db.pengguna.find((p) => p.id_pengguna === u.id_pembeli);
        return {
          ...u,
          nama_pembeli: buyer?.nama || 'Pembeli Banjarmasin',
        };
      });

    return {
      success: true,
      message: 'Ulasan produk berhasil diambil.',
      data: reviews,
    };
  },
};
