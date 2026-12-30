import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

export const METODE_PEMBAYARAN_OPTIONS = [
  { value: 'qris', label: 'QRIS (Sandbox)', helper: 'Pindai QR simulasi untuk konfirmasi instan' },
  { value: 'va_bca', label: 'Transfer Virtual Account (Sandbox)', helper: 'Nomor VA uji untuk demo pembayaran' },
  { value: 'ewallet', label: 'Dompet Digital (Sandbox)', helper: 'Simulasi pembayaran dompet digital' },
];

function requireCurrentUser(db) {
  const stored = authStorage.getUser();
  if (!stored) {
    throw new ApiError('Silakan masuk terlebih dahulu untuk mengakses pembayaran.', { status: 401 });
  }
  const user = db.pengguna.find((u) => Number(u.id_pengguna) === Number(stored.id_pengguna));
  if (!user) {
    throw new ApiError('Sesi akun tidak ditemukan. Silakan masuk kembali.', { status: 401 });
  }
  return user;
}

export const paymentService = {
  async getGatewayConfig() {
    if (isMockApiEnabled()) {
      return {
        success: true,
        message: 'Mode mock aktif.',
        data: {
          provider: 'mock',
          mode: 'mock',
          midtrans_configured: false,
          midtrans_client_key: '',
        },
      };
    }

    return apiRequest('/payments/config', { skipAuth: true });
  },

  async getPayments(orderId) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/orders/${orderId}/payments`);
    }

    await mockDelay(120);
    const db = getMockDb();
    requireCurrentUser(db);

    const list = db.pembayaran
      .filter((p) => Number(p.id_pesanan) === Number(orderId))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

    return {
      success: true,
      message: 'Riwayat pembayaran berhasil dimuat.',
      data: list,
    };
  },

  async initiatePayment(orderId, { metode_pembayaran = 'qris' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/orders/${orderId}/payments`, {
        method: 'POST',
        body: { metode_pembayaran },
      });
    }

    await mockDelay(220);
    const db = getMockDb();
    const user = requireCurrentUser(db);
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      throw new ApiError('Pesanan tidak ditemukan.', { status: 404 });
    }
    if (Number(order.id_pembeli) !== Number(user.id_pengguna)) {
      throw new ApiError('Hanya pembeli pemilik pesanan yang dapat memulai pembayaran.', { status: 403 });
    }
    if (order.status_pesanan !== 'disepakati') {
      throw new ApiError('Pembayaran hanya dapat dimulai setelah pesanan disepakati penjual.', { status: 409 });
    }

    const existingPayments = db.pembayaran.filter((p) => Number(p.id_pesanan) === Number(orderId));
    if (existingPayments.some((p) => p.status_pembayaran === 'berhasil')) {
      throw new ApiError('Pesanan ini sudah memiliki pembayaran yang berhasil.', { status: 409 });
    }
    if (existingPayments.some((p) => p.status_pembayaran === 'menunggu')) {
      throw new ApiError('Masih ada percobaan pembayaran yang menunggu konfirmasi.', { status: 409 });
    }

    const now = new Date().toISOString();
    const nextPaymentId = nextId(db.pembayaran, 'id_pembayaran');
    const created = {
      id_pembayaran: nextPaymentId,
      id_pesanan: order.id_pesanan,
      metode_pembayaran,
      jumlah_bayar: order.total_harga,
      status_pembayaran: 'menunggu',
      id_transaksi_gateway: `SANDBOX-TRX-${Date.now().toString().slice(-8)}-${nextPaymentId}`,
      dibayar_pada: null,
      dibuat_pada: now,
    };

    db.pembayaran.unshift(created);
    saveMockDb(db);

    return {
      success: true,
      message: 'Transaksi pembayaran sandbox berhasil dibuat. Selesaikan simulasi pembayaran di panel ini.',
      data: created,
    };
  },

  async syncPaymentStatus(orderId) {
    if (isMockApiEnabled()) {
      throw new ApiError('Sinkronisasi status langsung hanya tersedia pada mode API live.', { status: 400 });
    }

    return apiRequest(`/orders/${orderId}/payments/sync`, {
      method: 'POST',
    });
  },

  /**
   * Simulasi callback webhook Payment Gateway untuk mode mock maupun sandbox lokal (FR-07).
   */
  async simulateSandboxCallback(paymentId, { status_pembayaran, id_transaksi_gateway = null }) {
    if (!isMockApiEnabled()) {
      if (!id_transaksi_gateway) {
        throw new ApiError('ID transaksi gateway diperlukan untuk simulasi webhook sandbox.', { status: 422 });
      }
      return apiRequest('/webhooks/payment', {
        method: 'POST',
        skipAuth: true,
        headers: { 'X-Signature-Key': 'demo-sandbox-signature' },
        body: {
          id_transaksi_gateway,
          status_pembayaran,
          signature_key: 'demo-sandbox-signature',
        },
      });
    }

    await mockDelay(220);
    const db = getMockDb();
    const payment = db.pembayaran.find((p) => Number(p.id_pembayaran) === Number(paymentId));
    if (!payment) {
      throw new ApiError('Data pembayaran tidak ditemukan.', { status: 404 });
    }
    if (payment.status_pembayaran !== 'menunggu') {
      throw new ApiError('Status pembayaran ini sudah final.', { status: 409 });
    }

    const allowed = ['berhasil', 'gagal', 'kedaluwarsa'];
    if (!allowed.includes(status_pembayaran)) {
      throw new ApiError('Status simulasi pembayaran tidak valid.', { status: 422 });
    }

    const now = new Date().toISOString();
    payment.status_pembayaran = status_pembayaran;
    if (status_pembayaran === 'berhasil') {
      payment.dibayar_pada = now;
    }

    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(payment.id_pesanan));
    if (order && status_pembayaran === 'berhasil') {
      const sellerUser = db.pengguna.find(
        (u) => Number(u.profil_penjual?.id_penjual) === Number(order.id_penjual),
      );
      [order.id_pembeli, sellerUser?.id_pengguna].filter(Boolean).forEach((recipientId) => {
        db.notifikasi.unshift({
          id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
          id_pengguna: recipientId,
          jenis_notifikasi: 'status_pesanan',
          judul: `Pembayaran pesanan ${order.kode_pesanan} berhasil`,
          isi: `Pembayaran sandbox (${payment.id_transaksi_gateway}) telah terkonfirmasi lunas.`,
          id_referensi: order.id_pesanan,
          dibaca_pada: null,
          dibuat_pada: now,
        });
      });
    }

    saveMockDb(db);

    const labelMap = {
      berhasil: 'Pembayaran sandbox berhasil dikonfirmasi.',
      gagal: 'Simulasi pembayaran gagal. Anda dapat mencoba pembayaran baru.',
      kedaluwarsa: 'Simulasi pembayaran kedaluwarsa. Anda dapat membuat percobaan pembayaran baru.',
    };

    return {
      success: true,
      message: labelMap[status_pembayaran],
      data: payment,
    };
  },
};
