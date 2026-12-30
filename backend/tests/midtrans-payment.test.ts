import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { generateAccessToken } from '../src/lib/token';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  computeMidtransSignature,
  createPaymentService,
  mapMidtransStatus,
  verifyMidtransSignature,
  type MidtransClient,
  type MidtransStatusResponse,
  type MidtransTransactionPayload,
  type PaymentDto,
  type PaymentRepository,
} from '../src/services/payment.service';
import type { AuthUser } from '../src/types/hono';

function createMidtransHarness(serverKey = 'SB-Mid-server-TESTKEY123') {
  const users = new Map<number, AuthUser>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();
  const payments: PaymentDto[] = [];
  const notifications: Array<{ id_pengguna: number; judul: string }> = [];
  let nextPayId = 1;
  let lastSnapPayload: MidtransTransactionPayload | null = null;
  let nextStatusResponse: MidtransStatusResponse = {
    status_code: '201',
    transaction_id: 'mid-tx-001',
    transaction_status: 'pending',
    payment_type: 'qris',
    gross_amount: '50000.00',
  };

  const seedUser = (u: AuthUser) => {
    users.set(u.id_pengguna, u);
    const tok = generateAccessToken();
    tokens.set(tok.tokenHash, { tokenId: tokens.size + 1, userId: u.id_pengguna });
    return tok.plainToken;
  };

  const buyerToken = seedUser({
    id_pengguna: 5,
    nama: 'Budi Santoso',
    email: 'pembeli1@demo.bgm.id',
    no_telepon: '081100000005',
    kecamatan: 'Banjarmasin Timur',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const order = {
    id_pesanan: 10,
    kode_pesanan: 'BGM-20261230-0010',
    id_pembeli: 5,
    id_penjual: 1,
    seller_owner_id_pengguna: 2,
    status_pesanan: 'disepakati' as const,
    total_harga: 50000,
    buyer_nama: 'Budi Santoso',
    buyer_email: 'pembeli1@demo.bgm.id',
    buyer_phone: '081100000005',
    items: [
      { id_produk: 1, nama_produk: 'Pupuk Kompos Organik Matang 10 kg', jumlah: 2, harga_satuan: 25000 },
    ],
  };

  const repo: PaymentRepository = {
    async findOrderForPayment(idPesanan) {
      return idPesanan === 10 ? order : null;
    },
    async listPaymentsByOrderId(idPesanan) {
      return payments.filter((p) => p.id_pesanan === idPesanan);
    },
    async createPayment({ idPesanan, metodePembayaran, jumlahBayar, idTransaksiGateway }) {
      const created: PaymentDto = {
        id_pembayaran: nextPayId++,
        id_pesanan: idPesanan,
        metode_pembayaran: metodePembayaran,
        jumlah_bayar: jumlahBayar,
        status_pembayaran: 'menunggu',
        id_transaksi_gateway: idTransaksiGateway,
        dibayar_pada: null,
        dibuat_pada: new Date().toISOString(),
      };
      payments.unshift(created);
      return created;
    },
    async findPaymentByGatewayId(gatewayId) {
      const found = payments.find((p) => p.id_transaksi_gateway === gatewayId);
      if (!found) return null;
      return {
        id_pembayaran: found.id_pembayaran,
        id_pesanan: found.id_pesanan,
        kode_pesanan: order.kode_pesanan,
        id_pembeli: order.id_pembeli,
        seller_owner_id_pengguna: order.seller_owner_id_pengguna,
        status_pembayaran: found.status_pembayaran,
        id_transaksi_gateway: found.id_transaksi_gateway,
      };
    },
    async updatePaymentFromWebhookTransaction({
      idPembayaran,
      idPembeli,
      sellerOwnerId,
      kodePesanan,
      nextStatus,
    }) {
      const target = payments.find((p) => p.id_pembayaran === idPembayaran)!;
      target.status_pembayaran = nextStatus;
      if (nextStatus === 'berhasil') {
        target.dibayar_pada = new Date().toISOString();
        notifications.push({ id_pengguna: idPembeli, judul: `Pembayaran pesanan ${kodePesanan} berhasil` });
        notifications.push({ id_pengguna: sellerOwnerId, judul: `Pembayaran pesanan ${kodePesanan} berhasil` });
      }
      return { ...target };
    },
  };

  const fakeMidtrans: MidtransClient = {
    isConfigured: () => true,
    getMode: () => 'midtrans_sandbox',
    getClientKey: () => 'SB-Mid-client-TESTKEY123',
    async createSnapTransaction(payload) {
      lastSnapPayload = payload;
      return {
        token: 'snap-tok-real-123',
        redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok-real-123',
      };
    },
    async getTransactionStatus(orderId) {
      return { ...nextStatusResponse, order_id: orderId };
    },
  };

  const authMiddleware = createAuthMiddleware(async (hash) => {
    const entry = tokens.get(hash);
    if (!entry) return null;
    const user = users.get(entry.userId);
    if (!user) return null;
    return { tokenId: entry.tokenId, expiresAt: new Date(Date.now() + 60_000), user };
  });

  const service = createPaymentService(
    repo,
    () => false,
    fakeMidtrans,
    (input) => verifyMidtransSignature(input, serverKey)
  );

  const app = createApp({ payment: { service, authMiddleware } });

  return {
    app,
    buyerToken,
    serverKey,
    payments,
    notifications,
    getLastSnapPayload: () => lastSnapPayload,
    setNextStatusResponse: (resp: MidtransStatusResponse) => {
      nextStatusResponse = resp;
    },
  };
}

describe('Integrasi Midtrans Snap Sandbox (FR-07)', () => {
  it('memetakan status transaksi Midtrans dengan benar', () => {
    expect(mapMidtransStatus('settlement')).toBe('berhasil');
    expect(mapMidtransStatus('capture', 'accept')).toBe('berhasil');
    expect(mapMidtransStatus('capture', 'challenge')).toBe('menunggu');
    expect(mapMidtransStatus('pending')).toBe('menunggu');
    expect(mapMidtransStatus('expire')).toBe('kedaluwarsa');
    expect(mapMidtransStatus('deny')).toBe('gagal');
    expect(mapMidtransStatus('cancel')).toBe('gagal');
  });

  it('membuat Snap transaction, mengembalikan config publik, dan sync status langsung dari Midtrans API', async () => {
    const h = createMidtransHarness();

    // Config publik tidak pernah membocorkan Server Key
    const cfgRes = await h.app.request('/api/v1/payments/config');
    expect(cfgRes.status).toBe(200);
    const cfgJson = (await cfgRes.json()) as {
      data: { mode: string; midtrans_configured: boolean; midtrans_client_key: string; server_key?: string };
    };
    expect(cfgJson.data.mode).toBe('midtrans_sandbox');
    expect(cfgJson.data.midtrans_configured).toBe(true);
    expect(cfgJson.data.midtrans_client_key).toBe('SB-Mid-client-TESTKEY123');
    expect(cfgJson.data.server_key).toBeUndefined();

    // Buat transaksi Snap
    const initRes = await h.app.request('/api/v1/orders/10/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${h.buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ metode_pembayaran: 'qris' }),
    });
    expect(initRes.status).toBe(201);
    const initJson = (await initRes.json()) as {
      data: PaymentDto;
    };
    expect(initJson.data.mode).toBe('midtrans_sandbox');
    expect(initJson.data.snap_token).toBe('snap-tok-real-123');
    expect(initJson.data.payment_url).toContain('app.sandbox.midtrans.com');
    expect(h.getLastSnapPayload()?.transaction_details.gross_amount).toBe(50000);
    expect(h.getLastSnapPayload()?.item_details?.[0]?.quantity).toBe(2);

    // Sync saat masih pending
    const syncPending = await h.app.request('/api/v1/orders/10/payments/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${h.buyerToken}` },
    });
    expect(syncPending.status).toBe(200);
    const spJson = (await syncPending.json()) as {
      data: { payment: PaymentDto; changed: boolean; verification: { verified_from: string } };
    };
    expect(spJson.data.changed).toBe(false);
    expect(spJson.data.payment.status_pembayaran).toBe('menunggu');
    expect(spJson.data.verification.verified_from).toBe('midtrans_api');

    // Simulasi pembeli selesai bayar di Midtrans Sandbox -> settlement
    h.setNextStatusResponse({
      status_code: '200',
      transaction_id: 'mid-tx-settled-999',
      transaction_status: 'settlement',
      fraud_status: 'accept',
      payment_type: 'qris',
      gross_amount: '50000.00',
      settlement_time: '2026-12-30 20:40:00',
    });

    const syncSettled = await h.app.request('/api/v1/orders/10/payments/sync', {
      method: 'POST',
      headers: { Authorization: `Bearer ${h.buyerToken}` },
    });
    expect(syncSettled.status).toBe(200);
    const ssJson = (await syncSettled.json()) as {
      data: {
        changed: boolean;
        payment: PaymentDto;
        verification: { transaction_id: string; settlement_time: string; transaction_status: string };
      };
    };
    expect(ssJson.data.changed).toBe(true);
    expect(ssJson.data.payment.status_pembayaran).toBe('berhasil');
    expect(ssJson.data.verification.transaction_id).toBe('mid-tx-settled-999');
    expect(ssJson.data.verification.transaction_status).toBe('settlement');
    expect(h.notifications).toHaveLength(2);
  });

  it('memverifikasi signature SHA-512 webhook resmi Midtrans', async () => {
    const h = createMidtransHarness();

    const initRes = await h.app.request('/api/v1/orders/10/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${h.buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ metode_pembayaran: 'va_bca' }),
    });
    const orderId = ((await initRes.json()) as { data: PaymentDto }).data.id_transaksi_gateway!;

    // Signature salah -> 401
    const badRes = await h.app.request('/api/v1/webhooks/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '50000.00',
        signature_key: 'invalid-sha512',
        transaction_status: 'settlement',
      }),
    });
    expect(badRes.status).toBe(401);

    // Signature SHA-512 valid -> 200 berhasil + bukti verifikasi tersimpan
    const validSig = computeMidtransSignature(orderId, '200', '50000.00', h.serverKey);
    const okRes = await h.app.request('/api/v1/webhooks/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '50000.00',
        signature_key: validSig,
        transaction_status: 'settlement',
        fraud_status: 'accept',
        payment_type: 'bank_transfer',
        transaction_id: 'mid-wh-777',
        settlement_time: '2026-12-30 20:45:00',
      }),
    });
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as {
      data: PaymentDto;
    };
    expect(okJson.data.status_pembayaran).toBe('berhasil');
    expect(okJson.data.verification?.verified_from).toBe('midtrans_webhook');
    expect(okJson.data.verification?.transaction_id).toBe('mid-wh-777');
    expect(h.notifications).toHaveLength(2);
  });
});
