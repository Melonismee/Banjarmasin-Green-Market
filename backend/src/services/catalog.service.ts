import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { db } from '../db/client';
import {
  fotoProduk,
  itemPesanan,
  kategoriProduk,
  produk,
  profilPenjual,
  ulasan,
} from '../db/schema';
import { buildPaginationMeta, type PaginationMeta } from '../lib/api-response';
import { NotFoundError } from '../lib/app-error';
import type { BusinessType, ProductPublishStatus, SellerVerificationStatus } from '../lib/enums';
import { toPublicPhotoUrl, type ProductPhotoDto } from './product.service';
import type { CatalogProductsQuery } from '../validators/product.schema';

export interface CategoryDto {
  id_kategori: number;
  nama_kategori: string;
  deskripsi: string | null;
}

export interface CatalogProductDto {
  id_produk: number;
  id_penjual: number;
  id_kategori: number;
  nama_produk: string;
  deskripsi: string | null;
  harga: number;
  satuan: string;
  stok: number;
  kondisi: string;
  mutu_produk: string;
  nomor_pendaftaran: string | null;
  kecamatan: string;
  alamat_pengambilan: string;
  status_tayang: ProductPublishStatus;
  dibuat_pada: string;
  kategori: { id_kategori: number; nama_kategori: string };
  foto_utama: string;
  fotos: ProductPhotoDto[];
  rating_rata_rata: number;
  jumlah_ulasan: number;
  penjual: {
    id_penjual: number;
    nama_usaha: string;
    jenis_usaha: BusinessType;
    kecamatan: string;
    alamat: string;
    latitude: number | null;
    longitude: number | null;
    status_verifikasi: SellerVerificationStatus;
  };
}

export interface CatalogRepository {
  listCategories(): Promise<CategoryDto[]>;
  listPublicProducts(
    query: CatalogProductsQuery
  ): Promise<{ items: CatalogProductDto[]; total: number }>;
  findPublicProductById(idProduk: number): Promise<CatalogProductDto | null>;
}

async function fetchRatingAggregates(productIds: number[]) {
  const map = new Map<number, { avg: number; count: number }>();
  if (productIds.length === 0) return map;

  const rows = await db
    .select({
      id_produk: itemPesanan.id_produk,
      avg_rating: sql<string>`round(avg(${ulasan.rating})::numeric, 1)`,
      count_rating: sql<number>`count(${ulasan.id_ulasan})::int`,
    })
    .from(ulasan)
    .innerJoin(itemPesanan, eq(ulasan.id_item, itemPesanan.id_item))
    .where(inArray(itemPesanan.id_produk, productIds))
    .groupBy(itemPesanan.id_produk);

  for (const row of rows) {
    map.set(row.id_produk, {
      avg: Number(row.avg_rating ?? 0),
      count: row.count_rating ?? 0,
    });
  }

  return map;
}

async function fetchPhotosGrouped(productIds: number[]) {
  const map = new Map<number, ProductPhotoDto[]>();
  if (productIds.length === 0) return map;

  const rows = await db
    .select({
      id_foto: fotoProduk.id_foto,
      id_produk: fotoProduk.id_produk,
      url_foto: fotoProduk.url_foto,
      foto_utama: fotoProduk.foto_utama,
      urutan: fotoProduk.urutan,
    })
    .from(fotoProduk)
    .where(inArray(fotoProduk.id_produk, productIds))
    .orderBy(asc(fotoProduk.urutan), asc(fotoProduk.id_foto));

  for (const row of rows) {
    const existing = map.get(row.id_produk) ?? [];
    existing.push({
      id_foto: row.id_foto,
      url_foto: toPublicPhotoUrl(row.url_foto),
      foto_utama: row.foto_utama,
      urutan: row.urutan,
    });
    map.set(row.id_produk, existing);
  }

  return map;
}

export function createDrizzleCatalogRepository(): CatalogRepository {
  return {
    async listCategories() {
      const rows = await db
        .select({
          id_kategori: kategoriProduk.id_kategori,
          nama_kategori: kategoriProduk.nama_kategori,
          deskripsi: kategoriProduk.deskripsi,
        })
        .from(kategoriProduk)
        .orderBy(asc(kategoriProduk.id_kategori));

      return rows;
    },

    async listPublicProducts(query) {
      const conditions = [eq(produk.status_tayang, 'tayang')];

      if (query.id_kategori !== undefined) {
        conditions.push(eq(produk.id_kategori, query.id_kategori));
      }
      if (query.kecamatan) {
        conditions.push(eq(produk.kecamatan, query.kecamatan));
      }
      if (query.id_penjual !== undefined) {
        conditions.push(eq(produk.id_penjual, query.id_penjual));
      }
      if (query.min_harga !== undefined) {
        conditions.push(gte(produk.harga, query.min_harga.toFixed(2)));
      }
      if (query.max_harga !== undefined) {
        conditions.push(lte(produk.harga, query.max_harga.toFixed(2)));
      }
      if (query.q) {
        const pattern = `%${query.q}%`;
        conditions.push(
          or(
            ilike(produk.nama_produk, pattern),
            ilike(produk.deskripsi, pattern),
            ilike(produk.mutu_produk, pattern),
            ilike(produk.kondisi, pattern),
            ilike(produk.kecamatan, pattern),
            ilike(kategoriProduk.nama_kategori, pattern),
            ilike(profilPenjual.nama_usaha, pattern)
          )!
        );
      }

      const whereClause = and(...conditions);

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .where(whereClause);

      const total = countRow?.count ?? 0;
      const offset = (query.page - 1) * query.per_page;

      const orderByClauses =
        query.sort === 'harga_asc'
          ? [asc(produk.harga), desc(produk.id_produk)]
          : query.sort === 'harga_desc'
            ? [desc(produk.harga), desc(produk.id_produk)]
            : query.sort === 'terbaru'
              ? [desc(produk.dibuat_pada), desc(produk.id_produk)]
              : [desc(produk.stok), desc(produk.dibuat_pada)];

      const rows = await db
        .select({
          id_produk: produk.id_produk,
          id_penjual: produk.id_penjual,
          id_kategori: produk.id_kategori,
          nama_produk: produk.nama_produk,
          deskripsi: produk.deskripsi,
          harga: produk.harga,
          satuan: produk.satuan,
          stok: produk.stok,
          kondisi: produk.kondisi,
          mutu_produk: produk.mutu_produk,
          nomor_pendaftaran: produk.nomor_pendaftaran,
          kecamatan: produk.kecamatan,
          alamat_pengambilan: produk.alamat_pengambilan,
          status_tayang: produk.status_tayang,
          dibuat_pada: produk.dibuat_pada,
          nama_kategori: kategoriProduk.nama_kategori,
          seller_nama_usaha: profilPenjual.nama_usaha,
          seller_jenis_usaha: profilPenjual.jenis_usaha,
          seller_kecamatan: profilPenjual.kecamatan,
          seller_alamat: profilPenjual.alamat,
          seller_latitude: profilPenjual.latitude,
          seller_longitude: profilPenjual.longitude,
          seller_status_verifikasi: profilPenjual.status_verifikasi,
        })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .where(whereClause)
        .orderBy(...orderByClauses)
        .limit(query.per_page)
        .offset(offset);

      const productIds = rows.map((r) => r.id_produk);
      const [photosMap, ratingsMap] = await Promise.all([
        fetchPhotosGrouped(productIds),
        fetchRatingAggregates(productIds),
      ]);

      const items: CatalogProductDto[] = rows.map((row) => {
        const photos = photosMap.get(row.id_produk) ?? [];
        const fallbackPhotos: ProductPhotoDto[] =
          photos.length > 0
            ? photos
            : [
                {
                  id_foto: 0,
                  url_foto: '/images/placeholder-product.svg',
                  foto_utama: true,
                  urutan: 1,
                },
              ];
        const primary = fallbackPhotos.find((f) => f.foto_utama) ?? fallbackPhotos[0];
        const rating = ratingsMap.get(row.id_produk) ?? { avg: 0, count: 0 };

        return {
          id_produk: row.id_produk,
          id_penjual: row.id_penjual,
          id_kategori: row.id_kategori,
          nama_produk: row.nama_produk,
          deskripsi: row.deskripsi,
          harga: Number(row.harga),
          satuan: row.satuan,
          stok: Number(row.stok),
          kondisi: row.kondisi,
          mutu_produk: row.mutu_produk,
          nomor_pendaftaran: row.nomor_pendaftaran,
          kecamatan: row.kecamatan,
          alamat_pengambilan: row.alamat_pengambilan,
          status_tayang: row.status_tayang as ProductPublishStatus,
          dibuat_pada: row.dibuat_pada.toISOString(),
          kategori: { id_kategori: row.id_kategori, nama_kategori: row.nama_kategori },
          foto_utama: primary.url_foto,
          fotos: fallbackPhotos,
          rating_rata_rata: rating.avg,
          jumlah_ulasan: rating.count,
          penjual: {
            id_penjual: row.id_penjual,
            nama_usaha: row.seller_nama_usaha,
            jenis_usaha: row.seller_jenis_usaha as BusinessType,
            kecamatan: row.seller_kecamatan,
            alamat: row.seller_alamat,
            latitude: row.seller_latitude !== null ? Number(row.seller_latitude) : null,
            longitude: row.seller_longitude !== null ? Number(row.seller_longitude) : null,
            status_verifikasi: row.seller_status_verifikasi as SellerVerificationStatus,
          },
        };
      });

      return { items, total };
    },

    async findPublicProductById(idProduk) {
      const rows = await db
        .select({
          id_produk: produk.id_produk,
          id_penjual: produk.id_penjual,
          id_kategori: produk.id_kategori,
          nama_produk: produk.nama_produk,
          deskripsi: produk.deskripsi,
          harga: produk.harga,
          satuan: produk.satuan,
          stok: produk.stok,
          kondisi: produk.kondisi,
          mutu_produk: produk.mutu_produk,
          nomor_pendaftaran: produk.nomor_pendaftaran,
          kecamatan: produk.kecamatan,
          alamat_pengambilan: produk.alamat_pengambilan,
          status_tayang: produk.status_tayang,
          dibuat_pada: produk.dibuat_pada,
          nama_kategori: kategoriProduk.nama_kategori,
          seller_nama_usaha: profilPenjual.nama_usaha,
          seller_jenis_usaha: profilPenjual.jenis_usaha,
          seller_kecamatan: profilPenjual.kecamatan,
          seller_alamat: profilPenjual.alamat,
          seller_latitude: profilPenjual.latitude,
          seller_longitude: profilPenjual.longitude,
          seller_status_verifikasi: profilPenjual.status_verifikasi,
        })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .where(and(eq(produk.id_produk, idProduk), eq(produk.status_tayang, 'tayang')))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      const [photosMap, ratingsMap] = await Promise.all([
        fetchPhotosGrouped([row.id_produk]),
        fetchRatingAggregates([row.id_produk]),
      ]);

      const photos = photosMap.get(row.id_produk) ?? [];
      const fallbackPhotos: ProductPhotoDto[] =
        photos.length > 0
          ? photos
          : [
              {
                id_foto: 0,
                url_foto: '/images/placeholder-product.svg',
                foto_utama: true,
                urutan: 1,
              },
            ];
      const primary = fallbackPhotos.find((f) => f.foto_utama) ?? fallbackPhotos[0];
      const rating = ratingsMap.get(row.id_produk) ?? { avg: 0, count: 0 };

      return {
        id_produk: row.id_produk,
        id_penjual: row.id_penjual,
        id_kategori: row.id_kategori,
        nama_produk: row.nama_produk,
        deskripsi: row.deskripsi,
        harga: Number(row.harga),
        satuan: row.satuan,
        stok: Number(row.stok),
        kondisi: row.kondisi,
        mutu_produk: row.mutu_produk,
        nomor_pendaftaran: row.nomor_pendaftaran,
        kecamatan: row.kecamatan,
        alamat_pengambilan: row.alamat_pengambilan,
        status_tayang: row.status_tayang as ProductPublishStatus,
        dibuat_pada: row.dibuat_pada.toISOString(),
        kategori: { id_kategori: row.id_kategori, nama_kategori: row.nama_kategori },
        foto_utama: primary.url_foto,
        fotos: fallbackPhotos,
        rating_rata_rata: rating.avg,
        jumlah_ulasan: rating.count,
        penjual: {
          id_penjual: row.id_penjual,
          nama_usaha: row.seller_nama_usaha,
          jenis_usaha: row.seller_jenis_usaha as BusinessType,
          kecamatan: row.seller_kecamatan,
          alamat: row.seller_alamat,
          latitude: row.seller_latitude !== null ? Number(row.seller_latitude) : null,
          longitude: row.seller_longitude !== null ? Number(row.seller_longitude) : null,
          status_verifikasi: row.seller_status_verifikasi as SellerVerificationStatus,
        },
      };
    },
  };
}

export interface CatalogService {
  getCategories(): Promise<CategoryDto[]>;
  getProducts(
    query: CatalogProductsQuery
  ): Promise<{ items: CatalogProductDto[]; meta: PaginationMeta }>;
  getProductById(idProduk: number): Promise<CatalogProductDto>;
}

export function createCatalogService(
  repo: CatalogRepository = createDrizzleCatalogRepository()
): CatalogService {
  return {
    getCategories() {
      return repo.listCategories();
    },

    async getProducts(query) {
      const { items, total } = await repo.listPublicProducts(query);
      return {
        items,
        meta: buildPaginationMeta(query.page, query.per_page, total),
      };
    },

    async getProductById(idProduk) {
      const product = await repo.findPublicProductById(idProduk);
      if (!product) {
        throw new NotFoundError('Produk tidak ditemukan atau sudah tidak tayang.');
      }
      return product;
    },
  };
}

export const catalogService = createCatalogService();
