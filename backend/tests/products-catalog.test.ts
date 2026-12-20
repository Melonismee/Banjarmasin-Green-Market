import { describe, expect, it } from 'bun:test';
import sharp from 'sharp';
import { createApp } from '../src/app';
import { generateAccessToken } from '../src/lib/token';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  createCatalogService,
  type CatalogProductDto,
  type CatalogRepository,
} from '../src/services/catalog.service';
import { createSharpImageOptimizer } from '../src/services/image-optimization.service';
import {
  createSellerProductService,
  type ProductPhotoStorage,
  type ProductRepository,
  type SellerProductDto,
} from '../src/services/product.service';
import type { AuthUser } from '../src/types/hono';

async function makeTinyPngFile(name = 'foto.png'): Promise<File> {
  const pngBuffer = await sharp({
    create: { width: 40, height: 30, channels: 3, background: { r: 46, g: 125, b: 50 } },
  })
    .png()
    .toBuffer();

  return new File([new Uint8Array(pngBuffer)], name, { type: 'image/png' });
}

function createProductCatalogHarness() {
  let nextProdId = 10;
  let nextFotoId = 100;

  const users = new Map<number, AuthUser>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();
  const categories = [
    { id_kategori: 1, nama_kategori: 'Kompos', deskripsi: 'Kompos padat' },
    { id_kategori: 2, nama_kategori: 'Pupuk Cair', deskripsi: 'POC' },
  ];
  const products = new Map<number, SellerProductDto>();
  const storedFiles: string[] = [];
  const removedFiles: string[] = [];

  const seedUser = (user: AuthUser) => {
    users.set(user.id_pengguna, user);
    const tok = generateAccessToken();
    tokens.set(tok.tokenHash, { tokenId: tokens.size + 1, userId: user.id_pengguna });
    return tok.plainToken;
  };

  const buyerToken = seedUser({
    id_pengguna: 5,
    nama: 'Budi Pembeli',
    email: 'pembeli1@demo.bgm.id',
    no_telepon: '081100000005',
    kecamatan: 'Banjarmasin Timur',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const unverifiedSellerToken = seedUser({
    id_pengguna: 4,
    nama: 'Norhayati',
    email: 'basirih@demo.bgm.id',
    no_telepon: '081100000004',
    kecamatan: 'Banjarmasin Selatan',
    peran: 'penjual',
    status_akun: 'aktif',
    profil_penjual: {
      id_penjual: 3,
      nama_usaha: 'UMKM Basirih',
      jenis_usaha: 'umkm',
      kecamatan: 'Banjarmasin Selatan',
      alamat: 'Jl. Basirih',
      latitude: -3.35,
      longitude: 114.58,
      status_verifikasi: 'menunggu',
    },
  });

  const sellerAToken = seedUser({
    id_pengguna: 2,
    nama: 'Siti Aminah',
    email: 'bahagia@demo.bgm.id',
    no_telepon: '081100000002',
    kecamatan: 'Banjarmasin Barat',
    peran: 'penjual',
    status_akun: 'aktif',
    profil_penjual: {
      id_penjual: 1,
      nama_usaha: 'Bank Sampah IKM Bahagia',
      jenis_usaha: 'bank_sampah',
      kecamatan: 'Banjarmasin Barat',
      alamat: 'Jl. Teluk Tiram Darat No. 12',
      latitude: -3.3267,
      longitude: 114.5784,
      status_verifikasi: 'terverifikasi',
    },
  });

  const sellerBToken = seedUser({
    id_pengguna: 3,
    nama: 'Rahmat Hidayat',
    email: 'sungaiandai@demo.bgm.id',
    no_telepon: '081100000003',
    kecamatan: 'Banjarmasin Utara',
    peran: 'penjual',
    status_akun: 'aktif',
    profil_penjual: {
      id_penjual: 2,
      nama_usaha: 'KSM Hijau Sungai Andai',
      jenis_usaha: 'ksm',
      kecamatan: 'Banjarmasin Utara',
      alamat: 'Jl. Padat Karya',
      latitude: -3.2856,
      longitude: 114.6112,
      status_verifikasi: 'terverifikasi',
    },
  });

  // Seed produk awal (1 tayang, 1 perlu_perbaikan)
  products.set(1, {
    id_produk: 1,
    id_penjual: 1,
    id_kategori: 1,
    nama_produk: 'Kompos Organik Matang 10 kg',
    deskripsi: 'Kompos halus siap pakai',
    harga: 25000,
    satuan: 'karung',
    stok: 40,
    kondisi: 'Kering remah',
    mutu_produk: 'Fermentasi 45 hari',
    nomor_pendaftaran: null,
    kecamatan: 'Banjarmasin Barat',
    alamat_pengambilan: 'Jl. Teluk Tiram Darat No. 12',
    status_tayang: 'tayang',
    catatan_verifikasi: null,
    dibuat_pada: '2026-12-10T00:00:00.000Z',
    kategori: { id_kategori: 1, nama_kategori: 'Kompos' },
    foto_utama: 'http://localhost:8000/storage/products/kompos.webp',
    fotos: [{ id_foto: 1, url_foto: 'http://localhost:8000/storage/products/kompos.webp', foto_utama: true, urutan: 1 }],
  });

  products.set(2, {
    id_produk: 2,
    id_penjual: 2,
    id_kategori: 2,
    nama_produk: 'Pupuk Cair Eco-Enzyme 1 L',
    deskripsi: 'POC segar',
    harga: 18000,
    satuan: 'botol',
    stok: 25,
    kondisi: 'Cair siap encerkan',
    mutu_produk: 'Fermentasi 90 hari',
    nomor_pendaftaran: null,
    kecamatan: 'Banjarmasin Utara',
    alamat_pengambilan: 'Jl. Padat Karya',
    status_tayang: 'tayang',
    catatan_verifikasi: null,
    dibuat_pada: '2026-12-12T00:00:00.000Z',
    kategori: { id_kategori: 2, nama_kategori: 'Pupuk Cair' },
    foto_utama: 'http://localhost:8000/storage/products/poc.webp',
    fotos: [{ id_foto: 2, url_foto: 'http://localhost:8000/storage/products/poc.webp', foto_utama: true, urutan: 1 }],
  });

  const productRepo: ProductRepository = {
    async categoryExists(idKategori) {
      return categories.some((c) => c.id_kategori === idKategori);
    },
    async listSellerProducts(idPenjual, query) {
      let list = [...products.values()].filter((p) => p.id_penjual === idPenjual);
      if (query.status_tayang) list = list.filter((p) => p.status_tayang === query.status_tayang);
      if (query.q) list = list.filter((p) => p.nama_produk.toLowerCase().includes(query.q.toLowerCase()));
      return {
        items: list.slice((query.page - 1) * query.per_page, query.page * query.per_page),
        total: list.length,
      };
    },
    async findSellerProductById(idPenjual, idProduk) {
      const p = products.get(idProduk);
      return p && p.id_penjual === idPenjual ? p : null;
    },
    async createProductTransaction({ idPenjual, input, photoPaths, primaryIndex }) {
      const id = nextProdId++;
      const cat = categories.find((c) => c.id_kategori === input.id_kategori)!;
      const fotos = photoPaths.map((p, idx) => ({
        id_foto: nextFotoId++,
        url_foto: `http://localhost:8000/storage/${p}`,
        foto_utama: idx === primaryIndex,
        urutan: idx + 1,
      }));
      const created: SellerProductDto = {
        id_produk: id,
        id_penjual: idPenjual,
        id_kategori: input.id_kategori,
        nama_produk: input.nama_produk,
        deskripsi: input.deskripsi,
        harga: input.harga,
        satuan: input.satuan,
        stok: input.stok,
        kondisi: input.kondisi,
        mutu_produk: input.mutu_produk,
        nomor_pendaftaran: input.nomor_pendaftaran,
        kecamatan: input.kecamatan,
        alamat_pengambilan: input.alamat_pengambilan,
        status_tayang: 'menunggu_verifikasi',
        catatan_verifikasi: null,
        dibuat_pada: new Date().toISOString(),
        kategori: { id_kategori: cat.id_kategori, nama_kategori: cat.nama_kategori },
        foto_utama: fotos[primaryIndex]!.url_foto,
        fotos,
      };
      products.set(id, created);
      return created;
    },
    async updateProductTransaction({
      idProduk,
      input,
      newPhotoPaths,
      primaryIndex,
      nextStatus,
      clearVerificationNote,
    }) {
      const prev = products.get(idProduk)!;
      const cat = categories.find((c) => c.id_kategori === input.id_kategori)!;
      const replacedPhotoPaths: string[] = [];
      let fotos = prev.fotos;

      if (newPhotoPaths && newPhotoPaths.length > 0) {
        fotos = newPhotoPaths.map((p, idx) => ({
          id_foto: nextFotoId++,
          url_foto: `http://localhost:8000/storage/${p}`,
          foto_utama: idx === primaryIndex,
          urutan: idx + 1,
        }));
      }

      const updated: SellerProductDto = {
        ...prev,
        id_kategori: input.id_kategori,
        nama_produk: input.nama_produk,
        deskripsi: input.deskripsi,
        harga: input.harga,
        satuan: input.satuan,
        stok: input.stok,
        kondisi: input.kondisi,
        mutu_produk: input.mutu_produk,
        nomor_pendaftaran: input.nomor_pendaftaran,
        kecamatan: input.kecamatan,
        alamat_pengambilan: input.alamat_pengambilan,
        status_tayang: nextStatus,
        catatan_verifikasi: clearVerificationNote ? null : prev.catatan_verifikasi,
        kategori: { id_kategori: cat.id_kategori, nama_kategori: cat.nama_kategori },
        fotos,
        foto_utama: (fotos.find((f) => f.foto_utama) ?? fotos[0])!.url_foto,
      };
      products.set(idProduk, updated);
      return { product: updated, replacedPhotoPaths };
    },
    async deactivateProduct(idPenjual, idProduk) {
      const p = products.get(idProduk);
      if (!p || p.id_penjual !== idPenjual) return null;
      p.status_tayang = 'nonaktif';
      return p;
    },
  };

  const photoStorage: ProductPhotoStorage = {
    async save(filename) {
      const relativePath = `products/${filename}`;
      storedFiles.push(relativePath);
      return { relativePath };
    },
    async remove(relativePath) {
      removedFiles.push(relativePath);
    },
  };

  const toCatalogDto = (p: SellerProductDto): CatalogProductDto => {
    const owner = [...users.values()].find((u) => u.profil_penjual?.id_penjual === p.id_penjual)!.profil_penjual!;
    return {
      ...p,
      rating_rata_rata: p.id_produk === 1 ? 4.8 : 0,
      jumlah_ulasan: p.id_produk === 1 ? 3 : 0,
      penjual: {
        id_penjual: owner.id_penjual,
        nama_usaha: owner.nama_usaha,
        jenis_usaha: owner.jenis_usaha as 'bank_sampah' | 'ksm' | 'umkm',
        kecamatan: owner.kecamatan,
        alamat: owner.alamat,
        latitude: owner.latitude,
        longitude: owner.longitude,
        status_verifikasi: owner.status_verifikasi,
      },
    };
  };

  const catalogRepo: CatalogRepository = {
    async listCategories() {
      return categories;
    },
    async listPublicProducts(query) {
      let list = [...products.values()]
        .filter((p) => p.status_tayang === 'tayang')
        .map(toCatalogDto);

      if (query.id_kategori !== undefined) list = list.filter((p) => p.id_kategori === query.id_kategori);
      if (query.kecamatan) list = list.filter((p) => p.kecamatan === query.kecamatan);
      if (query.min_harga !== undefined) list = list.filter((p) => p.harga >= query.min_harga!);
      if (query.max_harga !== undefined) list = list.filter((p) => p.harga <= query.max_harga!);
      if (query.q) {
        const kw = query.q.toLowerCase();
        list = list.filter((p) => p.nama_produk.toLowerCase().includes(kw));
      }
      if (query.sort === 'harga_asc') list.sort((a, b) => a.harga - b.harga);
      if (query.sort === 'harga_desc') list.sort((a, b) => b.harga - a.harga);

      const offset = (query.page - 1) * query.per_page;
      return { items: list.slice(offset, offset + query.per_page), total: list.length };
    },
    async findPublicProductById(idProduk) {
      const p = products.get(idProduk);
      if (!p || p.status_tayang !== 'tayang') return null;
      return toCatalogDto(p);
    },
  };

  const authMiddleware = createAuthMiddleware(async (hash) => {
    const entry = tokens.get(hash);
    if (!entry) return null;
    const user = users.get(entry.userId);
    if (!user) return null;
    return { tokenId: entry.tokenId, expiresAt: new Date(Date.now() + 60_000), user };
  });

  const app = createApp({
    sellerProduct: {
      service: createSellerProductService(productRepo, createSharpImageOptimizer(), photoStorage),
      authMiddleware,
    },
    catalog: {
      service: createCatalogService(catalogRepo),
    },
  });

  return { app, buyerToken, unverifiedSellerToken, sellerAToken, sellerBToken, products, storedFiles, removedFiles };
}

function buildProductForm(photos: File[] = []) {
  const fd = new FormData();
  fd.append('nama_produk', 'Kompos Daun Kering Premium 5 kg');
  fd.append('id_kategori', '1');
  fd.append('harga', '15000');
  fd.append('satuan', 'karung');
  fd.append('stok', '20');
  fd.append('kondisi', 'Kering remah');
  fd.append('mutu_produk', 'Matang fermentasi 45 hari bebas plastik.');
  fd.append('deskripsi', 'Cocok untuk tanaman hias dan urban farming.');
  fd.append('kecamatan', 'Banjarmasin Barat');
  fd.append('alamat_pengambilan', 'Jl. Teluk Tiram Darat No. 12');
  fd.append('foto_utama_index', '0');
  for (const f of photos) fd.append('fotos[]', f);
  return fd;
}

describe('Modul 3 & 4 — Produk Penjual (FR-03) & Katalog Publik (FR-04)', () => {
  it('Modul 3 RBAC: guest 401, pembeli 403, penjual menunggu 403', async () => {
    const { app, buyerToken, unverifiedSellerToken } = createProductCatalogHarness();

    expect((await app.request('/api/v1/seller/products')).status).toBe(401);
    expect(
      (
        await app.request('/api/v1/seller/products', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await app.request('/api/v1/seller/products', {
          headers: { Authorization: `Bearer ${unverifiedSellerToken}` },
        })
      ).status
    ).toBe(403);
  });

  it('Modul 3: tambah (kompres sharp ke WebP), edit via POST _method=PUT, isolasi pemilik & soft nonaktif', async () => {
    const { app, sellerAToken, sellerBToken, products, storedFiles } = createProductCatalogHarness();

    // Tanpa foto -> 422
    const noPhotoRes = await app.request('/api/v1/seller/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${sellerAToken}` },
      body: buildProductForm([]),
    });
    expect(noPhotoRes.status).toBe(422);

    // Tambah produk dengan foto PNG -> dikompres ke .webp oleh sharp
    const png = await makeTinyPngFile();
    const createRes = await app.request('/api/v1/seller/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${sellerAToken}` },
      body: buildProductForm([png]),
    });
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as {
      data: { id_produk: number; status_tayang: string; foto_utama: string };
    };
    expect(createdJson.data.status_tayang).toBe('menunggu_verifikasi');
    expect(createdJson.data.foto_utama.endsWith('.webp')).toBe(true);
    expect(storedFiles[0]?.endsWith('.webp')).toBe(true);

    const prodId = createdJson.data.id_produk;

    // Produk baru belum tayang tidak muncul di katalog publik
    expect((await app.request(`/api/v1/products/${prodId}`)).status).toBe(404);

    // Penjual lain tidak boleh mengakses/menonaktifkan produk milik penjual A
    expect(
      (
        await app.request(`/api/v1/seller/products/${prodId}`, {
          headers: { Authorization: `Bearer ${sellerBToken}` },
        })
      ).status
    ).toBe(404);
    expect(
      (
        await app.request(`/api/v1/seller/products/${prodId}/deactivate`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${sellerBToken}` },
        })
      ).status
    ).toBe(404);

    // Simulasi admin minta perlu_perbaikan -> penjual edit via POST _method=PUT tanpa upload ulang foto
    products.get(prodId)!.status_tayang = 'perlu_perbaikan';
    products.get(prodId)!.catatan_verifikasi = 'Perjelas deskripsi.';

    const editForm = buildProductForm([]);
    editForm.append('_method', 'PUT');
    editForm.set('nama_produk', 'Kompos Daun Kering Premium 5 kg (Revisi)');

    const editRes = await app.request(`/api/v1/seller/products/${prodId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${sellerAToken}` },
      body: editForm,
    });
    expect(editRes.status).toBe(200);
    const editJson = (await editRes.json()) as {
      data: { nama_produk: string; status_tayang: string; catatan_verifikasi: string | null; fotos: unknown[] };
    };
    expect(editJson.data.status_tayang).toBe('menunggu_verifikasi');
    expect(editJson.data.catatan_verifikasi).toBeNull();
    expect(editJson.data.fotos).toHaveLength(1);

    // Soft deactivation
    const deactRes = await app.request(`/api/v1/seller/products/${prodId}/deactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerAToken}` },
    });
    expect(deactRes.status).toBe(200);
    expect(products.get(prodId)?.status_tayang).toBe('nonaktif');
  });

  it('Modul 4: katalog publik, kategori, filter harga/kecamatan, sorting & paginasi', async () => {
    const { app } = createProductCatalogHarness();

    const catRes = await app.request('/api/v1/categories');
    expect(catRes.status).toBe(200);
    const catJson = (await catRes.json()) as { data: unknown[] };
    expect(catJson.data).toHaveLength(2);

    const listRes = await app.request('/api/v1/products?sort=harga_asc&page=1&per_page=10');
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      data: Array<{ id_produk: number; harga: number }>;
      meta: { total: number; current_page: number };
    };
    expect(listJson.meta.total).toBe(2);
    expect(listJson.data[0]?.harga).toBe(18000);
    expect(listJson.data[1]?.harga).toBe(25000);

    const filterRes = await app.request('/api/v1/products?kecamatan=Banjarmasin%20Barat&min_harga=20000');
    const filterJson = (await filterRes.json()) as { data: Array<{ id_produk: number }> };
    expect(filterJson.data).toHaveLength(1);
    expect(filterJson.data[0]?.id_produk).toBe(1);

    const detailRes = await app.request('/api/v1/products/1');
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as {
      data: { rating_rata_rata: number; penjual: { status_verifikasi: string } };
    };
    expect(detailJson.data.rating_rata_rata).toBe(4.8);
    expect(detailJson.data.penjual.status_verifikasi).toBe('terverifikasi');
  });
});
