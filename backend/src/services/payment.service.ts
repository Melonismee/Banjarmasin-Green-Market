import { timingSafeEqual } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../db/client';
import { notifikasi, pembayaran, pesanan, profilPenjual } from '../db/schema';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../lib/app-error';
import type { OrderStatus, PaymentStatus } from '../lib/enums';
import type { AuthUser } from '../types/hono';
import type { InitiatePaymentInput, PaymentWebhookInput } from '../validators/payment.schema';

export interface PaymentDto {
  id_pembayaran: number;
  id_pesanan: number;
  metode_pembayaran: string | null;
  jumlah_bayar: number;
  status_pembayaran: PaymentStatus;
  id_transaksi_gateway: string | null;
  dibayar_pada: string | null;
  dibuat_pada: string;
  payment_url?: string;
  snap_token?: string;
}

export interface OrderForPaymentMeta {
  id_pesanan: number;
  kode_pesanan: string;
  id_pembeli: number;
  id_penjual: number;
  seller_owner_id_pengguna: number;
  status_pesanan: OrderStatus;
  total_harga: number;
}

export interface PaymentForWebhookMeta {
  id_pembayaran: number;
  id_pesanan: number;
  kode_pesanan: string;
  id_pembeli: number;
  seller_owner_id_pengguna: number;
  status_pembayaran: PaymentStatus;
  id_transaksi_gateway: string | null;
}

export interface PaymentRepository {
  findOrderForPayment(idPesanan: number): Promise<OrderForPaymentMeta | null>;
  listPaymentsByOrderId(idPesanan: number): Promise<PaymentDto[]>;
  createPayment(params: {
    idPesanan: number;
    metodePembayaran: string;
    jumlahBayar: number;
    idTransaksiGateway: string;
  }): Promise<PaymentDto>;
  findPaymentByGatewayId(idTransaksiGateway: string): Promise<PaymentForWebhookMeta | null>;
  updatePaymentFromWebhookTransaction(params: {
    idPembayaran: number;
    idPesanan: number;
    kodePesanan: string;
    idPembeli: number;
    sellerOwnerId: number;
    idTransaksiGateway: string;
    nextStatus: 'berhasil' | 'gagal' | 'kedaluwarsa';
  }): Promise<PaymentDto>;
}

function mapPaymentRow(row: {
  id_pembayaran: number;
  id_pesanan: number;
  metode_pembayaran: string | null;
  jumlah_bayar: string;
  status_pembayaran: string;
  id_transaksi_gateway: string | null;
  dibayar_pada: Date | null;
  dibuat_pada: Date;
}): PaymentDto {
  return {
    id_pembayaran: row.id_pembayaran,
    id_pesanan: row.id_pesanan,
    metode_pembayaran: row.metode_pembayaran,
    jumlah_bayar: Number(row.jumlah_bayar),
    status_pembayaran: row.status_pembayaran as PaymentStatus,
    id_transaksi_gateway: row.id_transaksi_gateway,
    dibayar_pada: row.dibayar_pada ? row.dibayar_pada.toISOString() : null,
    dibuat_pada: row.dibuat_pada.toISOString(),
  };
}

export function createDrizzlePaymentRepository(): PaymentRepository {
  return {
    async findOrderForPayment(idPesanan) {
      const rows = await db
        .select({
          id_pesanan: pesanan.id_pesanan,
          kode_pesanan: pesanan.kode_pesanan,
          id_pembeli: pesanan.id_pembeli,
          id_penjual: pesanan.id_penjual,
          seller_owner_id_pengguna: profilPenjual.id_pengguna,
          status_pesanan: pesanan.status_pesanan,
          total_harga: pesanan.total_harga,
        })
        .from(pesanan)
        .innerJoin(profilPenjual, eq(pesanan.id_penjual, profilPenjual.id_penjual))
        .where(eq(pesanan.id_pesanan, idPesanan))
        .limit(1);

      const row = rows[0];
      if (!row) return null;
      return {
        ...row,
        status_pesanan: row.status_pesanan as OrderStatus,
        total_harga: Number(row.total_harga),
      };
    },

    async listPaymentsByOrderId(idPesanan) {
      const rows = await db
        .select()
        .from(pembayaran)
        .where(eq(pembayaran.id_pesanan, idPesanan))
        .orderBy(desc(pembayaran.dibuat_pada), desc(pembayaran.id_pembayaran));

      return rows.map(mapPaymentRow);
    },

    async createPayment({ idPesanan, metodePembayaran, jumlahBayar, idTransaksiGateway }) {
      const [created] = await db
        .insert(pembayaran)
        .values({
          id_pesanan: idPesanan,
          metode_pembayaran: metodePembayaran,
          jumlah_bayar: jumlahBayar.toFixed(2),
          status_pembayaran: 'menunggu',
          id_transaksi_gateway: idTransaksiGateway,
        })
        .returning();

      return mapPaymentRow(created);
    },

    async findPaymentByGatewayId(idTransaksiGateway) {
      const rows = await db
        .select({
          id_pembayaran: pembayaran.id_pembayaran,
          id_pesanan: pembayaran.id_pesanan,
          kode_pesanan: pesanan.kode_pesanan,
          id_pembeli: pesanan.id_pembeli,
          seller_owner_id_pengguna: profilPenjual.id_pengguna,
          status_pembayaran: pembayaran.status_pembayaran,
          id_transaksi_gateway: pembayaran.id_transaksi_gateway,
        })
        .from(pembayaran)
        .innerJoin(pesanan, eq(pembayaran.id_pesanan, pesanan.id_pesanan))
        .innerJoin(profilPenjual, eq(pesanan.id_penjual, profilPenjual.id_penjual))
        .where(eq(pembayaran.id_transaksi_gateway, idTransaksiGateway))
        .limit(1);

      const row = rows[0];
      if (!row) return null;
      return {
        ...row,
        status_pembayaran: row.status_pembayaran as PaymentStatus,
      };
    },

    async updatePaymentFromWebhookTransaction({
      idPembayaran,
      idPesanan,
      kodePesanan,
      idPembeli,
      sellerOwnerId,
      idTransaksiGateway,
      nextStatus,
    }) {
      return db.transaction(async (tx) => {
        const now = new Date();
        const [updated] = await tx
          .update(pembayaran)
          .set({
            status_pembayaran: nextStatus,
            ...(nextStatus === 'berhasil' ? { dibayar_pada: now } : {}),
          })
          .where(eq(pembayaran.id_pembayaran, idPembayaran))
          .returning();

        if (nextStatus === 'berhasil') {
          const recipients = [...new Set([idPembeli, sellerOwnerId])];
          await tx.insert(notifikasi).values(
            recipients.map((recipientId) => ({
              id_pengguna: recipientId,
              jenis_notifikasi: 'status_pesanan',
              judul: `Pembayaran pesanan ${kodePesanan} berhasil`,
              isi: `Pembayaran sandbox (${idTransaksiGateway}) telah terkonfirmasi lunas.`,
              id_referensi: idPesanan,
            }))
          );
        }

        return mapPaymentRow(updated);
      });
    },
  };
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyWebhookSignature(providedSignature?: string | null): boolean {
  if (!providedSignature) return false;
  const configuredKey = env.PAYMENT_GATEWAY_SERVER_KEY.trim();

  if (configuredKey.length > 0) {
    return safeEqualString(providedSignature, configuredKey);
  }

  // Fallback khusus demo/sandbox lokal bila key belum diisi (non-produksi)
  if (env.NODE_ENV !== 'production') {
    return safeEqualString(providedSignature, 'demo-sandbox-signature');
  }

  return false;
}

export interface PaymentService {
  listPayments(user: AuthUser, idPesanan: number): Promise<PaymentDto[]>;
  initiatePayment(
    user: AuthUser,
    idPesanan: number,
    input: InitiatePaymentInput
  ): Promise<PaymentDto>;
  handleWebhook(
    input: PaymentWebhookInput,
    headerSignature?: string | null
  ): Promise<PaymentDto>;
}

export function createPaymentService(
  repo: PaymentRepository = createDrizzlePaymentRepository(),
  signatureVerifier: (sig?: string | null) => boolean = verifyWebhookSignature
): PaymentService {
  return {
    async listPayments(user, idPesanan) {
      const order = await repo.findOrderForPayment(idPesanan);
      if (!order) {
        throw new NotFoundError('Pesanan tidak ditemukan.');
      }

      const isBuyer = order.id_pembeli === user.id_pengguna;
      const isSeller = Boolean(
        user.profil_penjual && user.profil_penjual.id_penjual === order.id_penjual
      );
      const isAdmin = user.peran === 'admin';

      if (!isBuyer && !isSeller && !isAdmin) {
        throw new ForbiddenError('Anda tidak memiliki izin melihat pembayaran pesanan ini.');
      }

      return repo.listPaymentsByOrderId(idPesanan);
    },

    async initiatePayment(user, idPesanan, input) {
      const order = await repo.findOrderForPayment(idPesanan);
      if (!order) {
        throw new NotFoundError('Pesanan tidak ditemukan.');
      }

      if (order.id_pembeli !== user.id_pengguna) {
        throw new ForbiddenError('Hanya pembeli pemilik pesanan yang dapat memulai pembayaran.');
      }

      if (order.status_pesanan !== 'disepakati') {
        throw new ConflictError('Pembayaran hanya dapat dimulai setelah pesanan disepakati penjual.');
      }

      const existing = await repo.listPaymentsByOrderId(idPesanan);
      if (existing.some((p) => p.status_pembayaran === 'berhasil')) {
        throw new ConflictError('Pesanan ini sudah memiliki pembayaran yang berhasil.');
      }
      if (existing.some((p) => p.status_pembayaran === 'menunggu')) {
        throw new ConflictError('Masih ada percobaan pembayaran yang menunggu konfirmasi.');
      }

      const suffix = `${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;
      const gatewayId = `SANDBOX-TRX-${suffix}`;

      const created = await repo.createPayment({
        idPesanan: order.id_pesanan,
        metodePembayaran: input.metode_pembayaran,
        jumlahBayar: order.total_harga,
        idTransaksiGateway: gatewayId,
      });

      return {
        ...created,
        payment_url: `${env.FRONTEND_URL.split(',')[0]?.trim().replace(/\/$/, '') ?? 'http://localhost:3000'}/pesanan/${order.id_pesanan}?payment=${gatewayId}`,
        snap_token: `sandbox-token-${gatewayId}`,
      };
    },

    async handleWebhook(input, headerSignature) {
      const signature = headerSignature || input.signature_key;
      if (!signatureVerifier(signature)) {
        throw new UnauthorizedError('Tanda tangan webhook pembayaran tidak valid.');
      }

      const existing = await repo.findPaymentByGatewayId(input.id_transaksi_gateway);
      if (!existing) {
        throw new NotFoundError('Transaksi pembayaran tidak ditemukan.');
      }

      if (existing.status_pembayaran !== 'menunggu') {
        throw new ConflictError('Status pembayaran ini sudah final.');
      }

      return repo.updatePaymentFromWebhookTransaction({
        idPembayaran: existing.id_pembayaran,
        idPesanan: existing.id_pesanan,
        kodePesanan: existing.kode_pesanan,
        idPembeli: existing.id_pembeli,
        sellerOwnerId: existing.seller_owner_id_pengguna,
        idTransaksiGateway: input.id_transaksi_gateway,
        nextStatus: input.status_pembayaran,
      });
    },
  };
}

export const paymentService = createPaymentService();
