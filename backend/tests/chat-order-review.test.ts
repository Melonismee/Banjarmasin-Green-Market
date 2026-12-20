import { describe, expect, it } from 'bun:test';
import { createApp } from '../src/app';
import { ConflictError, ValidationError } from '../src/lib/app-error';
import { generateAccessToken } from '../src/lib/token';
import { createAuthMiddleware } from '../src/middleware/auth.middleware';
import {
  createChatService,
  type ChatMessageDto,
  type ChatRepository,
  type ConversationDto,
} from '../src/services/chat.service';
import {
  createOrderService,
  type OrderDto,
  type OrderRepository,
} from '../src/services/order.service';
import {
  createReviewService,
  type ProductReviewDto,
  type ReviewRepository,
} from '../src/services/review.service';
import type { AuthUser } from '../src/types/hono';

function createWave1TailHarness() {
  const users = new Map<number, AuthUser>();
  const tokens = new Map<string, { tokenId: number; userId: number }>();
  const notifications: Array<{ id_pengguna: number; jenis: string; id_referensi: number }> = [];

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

  const products = new Map([
    [
      10,
      {
        id_produk: 10,
        id_penjual: 1,
        nama_produk: 'Kompos Organik 10 kg',
        harga: 25000,
        satuan: 'karung',
        stok: 5,
        status_tayang: 'tayang' as const,
      },
    ],
    [
      20,
      {
        id_produk: 20,
        id_penjual: 2,
        nama_produk: 'POC Sungai Andai',
        harga: 18000,
        satuan: 'botol',
        stok: 10,
        status_tayang: 'tayang' as const,
      },
    ],
  ]);

  // --- Chat In-Memory Repo ---
  let nextConvId = 1;
  let nextMsgId = 1;
  const convs: Array<{ id_percakapan: number; id_pembeli: number; id_penjual: number; id_produk: number | null; dibuat_pada: string }> = [];
  const msgs: Array<{ id_pesan: number; id_percakapan: number; id_pengirim: number; isi_pesan: string; dikirim_pada: string; dibaca_pada: string | null }> = [];

  const hydrateConv = (c: (typeof convs)[number], currentUser: AuthUser): ConversationDto => {
    const convMsgs = msgs.filter((m) => m.id_percakapan === c.id_percakapan);
    const last = convMsgs[convMsgs.length - 1] ?? null;
    const isBuyer = c.id_pembeli === currentUser.id_pengguna;
    const unread = convMsgs.filter((m) => m.id_pengirim !== currentUser.id_pengguna && !m.dibaca_pada).length;
    return {
      ...c,
      terakhir_aktif: last?.dikirim_pada ?? c.dibuat_pada,
      jumlah_belum_dibaca: unread,
      peran_saya: isBuyer ? 'pembeli' : 'penjual',
      lawan_bicara: isBuyer
        ? { id_pengguna: 2, id_penjual: 1, nama: 'Bank Sampah IKM Bahagia', sub_label: 'Banjarmasin Barat', peran: 'penjual', terverifikasi: true }
        : { id_pengguna: 5, id_penjual: null, nama: 'Budi Santoso', sub_label: 'Banjarmasin Timur', peran: 'pembeli', terverifikasi: false },
      pesan_terakhir: last
        ? { id_pesan: last.id_pesan, id_pengirim: last.id_pengirim, isi_pesan: last.isi_pesan, dikirim_pada: last.dikirim_pada, dibaca_pada: last.dibaca_pada }
        : null,
      produk: c.id_produk ? { id_produk: c.id_produk, nama_produk: 'Kompos Organik 10 kg', harga: 25000, satuan: 'karung', stok: 5, status_tayang: 'tayang', foto_utama: '/images/placeholder-product.svg' } : null,
    };
  };

  const chatRepo: ChatRepository = {
    async findSellerById(idPenjual) {
      return idPenjual === 1 ? { id_penjual: 1, id_pengguna: 2 } : null;
    },
    async productExists(idProduk) {
      return products.has(idProduk);
    },
    async listConversationsForUser(user) {
      const sellerId = user.profil_penjual?.id_penjual;
      return convs
        .filter((c) => c.id_pembeli === user.id_pengguna || (sellerId && c.id_penjual === sellerId))
        .map((c) => hydrateConv(c, user));
    },
    async findConversationMetaById(idPercakapan) {
      const c = convs.find((item) => item.id_percakapan === idPercakapan);
      if (!c) return null;
      return {
        ...c,
        seller_owner_id_pengguna: 2,
        buyer_nama: 'Budi Santoso',
        seller_nama_usaha: 'Bank Sampah IKM Bahagia',
      };
    },
    async findConversationByParticipants(idPembeli, idPenjual) {
      const c = convs.find((item) => item.id_pembeli === idPembeli && item.id_penjual === idPenjual);
      return c ? { id_percakapan: c.id_percakapan, id_produk: c.id_produk } : null;
    },
    async createConversation({ idPembeli, idPenjual, idProduk }) {
      const id = nextConvId++;
      convs.push({ id_percakapan: id, id_pembeli: idPembeli, id_penjual: idPenjual, id_produk: idProduk, dibuat_pada: new Date().toISOString() });
      return id;
    },
    async updateConversationProduct(idPercakapan, idProduk) {
      const c = convs.find((item) => item.id_percakapan === idPercakapan);
      if (c) c.id_produk = idProduk;
    },
    async getHydratedConversationById(idPercakapan, user) {
      const c = convs.find((item) => item.id_percakapan === idPercakapan);
      return c ? hydrateConv(c, user) : null;
    },
    async listMessages(idPercakapan, currentUserId, afterId) {
      return msgs
        .filter((m) => m.id_percakapan === idPercakapan && (!afterId || m.id_pesan > afterId))
        .map((m): ChatMessageDto => ({
          ...m,
          nama_pengirim: users.get(m.id_pengirim)?.nama ?? 'Pengguna',
          dari_saya: m.id_pengirim === currentUserId,
        }));
    },
    async createMessageTransaction({ idPercakapan, senderId, senderName, recipientId, isiPesan }) {
      const m = {
        id_pesan: nextMsgId++,
        id_percakapan: idPercakapan,
        id_pengirim: senderId,
        isi_pesan: isiPesan,
        dikirim_pada: new Date().toISOString(),
        dibaca_pada: null,
      };
      msgs.push(m);
      notifications.push({ id_pengguna: recipientId, jenis: 'pesan_baru', id_referensi: idPercakapan });
      return { ...m, nama_pengirim: senderName, dari_saya: true };
    },
    async markMessagesRead(idPercakapan, currentUserId) {
      const now = new Date().toISOString();
      for (const m of msgs) {
        if (m.id_percakapan === idPercakapan && m.id_pengirim !== currentUserId && !m.dibaca_pada) {
          m.dibaca_pada = now;
        }
      }
    },
  };

  // --- Orders & Reviews In-Memory Repo ---
  let nextOrderId = 1;
  let nextItemId = 1;
  let nextReviewId = 1;
  const orders = new Map<number, OrderDto>();
  const reviews: ProductReviewDto[] = [];

  const orderRepo: OrderRepository = {
    async findVerifiedSellerById(idPenjual) {
      if (idPenjual === 1) {
        return { id_penjual: 1, id_pengguna: 2, nama_usaha: 'Bank Sampah IKM Bahagia', status_verifikasi: 'terverifikasi' };
      }
      return null;
    },
    async createOrderTransaction({ idPembeli, idPenjual, sellerOwnerId, catatan, items }) {
      let total = 0;
      const prepared = items.map((it) => {
        const prod = products.get(it.id_produk);
        if (!prod || prod.status_tayang !== 'tayang') {
          throw new ConflictError('Produk tidak tersedia.');
        }
        if (prod.id_penjual !== idPenjual) {
          throw new ValidationError({ items: ['Satu pesanan hanya boleh dari satu penjual.'] });
        }
        if (it.jumlah > prod.stok) {
          throw new ConflictError(`Stok tidak mencukupi. Tersisa ${prod.stok} ${prod.satuan}.`);
        }
        const subtotal = it.jumlah * prod.harga;
        total += subtotal;
        return { prod, jumlah: it.jumlah, subtotal };
      });

      for (const p of prepared) {
        p.prod.stok -= p.jumlah;
      }

      const orderId = nextOrderId++;
      const now = new Date().toISOString();
      const order: OrderDto = {
        id_pesanan: orderId,
        kode_pesanan: `BGM-20261220-${String(orderId).padStart(4, '0')}`,
        id_pembeli: idPembeli,
        id_penjual: idPenjual,
        status_pesanan: 'diajukan',
        metode_serah: null,
        titik_temu: null,
        jadwal_pengambilan: null,
        catatan,
        total_harga: total,
        dibuat_pada: now,
        diperbarui_pada: now,
        jumlah_item: prepared.reduce((s, p) => s + p.jumlah, 0),
        items: prepared.map((p) => ({
          id_item: nextItemId++,
          id_pesanan: orderId,
          id_produk: p.prod.id_produk,
          nama_produk: p.prod.nama_produk,
          satuan: p.prod.satuan,
          foto_utama: '/images/placeholder-product.svg',
          jumlah: p.jumlah,
          harga_satuan: p.prod.harga,
          subtotal: p.subtotal,
          sudah_diulas: false,
          ulasan: null,
        })),
        pembeli: { id_pengguna: idPembeli, nama: 'Budi Santoso', no_telepon: '081100000005', kecamatan: 'Banjarmasin Timur' },
        penjual: { id_penjual: 1, id_pengguna: 2, nama_usaha: 'Bank Sampah IKM Bahagia', jenis_usaha: 'bank_sampah', alamat: 'Jl. Teluk Tiram', kecamatan: 'Banjarmasin Barat', latitude: -3.3267, longitude: 114.5784, no_telepon: '081100000002', status_verifikasi: 'terverifikasi' },
        pembayaran: [],
        status_pembayaran_terakhir: 'belum_dibayar',
        sudah_lunas: false,
      };
      orders.set(orderId, order);
      notifications.push({ id_pengguna: sellerOwnerId, jenis: 'status_pesanan', id_referensi: orderId });
      return order;
    },
    async listOrdersByBuyer(idPembeli) {
      return [...orders.values()].filter((o) => o.id_pembeli === idPembeli);
    },
    async listOrdersBySeller(idPenjual) {
      return [...orders.values()].filter((o) => o.id_penjual === idPenjual);
    },
    async findOrderById(idPesanan) {
      return orders.get(idPesanan) ?? null;
    },
    async findOrderAccessMeta(idPesanan) {
      const o = orders.get(idPesanan);
      if (!o) return null;
      return {
        id_pesanan: o.id_pesanan,
        kode_pesanan: o.kode_pesanan,
        id_pembeli: o.id_pembeli,
        id_penjual: o.id_penjual,
        seller_owner_id_pengguna: 2,
        seller_nama_usaha: 'Bank Sampah IKM Bahagia',
        buyer_nama: 'Budi Santoso',
        status_pesanan: o.status_pesanan,
        catatan: o.catatan,
        has_paid_success: o.sudah_lunas,
      };
    },
    async agreeOrderTransaction({ idPesanan, buyerId, existingCatatan, input }) {
      const o = orders.get(idPesanan)!;
      o.status_pesanan = 'disepakati';
      o.metode_serah = input.metode_serah;
      o.titik_temu = input.titik_temu;
      o.jadwal_pengambilan = new Date(input.jadwal_pengambilan).toISOString();
      o.catatan = input.catatan ?? existingCatatan;
      o.diperbarui_pada = new Date().toISOString();
      notifications.push({ id_pengguna: buyerId, jenis: 'status_pesanan', id_referensi: idPesanan });
      return o;
    },
    async dispatchOrderTransaction({ idPesanan, buyerId }) {
      const o = orders.get(idPesanan)!;
      o.status_pesanan = 'diambil_dikirim';
      o.diperbarui_pada = new Date().toISOString();
      notifications.push({ id_pengguna: buyerId, jenis: 'status_pesanan', id_referensi: idPesanan });
      return o;
    },
    async confirmReceivedTransaction({ idPesanan, sellerOwnerId }) {
      const o = orders.get(idPesanan)!;
      o.status_pesanan = 'selesai';
      o.diperbarui_pada = new Date().toISOString();
      notifications.push({ id_pengguna: sellerOwnerId, jenis: 'status_pesanan', id_referensi: idPesanan });
      return o;
    },
    async cancelOrderTransaction({ idPesanan, recipientId, updatedCatatan }) {
      const o = orders.get(idPesanan)!;
      for (const it of o.items) {
        const prod = products.get(it.id_produk);
        if (prod) prod.stok += it.jumlah;
      }
      o.status_pesanan = 'dibatalkan';
      o.catatan = updatedCatatan;
      o.diperbarui_pada = new Date().toISOString();
      notifications.push({ id_pengguna: recipientId, jenis: 'status_pesanan', id_referensi: idPesanan });
      return o;
    },
  };

  const reviewRepo: ReviewRepository = {
    async listReviewsByProductId(idProduk) {
      return reviews.filter((r) => r.id_produk === idProduk);
    },
    async findOrderItemForReview(idItem) {
      for (const o of orders.values()) {
        const item = o.items.find((it) => it.id_item === idItem);
        if (item) {
          return {
            id_item: item.id_item,
            id_produk: item.id_produk,
            id_pesanan: o.id_pesanan,
            id_pembeli: o.id_pembeli,
            status_pesanan: o.status_pesanan,
            has_existing_review: reviews.some((r) => r.id_item === idItem),
          };
        }
      }
      return null;
    },
    async createReview({ idItem, idProduk, idPembeli, namaPembeli, input }) {
      const created: ProductReviewDto = {
        id_ulasan: nextReviewId++,
        id_item: idItem,
        id_produk: idProduk,
        id_pembeli: idPembeli,
        nama_pembeli: namaPembeli,
        rating: input.rating,
        komentar: input.komentar,
        dibuat_pada: new Date().toISOString(),
      };
      reviews.push(created);
      return created;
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
    chat: { service: createChatService(chatRepo), authMiddleware },
    order: { service: createOrderService(orderRepo), authMiddleware },
    review: { service: createReviewService(reviewRepo), authMiddleware },
  });

  return { app, adminToken, sellerToken, buyerToken, otherBuyerToken, products, notifications, orders };
}

describe('Modul 5, 6 & 8 — Chat, Pesanan & Ulasan (FR-05, FR-06, FR-08)', () => {
  it('Modul 5 (Chat): idempotent, kirim pesan memicu notifikasi, polling after_id, mark read & RBAC', async () => {
    const { app, adminToken, sellerToken, buyerToken, otherBuyerToken, notifications } =
      createWave1TailHarness();

    // Admin dilarang mulai chat
    expect(
      (
        await app.request('/api/v1/conversations', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_penjual: 1 }),
        })
      ).status
    ).toBe(403);

    // Self-chat ditolak 409
    expect(
      (
        await app.request('/api/v1/conversations', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sellerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_penjual: 1 }),
        })
      ).status
    ).toBe(409);

    // Mulai percakapan pertama (201) lalu ulangi (200 idempotent)
    const start1 = await app.request('/api/v1/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_penjual: 1, id_produk: 10 }),
    });
    expect(start1.status).toBe(201);
    const convId = ((await start1.json()) as { data: { id_percakapan: number } }).data.id_percakapan;

    const start2 = await app.request('/api/v1/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_penjual: 1, id_produk: 10 }),
    });
    expect(start2.status).toBe(200);

    // Pembeli lain dilarang membaca
    expect(
      (
        await app.request(`/api/v1/conversations/${convId}/messages`, {
          headers: { Authorization: `Bearer ${otherBuyerToken}` },
        })
      ).status
    ).toBe(403);

    // Pembeli kirim 2 pesan -> memicu notifikasi ke penjual (id=2)
    const msg1Res = await app.request(`/api/v1/conversations/${convId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isi_pesan: 'Halo, kompos masih tersedia?' }),
    });
    expect(msg1Res.status).toBe(201);
    const msg1Id = ((await msg1Res.json()) as { data: { id_pesan: number } }).data.id_pesan;

    await app.request(`/api/v1/conversations/${convId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isi_pesan: 'Bisa ambil Sabtu pagi?' }),
    });
    expect(notifications.filter((n) => n.jenis === 'pesan_baru' && n.id_pengguna === 2)).toHaveLength(2);

    // Penjual polling dengan after_id -> hanya pesan ke-2
    const pollRes = await app.request(`/api/v1/conversations/${convId}/messages?after_id=${msg1Id}`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    const pollJson = (await pollRes.json()) as {
      data: { percakapan: { jumlah_belum_dibaca: number }; messages: unknown[] };
    };
    expect(pollJson.data.messages).toHaveLength(1);
    expect(pollJson.data.percakapan.jumlah_belum_dibaca).toBe(2);

    // Penjual tandai sudah dibaca -> unread menjadi 0
    await app.request(`/api/v1/conversations/${convId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    const sellerConvs = (await (
      await app.request('/api/v1/conversations', {
        headers: { Authorization: `Bearer ${sellerToken}` },
      })
    ).json()) as { data: Array<{ jumlah_belum_dibaca: number }> };
    expect(sellerConvs.data[0]?.jumlah_belum_dibaca).toBe(0);
  });

  it('Modul 6 & 8: price snapshot, stok atomik, state machine, batal kembalikan stok & ulasan 1x per item selesai', async () => {
    const { app, sellerToken, buyerToken, otherBuyerToken, products, orders } =
      createWave1TailHarness();

    // Tolak campur penjual (422) & stok berlebih (409)
    expect(
      (
        await app.request('/api/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_penjual: 1, items: [{ id_produk: 20, jumlah: 1 }] }),
        })
      ).status
    ).toBe(422);

    expect(
      (
        await app.request('/api/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_penjual: 1, items: [{ id_produk: 10, jumlah: 99 }] }),
        })
      ).status
    ).toBe(409);

    // Ajukan pesanan dengan harga palsu dari client -> server harus tetap hitung 2 * 25000 = 50000
    const orderRes = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_penjual: 1,
        catatan: 'Ambil Sabtu',
        items: [{ id_produk: 10, jumlah: 2, harga_satuan: 1, subtotal: 2 }],
      }),
    });
    expect(orderRes.status).toBe(201);
    const orderData = ((await orderRes.json()) as { data: OrderDto }).data;
    expect(orderData.total_harga).toBe(50000);
    expect(products.get(10)?.stok).toBe(3);

    const orderId = orderData.id_pesanan;
    const itemId = orderData.items[0]!.id_item;

    // Tidak boleh ulas sebelum selesai (409)
    expect(
      (
        await app.request(`/api/v1/order-items/${itemId}/review`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: 5, komentar: 'Bagus' }),
        })
      ).status
    ).toBe(409);

    // Tidak boleh lompat ke dispatch sebelum disepakati (409)
    expect(
      (
        await app.request(`/api/v1/seller/orders/${orderId}/dispatch`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${sellerToken}` },
        })
      ).status
    ).toBe(409);

    // Penjual sepakati -> disepakati
    const agreeRes = await app.request(`/api/v1/seller/orders/${orderId}/agree`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metode_serah: 'ambil_sendiri',
        titik_temu: 'Bank Sampah IKM Bahagia Teluk Tiram',
        jadwal_pengambilan: '2026-12-26T09:00:00+08:00',
      }),
    });
    expect(agreeRes.status).toBe(200);

    // Penjual kirim/serahkan -> diambil_dikirim
    const dispatchRes = await app.request(`/api/v1/seller/orders/${orderId}/dispatch`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    expect(dispatchRes.status).toBe(200);

    // Pembeli konfirmasi terima -> selesai
    const confirmRes = await app.request(`/api/v1/orders/${orderId}/confirm-received`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    expect(confirmRes.status).toBe(200);

    // Pembeli lain dilarang mengulas (403)
    expect(
      (
        await app.request(`/api/v1/order-items/${itemId}/review`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${otherBuyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: 4 }),
        })
      ).status
    ).toBe(403);

    // Pemilik mengulas -> 201, ulangi -> 409
    expect(
      (
        await app.request(`/api/v1/order-items/${itemId}/review`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: 5, komentar: 'Kompos matang & tidak berbau.' }),
        })
      ).status
    ).toBe(201);
    expect(
      (
        await app.request(`/api/v1/order-items/${itemId}/review`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating: 4 }),
        })
      ).status
    ).toBe(409);

    // Ulasan tampil di endpoint publik GET /products/10/reviews
    const publicReviews = (await (
      await app.request('/api/v1/products/10/reviews')
    ).json()) as { data: unknown[] };
    expect(publicReviews.data).toHaveLength(1);

    // Uji pembatalan mengembalikan stok
    const order2Res = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_penjual: 1, items: [{ id_produk: 10, jumlah: 2 }] }),
    });
    const order2Id = ((await order2Res.json()) as { data: OrderDto }).data.id_pesanan;
    expect(products.get(10)?.stok).toBe(1);

    const cancelRes = await app.request(`/api/v1/orders/${order2Id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ alasan: 'Salah jadwal' }),
    });
    expect(cancelRes.status).toBe(200);
    expect(products.get(10)?.stok).toBe(3);

    // Order sudah lunas tidak boleh dibatalkan (409)
    const order3Res = await app.request('/api/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_penjual: 1, items: [{ id_produk: 10, jumlah: 1 }] }),
    });
    const order3Id = ((await order3Res.json()) as { data: OrderDto }).data.id_pesanan;
    orders.get(order3Id)!.status_pesanan = 'disepakati';
    orders.get(order3Id)!.sudah_lunas = true;
    expect(
      (
        await app.request(`/api/v1/orders/${order3Id}/cancel`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${buyerToken}` },
        })
      ).status
    ).toBe(409);
  });
});
