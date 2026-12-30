import { createHash, timingSafeEqual } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../db/client';
import { itemPesanan, notifikasi, pembayaran, pesanan, pengguna, produk, profilPenjual } from '../db/schema';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../lib/app-error';
import type { OrderStatus, PaymentStatus } from '../lib/enums';
import type { AuthUser } from '../types/hono';
import type { InitiatePaymentInput, MidtransWebhookInput } from '../validators/payment.schema';

export type PaymentMode = 'midtrans_sandbox' | 'midtrans_production' | 'local_sandbox';

export interface PaymentVerificationProof {
  provider: 'midtrans' | 'local_sandbox';
  verified_from: 'midtrans_api' | 'midtrans_webhook' | 'internal_webhook';
  verified_at: string;
  order_id: string;
  transaction_id?: string | null;
  transaction_status?: string | null;
  fraud_status?: string | null;
  payment_type?: string | null;
  gross_amount?: string | null;
  settlement_time?: string | null;
  va_numbers?: Array<{ bank: string; va_number: string }>;
  bill_key?: string | null;
  biller_code?: string | null;
}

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
  mode?: PaymentMode;
  midtrans_client_key?: string;
  verification?: PaymentVerificationProof | null;
}

export interface OrderForPaymentMeta {
  id_pesanan: number;
  kode_pesanan: string;
  id_pembeli: number;
  id_penjual: number;
  seller_owner_id_pengguna: number;
  status_pesanan: OrderStatus;
  total_harga: number;
  buyer_nama?: string;
  buyer_email?: string;
  buyer_phone?: string | null;
  items?: Array<{
    id_produk: number;
    nama_produk: string;
    jumlah: number;
    harga_satuan: number;
  }>;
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

export interface MidtransTransactionPayload {
  transaction_details: {
    order_id: string;
    gross_amount: number;
  };
  customer_details: {
    first_name: string;
    email: string;
    phone?: string;
  };
  item_details?: Array<{
    id: string;
    price: number;
    quantity: number;
    name: string;
  }>;
  enabled_payments?: string[];
  callbacks: {
    finish: string;
  };
}

export interface MidtransStatusResponse {
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  order_id?: string;
  gross_amount?: string;
  payment_type?: string;
  transaction_time?: string;
  settlement_time?: string;
  transaction_status?: string;
  fraud_status?: string;
  va_numbers?: Array<{ bank: string; va_number: string }>;
  bill_key?: string;
  biller_code?: string;
}

export interface MidtransClient {
  isConfigured(): boolean;
  getMode(): PaymentMode;
  getClientKey(): string;
  createSnapTransaction(
    payload: MidtransTransactionPayload
  ): Promise<{ token: string; redirect_url: string }>;
  getTransactionStatus(orderId: string): Promise<MidtransStatusResponse>;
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
    sourceLabel?: string;
  }): Promise<PaymentDto>;
}

interface CachedGatewayMeta {
  payment_url?: string;
  snap_token?: string;
  mode: PaymentMode;
  verification?: PaymentVerificationProof | null;
}

// Cache ringan non-persisten agar tombol buka ulang halaman bayar & bukti verifikasi tetap tersedia
// tanpa mengubah skema 14 tabel PostgreSQL baseline UTS.
const gatewayMetaCache = new Map<string, CachedGatewayMeta>();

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
  const cached = row.id_transaksi_gateway
    ? gatewayMetaCache.get(row.id_transaksi_gateway)
    : undefined;

  return {
    id_pembayaran: row.id_pembayaran,
    id_pesanan: row.id_pesanan,
    metode_pembayaran: row.metode_pembayaran,
    jumlah_bayar: Number(row.jumlah_bayar),
    status_pembayaran: row.status_pembayaran as PaymentStatus,
    id_transaksi_gateway: row.id_transaksi_gateway,
    dibayar_pada: row.dibayar_pada ? row.dibayar_pada.toISOString() : null,
    dibuat_pada: row.dibuat_pada.toISOString(),
    ...(cached?.payment_url ? { payment_url: cached.payment_url } : {}),
    ...(cached?.snap_token ? { snap_token: cached.snap_token } : {}),
    ...(cached?.mode ? { mode: cached.mode } : {}),
    ...(cached?.verification ? { verification: cached.verification } : {}),
  };
}

export function createMidtransClient(
  config: {
    provider?: string;
    isProduction?: boolean;
    serverKey?: string;
    clientKey?: string;
  } = {}
): MidtransClient {
  const provider = (config.provider ?? env.PAYMENT_GATEWAY_PROVIDER).toLowerCase();
  const isProduction = config.isProduction ?? env.PAYMENT_GATEWAY_IS_PRODUCTION;
  const serverKey = (config.serverKey ?? env.PAYMENT_GATEWAY_SERVER_KEY).trim();
  const clientKey = (config.clientKey ?? env.PAYMENT_GATEWAY_CLIENT_KEY).trim();

  const snapBaseUrl = isProduction
    ? 'https://app.midtrans.com'
    : 'https://app.sandbox.midtrans.com';
  const apiBaseUrl = isProduction
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';

  const authHeader = () => `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  return {
    isConfigured() {
      return provider === 'midtrans' && serverKey.length > 0;
    },
    getMode() {
      if (provider !== 'midtrans' || serverKey.length === 0) {
        return 'local_sandbox';
      }
      return isProduction ? 'midtrans_production' : 'midtrans_sandbox';
    },
    getClientKey() {
      return clientKey;
    },
    async createSnapTransaction(payload) {
      const response = await fetch(`${snapBaseUrl}/snap/v1/transactions`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: authHeader(),
        },
        body: JSON.stringify(payload),
      });

      const body = (await response.json().catch(() => null)) as
        | { token?: string; redirect_url?: string; error_messages?: string[] }
        | null;

      if (!response.ok || !body?.token || !body?.redirect_url) {
        const reason = body?.error_messages?.join('; ') || `HTTP ${response.status}`;
        throw new AppError(
          `Gagal membuat transaksi pembayaran pada Midtrans Sandbox (${reason}). Periksa konfigurasi Server Key.`,
          502
        );
      }

      return { token: body.token, redirect_url: body.redirect_url };
    },
    async getTransactionStatus(orderId) {
      const response = await fetch(
        `${apiBaseUrl}/v2/${encodeURIComponent(orderId)}/status`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: authHeader(),
          },
        }
      );

      const body = (await response.json().catch(() => null)) as MidtransStatusResponse | null;
      if (!response.ok || !body) {
        throw new AppError(
          'Gagal mengambil status transaksi dari Midtrans Sandbox. Pastikan transaksi sudah dipilih metodenya di halaman pembayaran.',
          502
        );
      }

      return body;
    },
  };
}

export function mapMidtransStatus(
  transactionStatus?: string | null,
  fraudStatus?: string | null
): PaymentStatus {
  const status = (transactionStatus ?? '').toLowerCase();
  const fraud = (fraudStatus ?? '').toLowerCase();

  if (status === 'settlement') {
    return 'berhasil';
  }
  if (status === 'capture') {
    return !fraud || fraud === 'accept' ? 'berhasil' : 'menunggu';
  }
  if (status === 'expire') {
    return 'kedaluwarsa';
  }
  if (status === 'deny' || status === 'cancel' || status === 'failure') {
    return 'gagal';
  }
  return 'menunggu';
}

export function mapEnabledPayments(method: string): string[] | undefined {
  switch (method) {
    case 'qris':
      return ['other_qris', 'gopay', 'shopeepay'];
    case 'va_bca':
      return ['bca_va'];
    case 'ewallet':
      return ['gopay', 'shopeepay'];
    default:
      return undefined;
  }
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

export function computeMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey = env.PAYMENT_GATEWAY_SERVER_KEY.trim()
): string {
  return createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');
}

export function verifyMidtransSignature(
  input: Pick<MidtransWebhookInput, 'order_id' | 'status_code' | 'gross_amount' | 'signature_key'>,
  serverKey = env.PAYMENT_GATEWAY_SERVER_KEY.trim()
): boolean {
  if (!serverKey || !input.signature_key) return false;
  const expected = computeMidtransSignature(
    input.order_id,
    input.status_code,
    input.gross_amount,
    serverKey
  );
  return safeEqualString(input.signature_key.toLowerCase(), expected.toLowerCase());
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
          buyer_nama: pengguna.nama,
          buyer_email: pengguna.email,
          buyer_phone: pengguna.no_telepon,
        })
        .from(pesanan)
        .innerJoin(profilPenjual, eq(pesanan.id_penjual, profilPenjual.id_penjual))
        .innerJoin(pengguna, eq(pesanan.id_pembeli, pengguna.id_pengguna))
        .where(eq(pesanan.id_pesanan, idPesanan))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      const items = await db
        .select({
          id_produk: itemPesanan.id_produk,
          nama_produk: produk.nama_produk,
          jumlah: itemPesanan.jumlah,
          harga_satuan: itemPesanan.harga_satuan,
        })
        .from(itemPesanan)
        .innerJoin(produk, eq(itemPesanan.id_produk, produk.id_produk))
        .where(eq(itemPesanan.id_pesanan, idPesanan));

      return {
        id_pesanan: row.id_pesanan,
        kode_pesanan: row.kode_pesanan,
        id_pembeli: row.id_pembeli,
        id_penjual: row.id_penjual,
        seller_owner_id_pengguna: row.seller_owner_id_pengguna,
        status_pesanan: row.status_pesanan as OrderStatus,
        total_harga: Number(row.total_harga),
        buyer_nama: row.buyer_nama,
        buyer_email: row.buyer_email,
        buyer_phone: row.buyer_phone,
        items: items.map((it) => ({
          id_produk: it.id_produk,
          nama_produk: it.nama_produk,
          jumlah: Number(it.jumlah),
          harga_satuan: Number(it.harga_satuan),
        })),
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
      sourceLabel = 'Pembayaran sandbox',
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
              isi: `${sourceLabel} (${idTransaksiGateway}) telah terkonfirmasi lunas.`,
              id_referensi: idPesanan,
            }))
          );
        }

        return mapPaymentRow(updated);
      });
    },
  };
}

export interface PaymentService {
  getGatewayConfig(): {
    provider: string;
    mode: PaymentMode;
    midtrans_configured: boolean;
    midtrans_client_key: string;
  };
  listPayments(user: AuthUser, idPesanan: number): Promise<PaymentDto[]>;
  initiatePayment(
    user: AuthUser,
    idPesanan: number,
    input: InitiatePaymentInput
  ): Promise<PaymentDto>;
  syncPaymentStatus(user: AuthUser, idPesanan: number): Promise<{
    payment: PaymentDto;
    verification: PaymentVerificationProof;
    changed: boolean;
  }>;
  handleWebhook(
    input: {
      id_transaksi_gateway: string;
      status_pembayaran: 'berhasil' | 'gagal' | 'kedaluwarsa';
      signature_key?: string;
    },
    headerSignature?: string | null
  ): Promise<PaymentDto>;
  handleMidtransWebhook(input: MidtransWebhookInput): Promise<{
    payment: PaymentDto;
    mapped_status: PaymentStatus;
    verification: PaymentVerificationProof;
  }>;
}

export function createPaymentService(
  repo: PaymentRepository = createDrizzlePaymentRepository(),
  signatureVerifier: (sig?: string | null) => boolean = verifyWebhookSignature,
  midtrans: MidtransClient = createMidtransClient(),
  midtransSignatureVerifier: (
    input: Pick<MidtransWebhookInput, 'order_id' | 'status_code' | 'gross_amount' | 'signature_key'>
  ) => boolean = (input) => verifyMidtransSignature(input)
): PaymentService {
  function assertOrderAccess(user: AuthUser, order: OrderForPaymentMeta) {
    const isBuyer = order.id_pembeli === user.id_pengguna;
    const isSeller = Boolean(
      user.profil_penjual && user.profil_penjual.id_penjual === order.id_penjual
    );
    const isAdmin = user.peran === 'admin';

    if (!isBuyer && !isSeller && !isAdmin) {
      throw new ForbiddenError('Anda tidak memiliki izin melihat pembayaran pesanan ini.');
    }
  }

  return {
    getGatewayConfig() {
      const mode = midtrans.getMode();
      return {
        provider: midtrans.isConfigured() ? 'midtrans' : 'local_sandbox',
        mode,
        midtrans_configured: midtrans.isConfigured(),
        midtrans_client_key: midtrans.getClientKey(),
      };
    },

    async listPayments(user, idPesanan) {
      const order = await repo.findOrderForPayment(idPesanan);
      if (!order) {
        throw new NotFoundError('Pesanan tidak ditemukan.');
      }

      assertOrderAccess(user, order);
      const list = await repo.listPaymentsByOrderId(idPesanan);
      return list.map((p) => {
        const cached = p.id_transaksi_gateway
          ? gatewayMetaCache.get(p.id_transaksi_gateway)
          : undefined;
        return {
          ...p,
          mode: cached?.mode ?? midtrans.getMode(),
          ...(cached?.payment_url ? { payment_url: cached.payment_url } : {}),
          ...(cached?.snap_token ? { snap_token: cached.snap_token } : {}),
          ...(cached?.verification ? { verification: cached.verification } : {}),
        };
      });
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

      const attemptNum = existing.length + 1;
      const suffix = `${Date.now().toString().slice(-6)}-${attemptNum}`;
      const cleanOrderCode = order.kode_pesanan.replace(/[^A-Za-z0-9_-]/g, '');
      const gatewayId = `${cleanOrderCode}-P${suffix}`;
      const mode = midtrans.getMode();
      const frontendBase =
        env.FRONTEND_URL.split(',')[0]?.trim().replace(/\/$/, '') ?? 'http://localhost:3000';

      let paymentUrl = `${frontendBase}/pesanan/${order.id_pesanan}?payment=${gatewayId}`;
      let snapToken = `sandbox-token-${gatewayId}`;

      if (midtrans.isConfigured()) {
        // Midtrans Snap mewajibkan gross_amount berupa integer (Rupiah penuh)
        const grossAmount = Math.round(order.total_harga);
        const itemDetails =
          order.items && order.items.length > 0
            ? order.items.map((it) => ({
                id: `PRD-${it.id_produk}`,
                price: Math.round(it.harga_satuan),
                quantity: Math.max(1, Math.round(it.jumlah)),
                name: it.nama_produk.slice(0, 50),
              }))
            : undefined;

        // Pastikan total item_details == gross_amount agar tidak ditolak Midtrans
        const sumItems = itemDetails
          ? itemDetails.reduce((acc, it) => acc + it.price * it.quantity, 0)
          : grossAmount;

        const enabledPayments = mapEnabledPayments(input.metode_pembayaran);
        const snapRes = await midtrans.createSnapTransaction({
          transaction_details: {
            order_id: gatewayId,
            gross_amount: grossAmount,
          },
          customer_details: {
            first_name: (order.buyer_nama ?? user.nama).slice(0, 50),
            email: order.buyer_email ?? user.email,
            ...(order.buyer_phone ? { phone: order.buyer_phone } : {}),
          },
          ...(itemDetails && sumItems === grossAmount ? { item_details: itemDetails } : {}),
          ...(enabledPayments ? { enabled_payments: enabledPayments } : {}),
          callbacks: {
            finish: `${frontendBase}/pesanan/${order.id_pesanan}?payment=${encodeURIComponent(gatewayId)}`,
          },
        });

        snapToken = snapRes.token;
        paymentUrl = snapRes.redirect_url;
      }

      const created = await repo.createPayment({
        idPesanan: order.id_pesanan,
        metodePembayaran: input.metode_pembayaran,
        jumlahBayar: order.total_harga,
        idTransaksiGateway: gatewayId,
      });

      gatewayMetaCache.set(gatewayId, {
        payment_url: paymentUrl,
        snap_token: snapToken,
        mode,
        verification: null,
      });

      return {
        ...created,
        payment_url: paymentUrl,
        snap_token: snapToken,
        mode,
        ...(midtrans.isConfigured() ? { midtrans_client_key: midtrans.getClientKey() } : {}),
      };
    },

    async syncPaymentStatus(user, idPesanan) {
      const order = await repo.findOrderForPayment(idPesanan);
      if (!order) {
        throw new NotFoundError('Pesanan tidak ditemukan.');
      }

      assertOrderAccess(user, order);

      const payments = await repo.listPaymentsByOrderId(idPesanan);
      const target =
        payments.find((p) => p.status_pembayaran === 'menunggu') ??
        payments.find((p) => p.status_pembayaran === 'berhasil') ??
        payments[0];

      if (!target || !target.id_transaksi_gateway) {
        throw new NotFoundError('Belum ada percobaan pembayaran untuk pesanan ini.');
      }

      if (!midtrans.isConfigured()) {
        const verification: PaymentVerificationProof = {
          provider: 'local_sandbox',
          verified_from: 'internal_webhook',
          verified_at: new Date().toISOString(),
          order_id: target.id_transaksi_gateway,
          transaction_status: target.status_pembayaran,
          payment_type: target.metode_pembayaran,
          gross_amount: target.jumlah_bayar.toFixed(2),
          settlement_time: target.dibayar_pada,
        };
        return { payment: target, verification, changed: false };
      }

      const statusRes = await midtrans.getTransactionStatus(target.id_transaksi_gateway);
      const mapped = mapMidtransStatus(statusRes.transaction_status, statusRes.fraud_status);

      const verification: PaymentVerificationProof = {
        provider: 'midtrans',
        verified_from: 'midtrans_api',
        verified_at: new Date().toISOString(),
        order_id: statusRes.order_id ?? target.id_transaksi_gateway,
        transaction_id: statusRes.transaction_id ?? null,
        transaction_status: statusRes.transaction_status ?? null,
        fraud_status: statusRes.fraud_status ?? null,
        payment_type: statusRes.payment_type ?? target.metode_pembayaran,
        gross_amount: statusRes.gross_amount ?? target.jumlah_bayar.toFixed(2),
        settlement_time: statusRes.settlement_time ?? null,
        ...(statusRes.va_numbers ? { va_numbers: statusRes.va_numbers } : {}),
        ...(statusRes.bill_key ? { bill_key: statusRes.bill_key } : {}),
        ...(statusRes.biller_code ? { biller_code: statusRes.biller_code } : {}),
      };

      const prevCache = gatewayMetaCache.get(target.id_transaksi_gateway);
      gatewayMetaCache.set(target.id_transaksi_gateway, {
        ...prevCache,
        mode: prevCache?.mode ?? midtrans.getMode(),
        verification,
      });

      let updatedPayment = target;
      let changed = false;

      if (target.status_pembayaran === 'menunggu' && mapped !== 'menunggu') {
        updatedPayment = await repo.updatePaymentFromWebhookTransaction({
          idPembayaran: target.id_pembayaran,
          idPesanan: order.id_pesanan,
          kodePesanan: order.kode_pesanan,
          idPembeli: order.id_pembeli,
          sellerOwnerId: order.seller_owner_id_pengguna,
          idTransaksiGateway: target.id_transaksi_gateway,
          nextStatus: mapped,
          sourceLabel: 'Pembayaran Midtrans Sandbox',
        });
        changed = true;
      }

      return {
        payment: {
          ...updatedPayment,
          mode: prevCache?.mode ?? midtrans.getMode(),
          ...(prevCache?.payment_url ? { payment_url: prevCache.payment_url } : {}),
          ...(prevCache?.snap_token ? { snap_token: prevCache.snap_token } : {}),
          verification,
        },
        verification,
        changed,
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

    async handleMidtransWebhook(input) {
      if (!midtransSignatureVerifier(input)) {
        throw new UnauthorizedError('Tanda tangan SHA-512 webhook Midtrans tidak valid.');
      }

      const existing = await repo.findPaymentByGatewayId(input.order_id);
      if (!existing) {
        throw new NotFoundError('Transaksi pembayaran Midtrans tidak ditemukan.');
      }

      const mapped = mapMidtransStatus(input.transaction_status, input.fraud_status);

      const verification: PaymentVerificationProof = {
        provider: 'midtrans',
        verified_from: 'midtrans_webhook',
        verified_at: new Date().toISOString(),
        order_id: input.order_id,
        transaction_id: input.transaction_id ?? null,
        transaction_status: input.transaction_status,
        fraud_status: input.fraud_status ?? null,
        payment_type: input.payment_type ?? null,
        gross_amount: input.gross_amount,
        settlement_time: input.settlement_time ?? null,
      };

      const prevCache = gatewayMetaCache.get(input.order_id);
      gatewayMetaCache.set(input.order_id, {
        ...prevCache,
        mode: prevCache?.mode ?? midtrans.getMode(),
        verification,
      });

      // Status pending / sudah final -> balas idempotent tanpa error agar Midtrans berhenti retry
      if (mapped === 'menunggu' || existing.status_pembayaran !== 'menunggu') {
        return {
          payment: {
            id_pembayaran: existing.id_pembayaran,
            id_pesanan: existing.id_pesanan,
            metode_pembayaran: input.payment_type ?? null,
            jumlah_bayar: Number(input.gross_amount),
            status_pembayaran: existing.status_pembayaran,
            id_transaksi_gateway: existing.id_transaksi_gateway,
            dibayar_pada: null,
            dibuat_pada: new Date().toISOString(),
            verification,
          },
          mapped_status: existing.status_pembayaran,
          verification,
        };
      }

      const updated = await repo.updatePaymentFromWebhookTransaction({
        idPembayaran: existing.id_pembayaran,
        idPesanan: existing.id_pesanan,
        kodePesanan: existing.kode_pesanan,
        idPembeli: existing.id_pembeli,
        sellerOwnerId: existing.seller_owner_id_pengguna,
        idTransaksiGateway: input.order_id,
        nextStatus: mapped,
        sourceLabel: 'Pembayaran Midtrans Sandbox',
      });

      return {
        payment: { ...updated, verification },
        mapped_status: mapped,
        verification,
      };
    },
  };
}

export const paymentService = createPaymentService();
