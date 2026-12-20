import { afterAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { createApp } from '../src/app';
import { generateAccessToken } from '../src/lib/token';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import { createSharpImageOptimizer } from '../src/services/image-optimization.service';
import {
  createNotificationService,
  type NotificationDto,
  type NotificationRepository,
} from '../src/services/notification.service';
import {
  createPaymentService,
  type PaymentDto,
  type PaymentRepository,
} from '../src/services/payment.service';
import {
  createReportService,
  type ReportDto,
  type ReportEvidenceStorage,
  type ReportRepository,
} from '../src/services/report.service';
import {
  createSellerDashboardService,
  type SellerDashboardRepository,
} from '../src/services/seller-dashboard.service';
import type { AuthUser } from '../src/types/hono';

const tempDirs: string[] = [];

afterAll(async () => {
  await Promise.all(tempDirs.map((d) => rm(d, { recursive: true, force: true })));
});

async function makeTinyPngFile(): Promise<File> {
  const buf = await sharp({
    create: { width: 32, height: 32, channels: 3, background: { r: 220, g: 120, b: 40 } },
  })
    .png()
    .toBuffer();
  return new File([new Uint8Array(buf)], 'bukti.png', { type: 'image/png' });
}

async function createWave2Harness() {
  const tempRoot = await mkdtemp(join(tmpdir(), 'bgm-wave2-'));
  tempDirs.push(tempRoot);

  const users = new Map<number, AuthUser>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();

  const seedUser = (u: AuthUser) => {
    users.set(u.id_pengguna, u);
    const tok = generateAccessToken();
    tokens.set(tok.tokenHash, { tokenId: tokens.size + 1, userId: u.id_pengguna });
    return tok.plainToken;
  };

  const adminToken = seedUser({
    id_pengguna: 1,
    nama: 'Admin BGM',
    email: 'admin@demo.bgm.id',
    no_telepon: '081100000001',
    kecamatan: 'Banjarmasin Tengah',
    peran: 'admin',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  const sellerToken = seedUser({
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

  const otherBuyerToken = seedUser({
    id_pengguna: 6,
    nama: 'Dewi Lestari',
    email: 'pembeli2@demo.bgm.id',
    no_telepon: '081100000006',
    kecamatan: 'Banjarmasin Tengah',
    peran: 'pembeli',
    status_akun: 'aktif',
    profil_penjual: null,
  });

  // --- Notifications ---
  let nextNotifId = 1;
  const notifs: NotificationDto[] = [
    {
      id_notifikasi: nextNotifId++,
      id_pengguna: 5,
      jenis_notifikasi: 'status_pesanan',
      judul: 'Pesanan disepakati',
      isi: 'Titik temu sudah ditentukan.',
      id_referensi: 10,
      dibaca_pada: null,
      dibuat_pada: '2026-12-20T01:00:00.000Z',
    },
    {
      id_notifikasi: nextNotifId++,
      id_pengguna: 5,
      jenis_notifikasi: 'pesan_baru',
      judul: 'Pesan baru',
      isi: 'Silakan ambil pagi.',
      id_referensi: 1,
      dibaca_pada: null,
      dibuat_pada: '2026-12-20T02:00:00.000Z',
    },
  ];

  const pushNotif = (id_pengguna: number, jenis_notifikasi: NotificationDto['jenis_notifikasi'], judul: string, isi: string, id_referensi: number) => {
    notifs.unshift({
      id_notifikasi: nextNotifId++,
      id_pengguna,
      jenis_notifikasi,
      judul,
      isi,
      id_referensi,
      dibaca_pada: null,
      dibuat_pada: new Date().toISOString(),
    });
  };

  const notificationRepo: NotificationRepository = {
    async listByUser(idPengguna, query) {
      const allMine = notifs.filter((n) => n.id_pengguna === idPengguna);
      const unread = allMine.filter((n) => !n.dibaca_pada);
      const source = query.filter === 'belum_dibaca' ? unread : allMine;
      const offset = (query.page - 1) * query.per_page;
      return {
        items: source.slice(offset, offset + query.per_page),
        total: source.length,
        totalSemua: allMine.length,
        unreadCount: unread.length,
      };
    },
    async getUnreadCount(idPengguna) {
      return notifs.filter((n) => n.id_pengguna === idPengguna && !n.dibaca_pada).length;
    },
    async markRead(idPengguna, idNotifikasi) {
      const found = notifs.find((n) => n.id_notifikasi === idNotifikasi && n.id_pengguna === idPengguna);
      if (!found) return null;
      if (!found.dibaca_pada) found.dibaca_pada = new Date().toISOString();
      return found;
    },
    async markAllRead(idPengguna) {
      const now = new Date().toISOString();
      let count = 0;
      for (const n of notifs) {
        if (n.id_pengguna === idPengguna && !n.dibaca_pada) {
          n.dibaca_pada = now;
          count++;
        }
      }
      return count;
    },
  };

  // --- Seller Dashboard ---
  const dashboardRepo: SellerDashboardRepository = {
    async getDashboardData(seller, query) {
      return {
        profil_penjual: seller,
        pesanan_perlu_direspons: [
          {
            id_pesanan: 10,
            kode_pesanan: 'BGM-20261220-0010',
            nama_pembeli: 'Budi Santoso',
            ringkasan_item: 'Kompos Organik 10 kg',
            status_pesanan: 'diajukan',
            total_harga: 50000,
            dibuat_pada: '2026-12-20T00:00:00.000Z',
          },
        ],
        persediaan_produk: [
          {
            id_produk: 1,
            nama_produk: 'Kompos Organik 10 kg',
            harga: 25000,
            satuan: 'karung',
            stok: 8,
            status_tayang: 'tayang',
            catatan_verifikasi: null,
          },
        ],
        rekap_penjualan: {
          periode: `${query.tahun ?? 2026}-${String(query.bulan ?? 12).padStart(2, '0')}`,
          bulan: query.bulan ?? 12,
          tahun: query.tahun ?? 2026,
          total_penjualan_selesai: 125000,
          jumlah_pesanan_selesai: 2,
          jumlah_produk_tayang: 1,
        },
      };
    },
  };

  // --- Reports ---
  let nextReportId = 1;
  const reports: ReportDto[] = [];
  const evidenceStorage: ReportEvidenceStorage = {
    async save(filename, buffer) {
      const relativePath = `reports/${filename}`;
      await Bun.write(join(tempRoot, filename), buffer);
      return { relativePath };
    },
    async remove() {},
    readAbsolutePath(relativePath) {
      return join(tempRoot, relativePath.replace(/^reports\//, ''));
    },
  };

  const reportRepo: ReportRepository = {
    async productExists(idProduk) {
      return idProduk === 1;
    },
    async orderBelongsToUser(idPesanan, idPembeli) {
      return idPesanan === 10 && idPembeli === 5;
    },
    async createReport({ idPelapor, input, fotoBuktiPath }) {
      const id = nextReportId++;
      const created: ReportDto = {
        id_laporan: id,
        kode_laporan: `LAP-${String(id).padStart(4, '0')}`,
        id_pelapor: idPelapor,
        id_produk: input.id_produk,
        id_pesanan: input.id_pesanan,
        id_penangan: null,
        jenis_masalah: input.jenis_masalah,
        deskripsi: input.deskripsi,
        foto_bukti: fotoBuktiPath,
        status_laporan: 'baru',
        catatan_admin: null,
        dibuat_pada: new Date().toISOString(),
        selesai_pada: null,
        produk: { id_produk: 1, nama_produk: 'Kompos Organik 10 kg', nama_usaha: 'Bank Sampah IKM Bahagia' },
        pesanan: input.id_pesanan ? { id_pesanan: input.id_pesanan, kode_pesanan: 'BGM-20261220-0010' } : null,
      };
      reports.push(created);
      return created;
    },
    async listMyReports(idPelapor) {
      return reports.filter((r) => r.id_pelapor === idPelapor);
    },
    async listAdminReports(query) {
      return reports.filter((r) => {
        if (query.status === 'terbuka') return r.status_laporan === 'baru' || r.status_laporan === 'diproses';
        if (query.status !== 'semua') return r.status_laporan === query.status;
        return true;
      });
    },
    async findReportMetaById(idLaporan) {
      const r = reports.find((item) => item.id_laporan === idLaporan);
      return r ? { id_laporan: r.id_laporan, id_pelapor: r.id_pelapor, foto_bukti: r.foto_bukti } : null;
    },
    async updateReportTransaction({ idLaporan, idPelapor, idAdmin, input }) {
      const r = reports.find((item) => item.id_laporan === idLaporan)!;
      r.status_laporan = input.status_laporan;
      r.id_penangan = idAdmin;
      r.catatan_admin = input.catatan_admin;
      if (input.status_laporan === 'selesai' || input.status_laporan === 'ditolak') {
        r.selesai_pada = new Date().toISOString();
      }
      pushNotif(idPelapor, 'laporan_diperbarui', `Laporan ${r.kode_laporan} diperbarui`, input.catatan_admin, idLaporan);
      return r;
    },
  };

  // --- Payments ---
  let nextPaymentId = 1;
  const payments: PaymentDto[] = [];
  const paymentOrder = {
    id_pesanan: 10,
    kode_pesanan: 'BGM-20261220-0010',
    id_pembeli: 5,
    id_penjual: 1,
    seller_owner_id_pengguna: 2,
    status_pesanan: 'disepakati' as const,
    total_harga: 50000,
  };

  const paymentRepo: PaymentRepository = {
    async findOrderForPayment(idPesanan) {
      return idPesanan === 10 ? paymentOrder : null;
    },
    async listPaymentsByOrderId(idPesanan) {
      return payments.filter((p) => p.id_pesanan === idPesanan);
    },
    async createPayment({ idPesanan, metodePembayaran, jumlahBayar, idTransaksiGateway }) {
      const created: PaymentDto = {
        id_pembayaran: nextPaymentId++,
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
      const p = payments.find((item) => item.id_transaksi_gateway === gatewayId);
      if (!p) return null;
      return {
        id_pembayaran: p.id_pembayaran,
        id_pesanan: p.id_pesanan,
        kode_pesanan: paymentOrder.kode_pesanan,
        id_pembeli: paymentOrder.id_pembeli,
        seller_owner_id_pengguna: paymentOrder.seller_owner_id_pengguna,
        status_pembayaran: p.status_pembayaran,
        id_transaksi_gateway: p.id_transaksi_gateway,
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
      const p = payments.find((item) => item.id_pembayaran === idPembayaran)!;
      p.status_pembayaran = nextStatus;
      if (nextStatus === 'berhasil') {
        p.dibayar_pada = new Date().toISOString();
        pushNotif(idPembeli, 'status_pesanan', `Pembayaran ${kodePesanan} berhasil`, idTransaksiGateway, idPesanan);
        pushNotif(sellerOwnerId, 'status_pesanan', `Pembayaran ${kodePesanan} berhasil`, idTransaksiGateway, idPesanan);
      }
      return p;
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
    sellerDashboard: { service: createSellerDashboardService(dashboardRepo), authMiddleware },
    notification: { service: createNotificationService(notificationRepo), authMiddleware },
    report: {
      service: createReportService(reportRepo, createSharpImageOptimizer(), evidenceStorage),
      authMiddleware,
    },
    payment: { service: createPaymentService(paymentRepo), authMiddleware },
  });

  return { app, adminToken, sellerToken, buyerToken, otherBuyerToken, notifs, reports, payments };
}

describe('Gelombang 2 — Dashboard Penjual, Notifikasi, Laporan & Pembayaran Sandbox', () => {
  it('Modul 9 (Dashboard Penjual): RBAC & ringkasan rekap', async () => {
    const { app, buyerToken, sellerToken } = await createWave2Harness();

    expect(
      (
        await app.request('/api/v1/seller/dashboard', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);

    const res = await app.request('/api/v1/seller/dashboard?bulan=12&tahun=2026', {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      data: { rekap_penjualan: { total_penjualan_selesai: number }; pesanan_perlu_direspons: unknown[] };
    };
    expect(json.data.rekap_penjualan.total_penjualan_selesai).toBe(125000);
    expect(json.data.pesanan_perlu_direspons).toHaveLength(1);
  });

  it('Modul 11 (Notifikasi): unread-count, filter belum_dibaca, mark 1 read & read-all', async () => {
    const { app, buyerToken } = await createWave2Harness();

    const unread1 = (await (
      await app.request('/api/v1/notifications/unread-count', {
        headers: { Authorization: `Bearer ${buyerToken}` },
      })
    ).json()) as { data: { unread_count: number } };
    expect(unread1.data.unread_count).toBe(2);

    await app.request('/api/v1/notifications/1/read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });

    const unreadList = (await (
      await app.request('/api/v1/notifications?filter=belum_dibaca', {
        headers: { Authorization: `Bearer ${buyerToken}` },
      })
    ).json()) as { data: unknown[]; meta: { unread_count: number; total_semua: number } };
    expect(unreadList.data).toHaveLength(1);
    expect(unreadList.meta.unread_count).toBe(1);
    expect(unreadList.meta.total_semua).toBe(2);

    await app.request('/api/v1/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });

    const unreadAfter = (await (
      await app.request('/api/v1/notifications/unread-count', {
        headers: { Authorization: `Bearer ${buyerToken}` },
      })
    ).json()) as { data: { unread_count: number } };
    expect(unreadAfter.data.unread_count).toBe(0);
  });

  it('Modul 10b (Laporan): upload bukti privat, RBAC dokumen, tindak lanjut admin & notifikasi', async () => {
    const { app, adminToken, buyerToken, otherBuyerToken, notifs } = await createWave2Harness();

    const fd = new FormData();
    fd.append('id_produk', '1');
    fd.append('id_pesanan', '10');
    fd.append('jenis_masalah', 'mutu_tidak_sesuai');
    fd.append('deskripsi', 'Produk yang diterima masih basah dan berbau menyengat.');
    fd.append('foto_bukti', await makeTinyPngFile());

    const createRes = await app.request('/api/v1/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: fd,
    });
    expect(createRes.status).toBe(201);
    const created = ((await createRes.json()) as { data: ReportDto }).data;
    expect(created.foto_bukti?.endsWith('.webp')).toBe(true);

    // Akses bukti privat: pelapor 200, admin 200, pembeli lain 403
    expect(
      (
        await app.request(`/api/v1/reports/${created.id_laporan}/evidence`, {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await app.request(`/api/v1/reports/${created.id_laporan}/evidence`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await app.request(`/api/v1/reports/${created.id_laporan}/evidence`, {
          headers: { Authorization: `Bearer ${otherBuyerToken}` },
        })
      ).status
    ).toBe(403);

    // Non-admin ditolak di /admin/reports
    expect(
      (
        await app.request('/api/v1/admin/reports', {
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(403);

    // Admin tindak lanjut -> selesai + selesai_pada terisi + notifikasi ke pelapor
    const updRes = await app.request(`/api/v1/admin/reports/${created.id_laporan}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status_laporan: 'selesai',
        catatan_admin: 'Penjual sudah dihubungi dan bersedia mengganti karung.',
      }),
    });
    expect(updRes.status).toBe(200);
    const updJson = (await updRes.json()) as { data: ReportDto };
    expect(updJson.data.status_laporan).toBe('selesai');
    expect(updJson.data.selesai_pada).not.toBeNull();
    expect(notifs.some((n) => n.jenis_notifikasi === 'laporan_diperbarui' && n.id_pengguna === 5)).toBe(true);
  });

  it('Modul 7 (Pembayaran Sandbox): inisiasi, retry setelah gagal, verifikasi signature webhook & notifikasi', async () => {
    const { app, buyerToken, notifs } = await createWave2Harness();

    // 1. Inisiasi pertama -> 201
    const pay1Res = await app.request('/api/v1/orders/10/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ metode_pembayaran: 'qris' }),
    });
    expect(pay1Res.status).toBe(201);
    const pay1 = ((await pay1Res.json()) as { data: PaymentDto }).data;
    expect(pay1.payment_url).toBeDefined();

    // 2. Cegah duplikasi saat masih menunggu -> 409
    expect(
      (
        await app.request('/api/v1/orders/10/payments', {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ metode_pembayaran: 'qris' }),
        })
      ).status
    ).toBe(409);

    // 3. Webhook signature salah -> 401
    expect(
      (
        await app.request('/api/v1/webhooks/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-signature-key': 'salah' },
          body: JSON.stringify({
            id_transaksi_gateway: pay1.id_transaksi_gateway,
            status_pembayaran: 'gagal',
          }),
        })
      ).status
    ).toBe(401);

    // 4. Webhook valid -> gagal
    const failHook = await app.request('/api/v1/webhooks/payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-signature-key': 'demo-sandbox-signature',
      },
      body: JSON.stringify({
        id_transaksi_gateway: pay1.id_transaksi_gateway,
        status_pembayaran: 'gagal',
      }),
    });
    expect(failHook.status).toBe(200);

    // 5. Retry setelah gagal diizinkan -> 201
    const pay2Res = await app.request('/api/v1/orders/10/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ metode_pembayaran: 'va_bca' }),
    });
    expect(pay2Res.status).toBe(201);
    const pay2 = ((await pay2Res.json()) as { data: PaymentDto }).data;

    // 6. Webhook berhasil -> notifikasi pembeli (5) & penjual (2)
    const okHook = await app.request('/api/v1/webhooks/payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-signature-key': 'demo-sandbox-signature',
      },
      body: JSON.stringify({
        id_transaksi_gateway: pay2.id_transaksi_gateway,
        status_pembayaran: 'berhasil',
      }),
    });
    expect(okHook.status).toBe(200);
    expect(notifs.some((n) => n.id_pengguna === 2 && n.judul.includes('Pembayaran'))).toBe(true);
    expect(notifs.some((n) => n.id_pengguna === 5 && n.judul.includes('Pembayaran'))).toBe(true);

    // 7. Tidak boleh bayar lagi setelah berhasil -> 409
    expect(
      (
        await app.request('/api/v1/orders/10/payments', {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ metode_pembayaran: 'qris' }),
        })
      ).status
    ).toBe(409);
  });
});
