import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../db/client';
import { fotoProduk, kategoriProduk, produk } from '../db/schema';
import { buildPaginationMeta, type PaginationMeta } from '../lib/api-response';
import { NotFoundError, ValidationError } from '../lib/app-error';
import type { ProductPublishStatus } from '../lib/enums';
import { deleteStoredFile, savePublicFile } from '../lib/storage';
import {
  imageOptimizer as defaultImageOptimizer,
  type ImageOptimizer,
} from './image-optimization.service';
import type {
  SellerProductBodyInput,
  SellerProductsQuery,
} from '../validators/product.schema';

export const MAX_PRODUCT_PHOTOS = 5;

export interface ProductPhotoDto {
  id_foto: number;
  url_foto: string;
  foto_utama: boolean;
  urutan: number;
}

export interface SellerProductDto {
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
  catatan_verifikasi: string | null;
  dibuat_pada: string;
  kategori: { id_kategori: number; nama_kategori: string };
  foto_utama: string;
  fotos: ProductPhotoDto[];
}

export interface ProductPhotoStorage {
  save(filename: string, buffer: Uint8Array | ArrayBuffer): Promise<{ relativePath: string }>;
  remove(relativePath: string): Promise<void>;
}

const defaultPhotoStorage: ProductPhotoStorage = {
  async save(filename, buffer) {
    const saved = await savePublicFile('products', filename, buffer);
    return { relativePath: saved.relativePath };
  },
  async remove(relativePath) {
    await deleteStoredFile('public', relativePath);
  },
};

export interface ProductRepository {
  categoryExists(idKategori: number): Promise<boolean>;
  listSellerProducts(
    idPenjual: number,
    query: SellerProductsQuery
  ): Promise<{ items: SellerProductDto[]; total: number }>;
  findSellerProductById(idPenjual: number, idProduk: number): Promise<SellerProductDto | null>;
  createProductTransaction(params: {
    idPenjual: number;
    input: SellerProductBodyInput;
    photoPaths: string[];
    primaryIndex: number;
  }): Promise<SellerProductDto>;
  updateProductTransaction(params: {
    idPenjual: number;
    idProduk: number;
    input: SellerProductBodyInput;
    newPhotoPaths: string[] | null;
    primaryIndex: number;
    nextStatus: ProductPublishStatus;
    clearVerificationNote: boolean;
  }): Promise<{ product: SellerProductDto; replacedPhotoPaths: string[] }>;
  deactivateProduct(idPenjual: number, idProduk: number): Promise<SellerProductDto | null>;
}

export function toPublicPhotoUrl(urlFoto?: string | null): string {
  if (!urlFoto) return '/images/placeholder-product.svg';
  if (/^https?:\/\//i.test(urlFoto) || urlFoto.startsWith('/')) return urlFoto;
  return `${env.APP_URL.replace(/\/$/, '')}/storage/${urlFoto.replace(/^\/+/, '')}`;
}

function mapProductPhotos(
  rows: Array<{ id_foto: number; url_foto: string; foto_utama: boolean; urutan: number }>
): ProductPhotoDto[] {
  return rows.map((row) => ({
    id_foto: row.id_foto,
    url_foto: toPublicPhotoUrl(row.url_foto),
    foto_utama: row.foto_utama,
    urutan: row.urutan,
  }));
}

async function fetchPhotosGroupedByProductIds(productIds: number[]) {
  const map = new Map<
    number,
    Array<{ id_foto: number; url_foto: string; foto_utama: boolean; urutan: number }>
  >();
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
      url_foto: row.url_foto,
      foto_utama: row.foto_utama,
      urutan: row.urutan,
    });
    map.set(row.id_produk, existing);
  }

  return map;
}

export function createDrizzleProductRepository(): ProductRepository {
  return {
    async categoryExists(idKategori) {
      const rows = await db
        .select({ id_kategori: kategoriProduk.id_kategori })
        .from(kategoriProduk)
        .where(eq(kategoriProduk.id_kategori, idKategori))
        .limit(1);

      return rows.length > 0;
    },

    async listSellerProducts(idPenjual, query) {
      const conditions = [eq(produk.id_penjual, idPenjual)];

      if (query.status_tayang) {
        conditions.push(eq(produk.status_tayang, query.status_tayang));
      }

      if (query.q) {
        const pattern = `%${query.q}%`;
        conditions.push(
          or(ilike(produk.nama_produk, pattern), ilike(kategoriProduk.nama_kategori, pattern))!
        );
      }

      const whereClause = and(...conditions);

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .where(whereClause);

      const total = countRow?.count ?? 0;
      const offset = (query.page - 1) * query.per_page;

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
          catatan_verifikasi: produk.catatan_verifikasi,
          dibuat_pada: produk.dibuat_pada,
          nama_kategori: kategoriProduk.nama_kategori,
        })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .where(whereClause)
        .orderBy(desc(produk.dibuat_pada), desc(produk.id_produk))
        .limit(query.per_page)
        .offset(offset);

      const photosByProduct = await fetchPhotosGroupedByProductIds(rows.map((r) => r.id_produk));

      const items: SellerProductDto[] = rows.map((row) => {
        const rawPhotos = photosByProduct.get(row.id_produk) ?? [];
        const fotos = mapProductPhotos(rawPhotos);
        const primary = fotos.find((f) => f.foto_utama) ?? fotos[0];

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
          catatan_verifikasi: row.catatan_verifikasi,
          dibuat_pada: row.dibuat_pada.toISOString(),
          kategori: { id_kategori: row.id_kategori, nama_kategori: row.nama_kategori },
          foto_utama: primary?.url_foto ?? '/images/placeholder-product.svg',
          fotos,
        };
      });

      return { items, total };
    },

    async findSellerProductById(idPenjual, idProduk) {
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
          catatan_verifikasi: produk.catatan_verifikasi,
          dibuat_pada: produk.dibuat_pada,
          nama_kategori: kategoriProduk.nama_kategori,
        })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .where(and(eq(produk.id_produk, idProduk), eq(produk.id_penjual, idPenjual)))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      const photosByProduct = await fetchPhotosGroupedByProductIds([row.id_produk]);
      const fotos = mapProductPhotos(photosByProduct.get(row.id_produk) ?? []);
      const primary = fotos.find((f) => f.foto_utama) ?? fotos[0];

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
        catatan_verifikasi: row.catatan_verifikasi,
        dibuat_pada: row.dibuat_pada.toISOString(),
        kategori: { id_kategori: row.id_kategori, nama_kategori: row.nama_kategori },
        foto_utama: primary?.url_foto ?? '/images/placeholder-product.svg',
        fotos,
      };
    },

    async createProductTransaction({ idPenjual, input, photoPaths, primaryIndex }) {
      const createdId = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(produk)
          .values({
            id_penjual: idPenjual,
            id_kategori: input.id_kategori,
            nama_produk: input.nama_produk,
            deskripsi: input.deskripsi,
            harga: input.harga.toFixed(2),
            satuan: input.satuan,
            stok: input.stok.toFixed(2),
            kondisi: input.kondisi,
            mutu_produk: input.mutu_produk,
            nomor_pendaftaran: input.nomor_pendaftaran,
            kecamatan: input.kecamatan,
            alamat_pengambilan: input.alamat_pengambilan,
            status_tayang: 'menunggu_verifikasi',
            catatan_verifikasi: null,
          })
          .returning({ id_produk: produk.id_produk });

        await tx.insert(fotoProduk).values(
          photoPaths.map((relativePath, idx) => ({
            id_produk: inserted.id_produk,
            url_foto: relativePath,
            foto_utama: idx === primaryIndex,
            urutan: idx + 1,
          }))
        );

        return inserted.id_produk;
      });

      const found = await this.findSellerProductById(idPenjual, createdId);
      if (!found) throw new NotFoundError('Produk gagal dimuat setelah dibuat.');
      return found;
    },

    async updateProductTransaction({
      idPenjual,
      idProduk,
      input,
      newPhotoPaths,
      primaryIndex,
      nextStatus,
      clearVerificationNote,
    }) {
      const replacedPhotoPaths: string[] = [];

      await db.transaction(async (tx) => {
        await tx
          .update(produk)
          .set({
            id_kategori: input.id_kategori,
            nama_produk: input.nama_produk,
            deskripsi: input.deskripsi,
            harga: input.harga.toFixed(2),
            satuan: input.satuan,
            stok: input.stok.toFixed(2),
            kondisi: input.kondisi,
            mutu_produk: input.mutu_produk,
            nomor_pendaftaran: input.nomor_pendaftaran,
            kecamatan: input.kecamatan,
            alamat_pengambilan: input.alamat_pengambilan,
            status_tayang: nextStatus,
            ...(clearVerificationNote ? { catatan_verifikasi: null } : {}),
          })
          .where(and(eq(produk.id_produk, idProduk), eq(produk.id_penjual, idPenjual)));

        if (newPhotoPaths && newPhotoPaths.length > 0) {
          const oldPhotos = await tx
            .select({ url_foto: fotoProduk.url_foto })
            .from(fotoProduk)
            .where(eq(fotoProduk.id_produk, idProduk));

          for (const old of oldPhotos) {
            if (old.url_foto.startsWith('products/')) {
              replacedPhotoPaths.push(old.url_foto);
            }
          }

          await tx.delete(fotoProduk).where(eq(fotoProduk.id_produk, idProduk));
          await tx.insert(fotoProduk).values(
            newPhotoPaths.map((relativePath, idx) => ({
              id_produk: idProduk,
              url_foto: relativePath,
              foto_utama: idx === primaryIndex,
              urutan: idx + 1,
            }))
          );
        }
      });

      const found = await this.findSellerProductById(idPenjual, idProduk);
      if (!found) throw new NotFoundError('Produk tidak ditemukan.');

      return { product: found, replacedPhotoPaths };
    },

    async deactivateProduct(idPenjual, idProduk) {
      const [updated] = await db
        .update(produk)
        .set({ status_tayang: 'nonaktif' })
        .where(and(eq(produk.id_produk, idProduk), eq(produk.id_penjual, idPenjual)))
        .returning({ id_produk: produk.id_produk });

      if (!updated) return null;
      return this.findSellerProductById(idPenjual, updated.id_produk);
    },
  };
}

export interface SellerProductService {
  list(
    idPenjual: number,
    query: SellerProductsQuery
  ): Promise<{ items: SellerProductDto[]; meta: PaginationMeta }>;
  getById(idPenjual: number, idProduk: number): Promise<SellerProductDto>;
  create(
    idPenjual: number,
    input: SellerProductBodyInput,
    photoFiles: File[]
  ): Promise<SellerProductDto>;
  update(
    idPenjual: number,
    idProduk: number,
    input: SellerProductBodyInput,
    photoFiles: File[]
  ): Promise<SellerProductDto>;
  deactivate(idPenjual: number, idProduk: number): Promise<SellerProductDto>;
}

export function createSellerProductService(
  repo: ProductRepository = createDrizzleProductRepository(),
  optimizer: ImageOptimizer = defaultImageOptimizer,
  photoStorage: ProductPhotoStorage = defaultPhotoStorage
): SellerProductService {
  async function saveOptimizedPhotos(files: File[]): Promise<string[]> {
    const savedPaths: string[] = [];
    try {
      for (const file of files) {
        const optimized = await optimizer.optimizeProductPhoto(file);
        const saved = await photoStorage.save(optimized.filename, optimized.buffer);
        savedPaths.push(saved.relativePath);
      }
      return savedPaths;
    } catch (err) {
      await Promise.all(savedPaths.map((p) => photoStorage.remove(p).catch(() => {})));
      throw err;
    }
  }

  return {
    async list(idPenjual, query) {
      const { items, total } = await repo.listSellerProducts(idPenjual, query);
      return {
        items,
        meta: buildPaginationMeta(query.page, query.per_page, total),
      };
    },

    async getById(idPenjual, idProduk) {
      const found = await repo.findSellerProductById(idPenjual, idProduk);
      if (!found) {
        throw new NotFoundError('Produk tidak ditemukan pada daftar usaha Anda.');
      }
      return found;
    },

    async create(idPenjual, input, photoFiles) {
      if (photoFiles.length === 0) {
        throw new ValidationError(
          { fotos: ['Unggah minimal 1 foto asli produk.'] },
          'Unggah minimal 1 foto asli produk sebelum mengajukan.'
        );
      }

      if (photoFiles.length > MAX_PRODUCT_PHOTOS) {
        throw new ValidationError(
          { fotos: [`Maksimal ${MAX_PRODUCT_PHOTOS} foto per produk.`] },
          'Jumlah foto melebihi batas maksimal.'
        );
      }

      const categoryValid = await repo.categoryExists(input.id_kategori);
      if (!categoryValid) {
        throw new ValidationError(
          { id_kategori: ['Kategori produk tidak ditemukan.'] },
          'Kategori produk tidak valid.'
        );
      }

      const primaryIndex = Math.min(Math.max(0, input.foto_utama_index), photoFiles.length - 1);
      const savedPaths = await saveOptimizedPhotos(photoFiles);

      try {
        return await repo.createProductTransaction({
          idPenjual,
          input,
          photoPaths: savedPaths,
          primaryIndex,
        });
      } catch (err) {
        await Promise.all(savedPaths.map((p) => photoStorage.remove(p).catch(() => {})));
        throw err;
      }
    },

    async update(idPenjual, idProduk, input, photoFiles) {
      const existing = await repo.findSellerProductById(idPenjual, idProduk);
      if (!existing) {
        throw new NotFoundError('Produk tidak ditemukan.');
      }

      if (photoFiles.length > MAX_PRODUCT_PHOTOS) {
        throw new ValidationError(
          { fotos: [`Maksimal ${MAX_PRODUCT_PHOTOS} foto per produk.`] },
          'Jumlah foto melebihi batas maksimal.'
        );
      }

      if (photoFiles.length === 0 && existing.fotos.length === 0) {
        throw new ValidationError(
          { fotos: ['Produk wajib memiliki minimal 1 foto asli.'] },
          'Produk wajib memiliki minimal 1 foto asli.'
        );
      }

      const categoryValid = await repo.categoryExists(input.id_kategori);
      if (!categoryValid) {
        throw new ValidationError(
          { id_kategori: ['Kategori produk tidak ditemukan.'] },
          'Kategori produk tidak valid.'
        );
      }

      const shouldResubmit = ['perlu_perbaikan', 'ditolak', 'draft', 'nonaktif'].includes(
        existing.status_tayang
      );
      const nextStatus: ProductPublishStatus = shouldResubmit
        ? 'menunggu_verifikasi'
        : existing.status_tayang;

      let newPhotoPaths: string[] | null = null;
      let primaryIndex = 0;

      if (photoFiles.length > 0) {
        primaryIndex = Math.min(Math.max(0, input.foto_utama_index), photoFiles.length - 1);
        newPhotoPaths = await saveOptimizedPhotos(photoFiles);
      }

      try {
        const { product, replacedPhotoPaths } = await repo.updateProductTransaction({
          idPenjual,
          idProduk,
          input,
          newPhotoPaths,
          primaryIndex,
          nextStatus,
          clearVerificationNote: shouldResubmit,
        });

        await Promise.all(replacedPhotoPaths.map((p) => photoStorage.remove(p).catch(() => {})));
        return product;
      } catch (err) {
        if (newPhotoPaths) {
          await Promise.all(newPhotoPaths.map((p) => photoStorage.remove(p).catch(() => {})));
        }
        throw err;
      }
    },

    async deactivate(idPenjual, idProduk) {
      const updated = await repo.deactivateProduct(idPenjual, idProduk);
      if (!updated) {
        throw new NotFoundError('Produk tidak ditemukan.');
      }
      return updated;
    },
  };
}

export const sellerProductService = createSellerProductService();
