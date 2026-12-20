import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { itemPesanan, pengguna, pesanan, ulasan } from '../db/schema';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/app-error';
import type { OrderStatus } from '../lib/enums';
import type { AuthUser } from '../types/hono';
import type { CreateReviewInput } from '../validators/review.schema';

export interface ProductReviewDto {
  id_ulasan: number;
  id_item: number;
  id_produk: number;
  id_pembeli: number;
  nama_pembeli: string;
  rating: number;
  komentar: string | null;
  dibuat_pada: string;
}

export interface OrderItemForReviewMeta {
  id_item: number;
  id_produk: number;
  id_pesanan: number;
  id_pembeli: number;
  status_pesanan: OrderStatus;
  has_existing_review: boolean;
}

export interface ReviewRepository {
  listReviewsByProductId(idProduk: number): Promise<ProductReviewDto[]>;
  findOrderItemForReview(idItem: number): Promise<OrderItemForReviewMeta | null>;
  createReview(params: {
    idItem: number;
    idProduk: number;
    idPembeli: number;
    namaPembeli: string;
    input: CreateReviewInput;
  }): Promise<ProductReviewDto>;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: string; cause?: { code?: string } };
  return record.code === '23505' || record.cause?.code === '23505';
}

export function createDrizzleReviewRepository(): ReviewRepository {
  return {
    async listReviewsByProductId(idProduk) {
      const rows = await db
        .select({
          id_ulasan: ulasan.id_ulasan,
          id_item: ulasan.id_item,
          id_produk: itemPesanan.id_produk,
          id_pembeli: pesanan.id_pembeli,
          nama_pembeli: pengguna.nama,
          rating: ulasan.rating,
          komentar: ulasan.komentar,
          dibuat_pada: ulasan.dibuat_pada,
        })
        .from(ulasan)
        .innerJoin(itemPesanan, eq(ulasan.id_item, itemPesanan.id_item))
        .innerJoin(pesanan, eq(itemPesanan.id_pesanan, pesanan.id_pesanan))
        .innerJoin(pengguna, eq(pesanan.id_pembeli, pengguna.id_pengguna))
        .where(eq(itemPesanan.id_produk, idProduk))
        .orderBy(desc(ulasan.dibuat_pada), desc(ulasan.id_ulasan));

      return rows.map((row) => ({
        ...row,
        dibuat_pada: row.dibuat_pada.toISOString(),
      }));
    },

    async findOrderItemForReview(idItem) {
      const rows = await db
        .select({
          id_item: itemPesanan.id_item,
          id_produk: itemPesanan.id_produk,
          id_pesanan: itemPesanan.id_pesanan,
          id_pembeli: pesanan.id_pembeli,
          status_pesanan: pesanan.status_pesanan,
          existing_id_ulasan: ulasan.id_ulasan,
        })
        .from(itemPesanan)
        .innerJoin(pesanan, eq(itemPesanan.id_pesanan, pesanan.id_pesanan))
        .leftJoin(ulasan, eq(ulasan.id_item, itemPesanan.id_item))
        .where(eq(itemPesanan.id_item, idItem))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      return {
        id_item: row.id_item,
        id_produk: row.id_produk,
        id_pesanan: row.id_pesanan,
        id_pembeli: row.id_pembeli,
        status_pesanan: row.status_pesanan as OrderStatus,
        has_existing_review: row.existing_id_ulasan !== null,
      };
    },

    async createReview({ idItem, idProduk, idPembeli, namaPembeli, input }) {
      try {
        const [created] = await db
          .insert(ulasan)
          .values({
            id_item: idItem,
            rating: input.rating,
            komentar: input.komentar,
          })
          .returning();

        return {
          id_ulasan: created.id_ulasan,
          id_item: created.id_item,
          id_produk: idProduk,
          id_pembeli: idPembeli,
          nama_pembeli: namaPembeli,
          rating: created.rating,
          komentar: created.komentar,
          dibuat_pada: created.dibuat_pada.toISOString(),
        };
      } catch (err) {
        if (isPgUniqueViolation(err)) {
          throw new ConflictError('Anda sudah mengirim ulasan untuk produk pada pesanan ini.');
        }
        throw err;
      }
    },
  };
}

export interface ReviewService {
  getProductReviews(idProduk: number): Promise<ProductReviewDto[]>;
  submitReview(
    user: AuthUser,
    idItem: number,
    input: CreateReviewInput
  ): Promise<ProductReviewDto>;
}

export function createReviewService(
  repo: ReviewRepository = createDrizzleReviewRepository()
): ReviewService {
  return {
    getProductReviews(idProduk) {
      return repo.listReviewsByProductId(idProduk);
    },

    async submitReview(user, idItem, input) {
      const meta = await repo.findOrderItemForReview(idItem);
      if (!meta) {
        throw new NotFoundError('Item pesanan tidak ditemukan.');
      }

      if (meta.id_pembeli !== user.id_pengguna) {
        throw new ForbiddenError(
          'Hanya pembeli pemilik pesanan yang dapat memberikan ulasan.'
        );
      }

      if (meta.status_pesanan !== 'selesai') {
        throw new ConflictError(
          'Ulasan hanya dapat dikirim setelah pesanan selesai dan diterima.'
        );
      }

      if (meta.has_existing_review) {
        throw new ConflictError('Anda sudah mengirim ulasan untuk produk pada pesanan ini.');
      }

      return repo.createReview({
        idItem: meta.id_item,
        idProduk: meta.id_produk,
        idPembeli: user.id_pengguna,
        namaPembeli: user.nama,
        input,
      });
    },
  };
}

export const reviewService = createReviewService();
