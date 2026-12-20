import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/client';
import {
  fotoProduk,
  itemPesanan,
  notifikasi,
  pembayaran,
  pengguna,
  pesanan,
  produk,
  profilPenjual,
  ulasan,
} from '../db/schema';
import { buildPaginationMeta, type PaginationMeta } from '../lib/api-response';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../lib/app-error';
import type {
  BusinessType,
  HandoverMethod,
  OrderStatus,
  PaymentStatus,
  SellerVerificationStatus,
} from '../lib/enums';
import type { AuthUser } from '../types/hono';
import { toPublicPhotoUrl } from './product.service';
import type {
  AgreeOrderInput,
  CreateOrderInput,
  ListOrdersQuery,
} from '../validators/order.schema';

export interface OrderItemReviewDto {
  id_ulasan: number;
  id_item: number;
  rating: number;
  komentar: string | null;
  dibuat_pada: string;
}

export interface OrderItemDto {
  id_item: number;
  id_pesanan: number;
  id_produk: number;
  nama_produk: string;
  satuan: string;
  foto_utama: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
  sudah_diulas: boolean;
  ulasan: OrderItemReviewDto | null;
}

export interface OrderPaymentDto {
  id_pembayaran: number;
  id_pesanan: number;
  metode_pembayaran: string | null;
  jumlah_bayar: number;
  status_pembayaran: PaymentStatus;
  id_transaksi_gateway: string | null;
  dibayar_pada: string | null;
  dibuat_pada: string;
}

export interface OrderDto {
  id_pesanan: number;
  kode_pesanan: string;
  id_pembeli: number;
  id_penjual: number;
  status_pesanan: OrderStatus;
  metode_serah: HandoverMethod | null;
  titik_temu: string | null;
  jadwal_pengambilan: string | null;
  catatan: string | null;
  total_harga: number;
  dibuat_pada: string;
  diperbarui_pada: string;
  jumlah_item: number;
  items: OrderItemDto[];
  pembeli: {
    id_pengguna: number;
    nama: string;
    no_telepon: string | null;
    kecamatan: string | null;
  } | null;
  penjual: {
    id_penjual: number;
    id_pengguna: number;
    nama_usaha: string;
    jenis_usaha: BusinessType;
    alamat: string;
    kecamatan: string;
    latitude: number | null;
    longitude: number | null;
    no_telepon: string | null;
    status_verifikasi: SellerVerificationStatus;
  } | null;
  pembayaran: OrderPaymentDto[];
  status_pembayaran_terakhir: PaymentStatus | 'belum_dibayar';
  sudah_lunas: boolean;
}

export interface OrderStatusCounts {
  semua: number;
  diajukan: number;
  disepakati: number;
  diambil_dikirim: number;
  selesai: number;
  dibatalkan: number;
}

export interface OrderAccessMeta {
  id_pesanan: number;
  kode_pesanan: string;
  id_pembeli: number;
  id_penjual: number;
  seller_owner_id_pengguna: number;
  seller_nama_usaha: string;
  buyer_nama: string;
  status_pesanan: OrderStatus;
  catatan: string | null;
  has_paid_success: boolean;
}

export interface OrderRepository {
  findVerifiedSellerById(idPenjual: number): Promise<{
    id_penjual: number;
    id_pengguna: number;
    nama_usaha: string;
    status_verifikasi: SellerVerificationStatus;
  } | null>;
  createOrderTransaction(params: {
    idPembeli: number;
    buyerName: string;
    idPenjual: number;
    sellerOwnerId: number;
    catatan: string | null;
    items: Array<{ id_produk: number; jumlah: number }>;
  }): Promise<OrderDto>;
  listOrdersByBuyer(idPembeli: number): Promise<OrderDto[]>;
  listOrdersBySeller(idPenjual: number): Promise<OrderDto[]>;
  findOrderById(idPesanan: number): Promise<OrderDto | null>;
  findOrderAccessMeta(idPesanan: number): Promise<OrderAccessMeta | null>;
  agreeOrderTransaction(params: {
    idPesanan: number;
    kodePesanan: string;
    buyerId: number;
    sellerName: string;
    existingCatatan: string | null;
    input: AgreeOrderInput;
  }): Promise<OrderDto>;
  dispatchOrderTransaction(params: {
    idPesanan: number;
    kodePesanan: string;
    buyerId: number;
    sellerName: string;
  }): Promise<OrderDto>;
  confirmReceivedTransaction(params: {
    idPesanan: number;
    kodePesanan: string;
    sellerOwnerId: number;
    buyerName: string;
  }): Promise<OrderDto>;
  cancelOrderTransaction(params: {
    idPesanan: number;
    kodePesanan: string;
    recipientId: number;
    cancelledBy: 'pembeli' | 'penjual';
    updatedCatatan: string | null;
  }): Promise<OrderDto>;
}

function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BGM-${y}${m}${d}-${rand}`;
}

export function computeOrderCounts(orders: OrderDto[]): OrderStatusCounts {
  const counts: OrderStatusCounts = {
    semua: orders.length,
    diajukan: 0,
    disepakati: 0,
    diambil_dikirim: 0,
    selesai: 0,
    dibatalkan: 0,
  };

  for (const o of orders) {
    counts[o.status_pesanan] += 1;
  }

  return counts;
}

async function hydrateOrders(orderIds: number[]): Promise<OrderDto[]> {
  if (orderIds.length === 0) return [];

  const orderRows = await db
    .select({
      id_pesanan: pesanan.id_pesanan,
      kode_pesanan: pesanan.kode_pesanan,
      id_pembeli: pesanan.id_pembeli,
      id_penjual: pesanan.id_penjual,
      status_pesanan: pesanan.status_pesanan,
      metode_serah: pesanan.metode_serah,
      titik_temu: pesanan.titik_temu,
      jadwal_pengambilan: pesanan.jadwal_pengambilan,
      catatan: pesanan.catatan,
      total_harga: pesanan.total_harga,
      dibuat_pada: pesanan.dibuat_pada,
      diperbarui_pada: pesanan.diperbarui_pada,
      buyer_nama: pengguna.nama,
      buyer_no_telepon: pengguna.no_telepon,
      buyer_kecamatan: pengguna.kecamatan,
      seller_id_pengguna: profilPenjual.id_pengguna,
      seller_nama_usaha: profilPenjual.nama_usaha,
      seller_jenis_usaha: profilPenjual.jenis_usaha,
      seller_alamat: profilPenjual.alamat,
      seller_kecamatan: profilPenjual.kecamatan,
      seller_latitude: profilPenjual.latitude,
      seller_longitude: profilPenjual.longitude,
      seller_status_verifikasi: profilPenjual.status_verifikasi,
    })
    .from(pesanan)
    .innerJoin(pengguna, eq(pesanan.id_pembeli, pengguna.id_pengguna))
    .innerJoin(profilPenjual, eq(pesanan.id_penjual, profilPenjual.id_penjual))
    .where(inArray(pesanan.id_pesanan, orderIds))
    .orderBy(desc(pesanan.dibuat_pada), desc(pesanan.id_pesanan));

  const sellerUserIds = [...new Set(orderRows.map((o) => o.seller_id_pengguna))];

  const [itemRows, paymentRows, sellerUsers] = await Promise.all([
    db
      .select({
        id_item: itemPesanan.id_item,
        id_pesanan: itemPesanan.id_pesanan,
        id_produk: itemPesanan.id_produk,
        jumlah: itemPesanan.jumlah,
        harga_satuan: itemPesanan.harga_satuan,
        subtotal: itemPesanan.subtotal,
        nama_produk: produk.nama_produk,
        satuan: produk.satuan,
        id_ulasan: ulasan.id_ulasan,
        ulasan_rating: ulasan.rating,
        ulasan_komentar: ulasan.komentar,
        ulasan_dibuat_pada: ulasan.dibuat_pada,
      })
      .from(itemPesanan)
      .innerJoin(produk, eq(itemPesanan.id_produk, produk.id_produk))
      .leftJoin(ulasan, eq(ulasan.id_item, itemPesanan.id_item))
      .where(inArray(itemPesanan.id_pesanan, orderIds))
      .orderBy(asc(itemPesanan.id_item)),
    db
      .select()
      .from(pembayaran)
      .where(inArray(pembayaran.id_pesanan, orderIds))
      .orderBy(desc(pembayaran.dibuat_pada), desc(pembayaran.id_pembayaran)),
    sellerUserIds.length > 0
      ? db
          .select({ id_pengguna: pengguna.id_pengguna, no_telepon: pengguna.no_telepon })
          .from(pengguna)
          .where(inArray(pengguna.id_pengguna, sellerUserIds))
      : Promise.resolve([]),
  ]);

  const productIds = [...new Set(itemRows.map((i) => i.id_produk))];
  const photoRows =
    productIds.length > 0
      ? await db
          .select({
            id_produk: fotoProduk.id_produk,
            url_foto: fotoProduk.url_foto,
            foto_utama: fotoProduk.foto_utama,
          })
          .from(fotoProduk)
          .where(inArray(fotoProduk.id_produk, productIds))
          .orderBy(desc(fotoProduk.foto_utama), asc(fotoProduk.urutan))
      : [];

  const mainPhotoMap = new Map<number, string>();
  for (const f of photoRows) {
    if (!mainPhotoMap.has(f.id_produk)) {
      mainPhotoMap.set(f.id_produk, toPublicPhotoUrl(f.url_foto));
    }
  }

  const sellerPhoneMap = new Map<number, string | null>();
  for (const su of sellerUsers) {
    sellerPhoneMap.set(su.id_pengguna, su.no_telepon);
  }

  const itemsByOrder = new Map<number, OrderItemDto[]>();
  for (const it of itemRows) {
    const arr = itemsByOrder.get(it.id_pesanan) ?? [];
    const review: OrderItemReviewDto | null =
      it.id_ulasan !== null
        ? {
            id_ulasan: it.id_ulasan,
            id_item: it.id_item,
            rating: it.ulasan_rating ?? 0,
            komentar: it.ulasan_komentar,
            dibuat_pada: it.ulasan_dibuat_pada
              ? it.ulasan_dibuat_pada.toISOString()
              : new Date().toISOString(),
          }
        : null;

    arr.push({
      id_item: it.id_item,
      id_pesanan: it.id_pesanan,
      id_produk: it.id_produk,
      nama_produk: it.nama_produk,
      satuan: it.satuan,
      foto_utama: mainPhotoMap.get(it.id_produk) ?? '/images/placeholder-product.svg',
      jumlah: Number(it.jumlah),
      harga_satuan: Number(it.harga_satuan),
      subtotal: Number(it.subtotal),
      sudah_diulas: review !== null,
      ulasan: review,
    });
    itemsByOrder.set(it.id_pesanan, arr);
  }

  const paymentsByOrder = new Map<number, OrderPaymentDto[]>();
  for (const p of paymentRows) {
    const arr = paymentsByOrder.get(p.id_pesanan) ?? [];
    arr.push({
      id_pembayaran: p.id_pembayaran,
      id_pesanan: p.id_pesanan,
      metode_pembayaran: p.metode_pembayaran,
      jumlah_bayar: Number(p.jumlah_bayar),
      status_pembayaran: p.status_pembayaran as PaymentStatus,
      id_transaksi_gateway: p.id_transaksi_gateway,
      dibayar_pada: p.dibayar_pada ? p.dibayar_pada.toISOString() : null,
      dibuat_pada: p.dibuat_pada.toISOString(),
    });
    paymentsByOrder.set(p.id_pesanan, arr);
  }

  return orderRows.map((o) => {
    const items = itemsByOrder.get(o.id_pesanan) ?? [];
    const payments = paymentsByOrder.get(o.id_pesanan) ?? [];
    const hasPaidSuccess = payments.some((p) => p.status_pembayaran === 'berhasil');
    const latestPayment = payments[0] ?? null;

    return {
      id_pesanan: o.id_pesanan,
      kode_pesanan: o.kode_pesanan,
      id_pembeli: o.id_pembeli,
      id_penjual: o.id_penjual,
      status_pesanan: o.status_pesanan as OrderStatus,
      metode_serah: (o.metode_serah as HandoverMethod | null) ?? null,
      titik_temu: o.titik_temu,
      jadwal_pengambilan: o.jadwal_pengambilan ? o.jadwal_pengambilan.toISOString() : null,
      catatan: o.catatan,
      total_harga: Number(o.total_harga),
      dibuat_pada: o.dibuat_pada.toISOString(),
      diperbarui_pada: o.diperbarui_pada.toISOString(),
      jumlah_item: items.reduce((sum, it) => sum + it.jumlah, 0),
      items,
      pembeli: {
        id_pengguna: o.id_pembeli,
        nama: o.buyer_nama,
        no_telepon: o.buyer_no_telepon,
        kecamatan: o.buyer_kecamatan,
      },
      penjual: {
        id_penjual: o.id_penjual,
        id_pengguna: o.seller_id_pengguna,
        nama_usaha: o.seller_nama_usaha,
        jenis_usaha: o.seller_jenis_usaha as BusinessType,
        alamat: o.seller_alamat,
        kecamatan: o.seller_kecamatan,
        latitude: o.seller_latitude !== null ? Number(o.seller_latitude) : null,
        longitude: o.seller_longitude !== null ? Number(o.seller_longitude) : null,
        no_telepon: sellerPhoneMap.get(o.seller_id_pengguna) ?? null,
        status_verifikasi: o.seller_status_verifikasi as SellerVerificationStatus,
      },
      pembayaran: payments,
      status_pembayaran_terakhir: hasPaidSuccess
        ? 'berhasil'
        : (latestPayment?.status_pembayaran ?? 'belum_dibayar'),
      sudah_lunas: hasPaidSuccess,
    };
  });
}

export function createDrizzleOrderRepository(): OrderRepository {
  return {
    async findVerifiedSellerById(idPenjual) {
      const rows = await db
        .select({
          id_penjual: profilPenjual.id_penjual,
          id_pengguna: profilPenjual.id_pengguna,
          nama_usaha: profilPenjual.nama_usaha,
          status_verifikasi: profilPenjual.status_verifikasi,
        })
        .from(profilPenjual)
        .where(eq(profilPenjual.id_penjual, idPenjual))
        .limit(1);

      const row = rows[0];
      if (!row) return null;
      return {
        ...row,
        status_verifikasi: row.status_verifikasi as SellerVerificationStatus,
      };
    },

    async createOrderTransaction({
      idPembeli,
      buyerName,
      idPenjual,
      sellerOwnerId,
      catatan,
      items,
    }) {
      const createdOrderId = await db.transaction(async (tx) => {
        // Gabungkan jumlah jika ada id_produk duplikat pada array items
        const mergedQty = new Map<number, number>();
        for (const it of items) {
          mergedQty.set(it.id_produk, (mergedQty.get(it.id_produk) ?? 0) + it.jumlah);
        }

        const productIds = [...mergedQty.keys()].sort((a, b) => a - b);

        // Row-level lock FOR UPDATE mencegah race condition oversell
        const lockedProducts = await tx
          .select({
            id_produk: produk.id_produk,
            id_penjual: produk.id_penjual,
            nama_produk: produk.nama_produk,
            harga: produk.harga,
            satuan: produk.satuan,
            stok: produk.stok,
            status_tayang: produk.status_tayang,
          })
          .from(produk)
          .where(inArray(produk.id_produk, productIds))
          .for('update');

        const productMap = new Map(lockedProducts.map((p) => [p.id_produk, p]));

        const preparedItems: Array<{
          id_produk: number;
          jumlah: number;
          harga_satuan: number;
          subtotal: number;
          newStok: number;
        }> = [];

        let totalHarga = 0;

        for (const prodId of productIds) {
          const prod = productMap.get(prodId);
          if (!prod || prod.status_tayang !== 'tayang') {
            throw new ConflictError('Salah satu produk sudah tidak aktif atau tidak tersedia.');
          }
          if (prod.id_penjual !== idPenjual) {
            throw new ValidationError(
              { items: ['Satu pengajuan pesanan hanya dapat berisi produk dari satu penjual yang sama.'] },
              'Satu pengajuan pesanan hanya dapat berisi produk dari satu penjual yang sama.'
            );
          }

          const qty = mergedQty.get(prodId)!;
          const currentStok = Number(prod.stok);
          if (qty > currentStok) {
            throw new ConflictError(
              `Stok "${prod.nama_produk}" tidak mencukupi. Tersisa ${currentStok} ${prod.satuan}.`
            );
          }

          // Price snapshot selalu diambil dari database server
          const hargaSatuan = Number(prod.harga);
          const subtotal = Number((qty * hargaSatuan).toFixed(2));
          totalHarga = Number((totalHarga + subtotal).toFixed(2));

          preparedItems.push({
            id_produk: prodId,
            jumlah: qty,
            harga_satuan: hargaSatuan,
            subtotal,
            newStok: Number((currentStok - qty).toFixed(2)),
          });
        }

        // Kurangi stok secara atomik
        for (const it of preparedItems) {
          await tx
            .update(produk)
            .set({ stok: it.newStok.toFixed(2) })
            .where(eq(produk.id_produk, it.id_produk));
        }

        const kodePesanan = generateOrderCode();
        const [insertedOrder] = await tx
          .insert(pesanan)
          .values({
            kode_pesanan: kodePesanan,
            id_pembeli: idPembeli,
            id_penjual: idPenjual,
            status_pesanan: 'diajukan',
            catatan,
            total_harga: totalHarga.toFixed(2),
          })
          .returning({ id_pesanan: pesanan.id_pesanan });

        await tx.insert(itemPesanan).values(
          preparedItems.map((it) => ({
            id_pesanan: insertedOrder.id_pesanan,
            id_produk: it.id_produk,
            jumlah: it.jumlah.toFixed(2),
            harga_satuan: it.harga_satuan.toFixed(2),
            subtotal: it.subtotal.toFixed(2),
          }))
        );

        await tx.insert(notifikasi).values({
          id_pengguna: sellerOwnerId,
          jenis_notifikasi: 'status_pesanan',
          judul: 'Pesanan baru perlu direspons',
          isi: `${buyerName} mengajukan pesanan ${kodePesanan}. Tentukan titik temu dan jadwal pengambilan.`,
          id_referensi: insertedOrder.id_pesanan,
        });

        return insertedOrder.id_pesanan;
      });

      const hydrated = await hydrateOrders([createdOrderId]);
      if (!hydrated[0]) throw new NotFoundError('Pesanan gagal dimuat setelah dibuat.');
      return hydrated[0];
    },

    async listOrdersByBuyer(idPembeli) {
      const idRows = await db
        .select({ id_pesanan: pesanan.id_pesanan })
        .from(pesanan)
        .where(eq(pesanan.id_pembeli, idPembeli))
        .orderBy(desc(pesanan.dibuat_pada), desc(pesanan.id_pesanan));

      return hydrateOrders(idRows.map((r) => r.id_pesanan));
    },

    async listOrdersBySeller(idPenjual) {
      const idRows = await db
        .select({ id_pesanan: pesanan.id_pesanan })
        .from(pesanan)
        .where(eq(pesanan.id_penjual, idPenjual))
        .orderBy(desc(pesanan.dibuat_pada), desc(pesanan.id_pesanan));

      return hydrateOrders(idRows.map((r) => r.id_pesanan));
    },

    async findOrderById(idPesanan) {
      const hydrated = await hydrateOrders([idPesanan]);
      return hydrated[0] ?? null;
    },

    async findOrderAccessMeta(idPesanan) {
      const rows = await db
        .select({
          id_pesanan: pesanan.id_pesanan,
          kode_pesanan: pesanan.kode_pesanan,
          id_pembeli: pesanan.id_pembeli,
          id_penjual: pesanan.id_penjual,
          seller_owner_id_pengguna: profilPenjual.id_pengguna,
          seller_nama_usaha: profilPenjual.nama_usaha,
          buyer_nama: pengguna.nama,
          status_pesanan: pesanan.status_pesanan,
          catatan: pesanan.catatan,
        })
        .from(pesanan)
        .innerJoin(pengguna, eq(pesanan.id_pembeli, pengguna.id_pengguna))
        .innerJoin(profilPenjual, eq(pesanan.id_penjual, profilPenjual.id_penjual))
        .where(eq(pesanan.id_pesanan, idPesanan))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      const [paidRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(pembayaran)
        .where(
          and(eq(pembayaran.id_pesanan, idPesanan), eq(pembayaran.status_pembayaran, 'berhasil'))
        );

      return {
        ...row,
        status_pesanan: row.status_pesanan as OrderStatus,
        has_paid_success: (paidRow?.count ?? 0) > 0,
      };
    },

    async agreeOrderTransaction({
      idPesanan,
      kodePesanan,
      buyerId,
      sellerName,
      existingCatatan,
      input,
    }) {
      await db.transaction(async (tx) => {
        await tx
          .update(pesanan)
          .set({
            status_pesanan: 'disepakati',
            metode_serah: input.metode_serah,
            titik_temu: input.titik_temu,
            jadwal_pengambilan: new Date(input.jadwal_pengambilan),
            catatan: input.catatan ?? existingCatatan,
            diperbarui_pada: new Date(),
          })
          .where(eq(pesanan.id_pesanan, idPesanan));

        await tx.insert(notifikasi).values({
          id_pengguna: buyerId,
          jenis_notifikasi: 'status_pesanan',
          judul: `Pesanan ${kodePesanan} disepakati`,
          isi: `${sellerName} telah menetapkan titik temu dan jadwal pengambilan pesanan Anda.`,
          id_referensi: idPesanan,
        });
      });

      const hydrated = await hydrateOrders([idPesanan]);
      if (!hydrated[0]) throw new NotFoundError('Pesanan tidak ditemukan.');
      return hydrated[0];
    },

    async dispatchOrderTransaction({ idPesanan, kodePesanan, buyerId, sellerName }) {
      await db.transaction(async (tx) => {
        await tx
          .update(pesanan)
          .set({
            status_pesanan: 'diambil_dikirim',
            diperbarui_pada: new Date(),
          })
          .where(eq(pesanan.id_pesanan, idPesanan));

        await tx.insert(notifikasi).values({
          id_pengguna: buyerId,
          jenis_notifikasi: 'status_pesanan',
          judul: `Pesanan ${kodePesanan} siap atau sedang diserahkan`,
          isi: `${sellerName} menandai pesanan sudah diambil atau dikirim. Konfirmasi penerimaan bila barang sudah diterima.`,
          id_referensi: idPesanan,
        });
      });

      const hydrated = await hydrateOrders([idPesanan]);
      if (!hydrated[0]) throw new NotFoundError('Pesanan tidak ditemukan.');
      return hydrated[0];
    },

    async confirmReceivedTransaction({ idPesanan, kodePesanan, sellerOwnerId, buyerName }) {
      await db.transaction(async (tx) => {
        await tx
          .update(pesanan)
          .set({
            status_pesanan: 'selesai',
            diperbarui_pada: new Date(),
          })
          .where(eq(pesanan.id_pesanan, idPesanan));

        await tx.insert(notifikasi).values({
          id_pengguna: sellerOwnerId,
          jenis_notifikasi: 'status_pesanan',
          judul: `Pesanan ${kodePesanan} selesai`,
          isi: `${buyerName} telah mengonfirmasi penerimaan pesanan.`,
          id_referensi: idPesanan,
        });
      });

      const hydrated = await hydrateOrders([idPesanan]);
      if (!hydrated[0]) throw new NotFoundError('Pesanan tidak ditemukan.');
      return hydrated[0];
    },

    async cancelOrderTransaction({
      idPesanan,
      kodePesanan,
      recipientId,
      cancelledBy,
      updatedCatatan,
    }) {
      await db.transaction(async (tx) => {
        const items = await tx
          .select({ id_produk: itemPesanan.id_produk, jumlah: itemPesanan.jumlah })
          .from(itemPesanan)
          .where(eq(itemPesanan.id_pesanan, idPesanan));

        // Kembalikan stok dengan lock baris produk
        for (const it of items) {
          await tx
            .update(produk)
            .set({
              stok: sql`${produk.stok} + ${it.jumlah}`,
            })
            .where(eq(produk.id_produk, it.id_produk));
        }

        await tx
          .update(pesanan)
          .set({
            status_pesanan: 'dibatalkan',
            catatan: updatedCatatan,
            diperbarui_pada: new Date(),
          })
          .where(eq(pesanan.id_pesanan, idPesanan));

        await tx.insert(notifikasi).values({
          id_pengguna: recipientId,
          jenis_notifikasi: 'status_pesanan',
          judul: `Pesanan ${kodePesanan} dibatalkan`,
          isi: `Pesanan dibatalkan oleh ${cancelledBy} dan stok produk telah dikembalikan.`,
          id_referensi: idPesanan,
        });
      });

      const hydrated = await hydrateOrders([idPesanan]);
      if (!hydrated[0]) throw new NotFoundError('Pesanan tidak ditemukan.');
      return hydrated[0];
    },
  };
}

export interface OrderService {
  createOrder(user: AuthUser, input: CreateOrderInput): Promise<OrderDto>;
  listBuyerOrders(
    user: AuthUser,
    query: ListOrdersQuery
  ): Promise<{ items: OrderDto[]; meta: PaginationMeta & { counts: OrderStatusCounts } }>;
  listSellerOrders(
    user: AuthUser,
    query: ListOrdersQuery
  ): Promise<{ items: OrderDto[]; meta: { counts: OrderStatusCounts } }>;
  getOrderById(user: AuthUser, idPesanan: number): Promise<OrderDto>;
  agreeOrder(user: AuthUser, idPesanan: number, input: AgreeOrderInput): Promise<OrderDto>;
  dispatchOrder(user: AuthUser, idPesanan: number): Promise<OrderDto>;
  confirmReceived(user: AuthUser, idPesanan: number): Promise<OrderDto>;
  cancelOrder(user: AuthUser, idPesanan: number, alasan?: string | null): Promise<OrderDto>;
}

export function createOrderService(
  repo: OrderRepository = createDrizzleOrderRepository()
): OrderService {
  return {
    async createOrder(user, input) {
      if (user.peran === 'admin') {
        throw new ForbiddenError('Akun admin tidak dapat mengajukan pesanan.');
      }

      const seller = await repo.findVerifiedSellerById(input.id_penjual);
      if (!seller || seller.status_verifikasi !== 'terverifikasi') {
        throw new ValidationError(
          { id_penjual: ['Mitra penjual tidak valid atau belum terverifikasi.'] },
          'Mitra penjual tidak valid atau belum terverifikasi.'
        );
      }

      if (seller.id_pengguna === user.id_pengguna) {
        throw new ConflictError(
          'Anda tidak dapat mengajukan pesanan untuk produk milik usaha Anda sendiri.'
        );
      }

      return repo.createOrderTransaction({
        idPembeli: user.id_pengguna,
        buyerName: user.nama,
        idPenjual: seller.id_penjual,
        sellerOwnerId: seller.id_pengguna,
        catatan: input.catatan,
        items: input.items,
      });
    },

    async listBuyerOrders(user, query) {
      const allMine = await repo.listOrdersByBuyer(user.id_pengguna);
      const counts = computeOrderCounts(allMine);

      let filtered = allMine;
      if (query.status) {
        filtered = filtered.filter((o) => o.status_pesanan === query.status);
      }
      if (query.q) {
        const kw = query.q.toLowerCase();
        filtered = filtered.filter(
          (o) =>
            o.kode_pesanan.toLowerCase().includes(kw) ||
            (o.penjual?.nama_usaha ?? '').toLowerCase().includes(kw) ||
            o.items.some((it) => it.nama_produk.toLowerCase().includes(kw))
        );
      }

      const meta = buildPaginationMeta(query.page, query.per_page, filtered.length);
      const offset = (meta.current_page - 1) * meta.per_page;
      return {
        items: filtered.slice(offset, offset + meta.per_page),
        meta: { ...meta, counts },
      };
    },

    async listSellerOrders(user, query) {
      const seller = user.profil_penjual;
      if (!seller || seller.status_verifikasi !== 'terverifikasi') {
        throw new ForbiddenError('Hanya penjual terverifikasi yang dapat mengelola pesanan masuk.');
      }

      const allSeller = await repo.listOrdersBySeller(seller.id_penjual);
      const counts = computeOrderCounts(allSeller);

      let filtered = allSeller;
      if (query.status) {
        filtered = filtered.filter((o) => o.status_pesanan === query.status);
      }
      if (query.q) {
        const kw = query.q.toLowerCase();
        filtered = filtered.filter(
          (o) =>
            o.kode_pesanan.toLowerCase().includes(kw) ||
            (o.pembeli?.nama ?? '').toLowerCase().includes(kw) ||
            o.items.some((it) => it.nama_produk.toLowerCase().includes(kw))
        );
      }

      return { items: filtered, meta: { counts } };
    },

    async getOrderById(user, idPesanan) {
      const order = await repo.findOrderById(idPesanan);
      if (!order) {
        throw new NotFoundError('Pesanan tidak ditemukan.');
      }

      const isBuyer = order.id_pembeli === user.id_pengguna;
      const isSeller = Boolean(
        user.profil_penjual && user.profil_penjual.id_penjual === order.id_penjual
      );
      const isAdmin = user.peran === 'admin';

      if (!isBuyer && !isSeller && !isAdmin) {
        throw new ForbiddenError('Anda tidak memiliki izin melihat detail pesanan ini.');
      }

      return order;
    },

    async agreeOrder(user, idPesanan, input) {
      const meta = await repo.findOrderAccessMeta(idPesanan);
      if (!meta) throw new NotFoundError('Pesanan tidak ditemukan.');

      if (!user.profil_penjual || user.profil_penjual.id_penjual !== meta.id_penjual) {
        throw new ForbiddenError('Anda tidak berhak menyepakati pesanan ini.');
      }

      if (meta.status_pesanan !== 'diajukan') {
        throw new ConflictError('Hanya pesanan berstatus Diajukan yang dapat disepakati.');
      }

      return repo.agreeOrderTransaction({
        idPesanan: meta.id_pesanan,
        kodePesanan: meta.kode_pesanan,
        buyerId: meta.id_pembeli,
        sellerName: meta.seller_nama_usaha,
        existingCatatan: meta.catatan,
        input,
      });
    },

    async dispatchOrder(user, idPesanan) {
      const meta = await repo.findOrderAccessMeta(idPesanan);
      if (!meta) throw new NotFoundError('Pesanan tidak ditemukan.');

      if (!user.profil_penjual || user.profil_penjual.id_penjual !== meta.id_penjual) {
        throw new ForbiddenError('Anda tidak berhak memperbarui pesanan ini.');
      }

      if (meta.status_pesanan !== 'disepakati') {
        throw new ConflictError(
          'Pesanan hanya dapat ditandai diambil atau dikirim setelah disepakati.'
        );
      }

      return repo.dispatchOrderTransaction({
        idPesanan: meta.id_pesanan,
        kodePesanan: meta.kode_pesanan,
        buyerId: meta.id_pembeli,
        sellerName: meta.seller_nama_usaha,
      });
    },

    async confirmReceived(user, idPesanan) {
      const meta = await repo.findOrderAccessMeta(idPesanan);
      if (!meta) throw new NotFoundError('Pesanan tidak ditemukan.');

      if (meta.id_pembeli !== user.id_pengguna) {
        throw new ForbiddenError(
          'Hanya pembeli pemilik pesanan yang dapat mengonfirmasi penerimaan.'
        );
      }

      if (meta.status_pesanan !== 'diambil_dikirim') {
        throw new ConflictError(
          'Pesanan hanya dapat dikonfirmasi setelah ditandai diambil atau dikirim oleh penjual.'
        );
      }

      return repo.confirmReceivedTransaction({
        idPesanan: meta.id_pesanan,
        kodePesanan: meta.kode_pesanan,
        sellerOwnerId: meta.seller_owner_id_pengguna,
        buyerName: meta.buyer_nama,
      });
    },

    async cancelOrder(user, idPesanan, alasan) {
      const meta = await repo.findOrderAccessMeta(idPesanan);
      if (!meta) throw new NotFoundError('Pesanan tidak ditemukan.');

      const isBuyer = meta.id_pembeli === user.id_pengguna;
      const isSeller = Boolean(
        user.profil_penjual && user.profil_penjual.id_penjual === meta.id_penjual
      );

      if (!isBuyer && !isSeller) {
        throw new ForbiddenError('Anda tidak memiliki izin membatalkan pesanan ini.');
      }

      const canCancel =
        meta.status_pesanan === 'diajukan' ||
        (meta.status_pesanan === 'disepakati' && !meta.has_paid_success);

      if (!canCancel) {
        throw new ConflictError(
          'Pesanan yang sudah dibayar lunas atau sedang diserahkan tidak dapat dibatalkan.'
        );
      }

      const cleanReason = alasan?.trim() ?? '';
      const updatedCatatan = cleanReason
        ? `${meta.catatan ? `${meta.catatan} · ` : ''}Dibatalkan: ${cleanReason}`
        : meta.catatan;

      return repo.cancelOrderTransaction({
        idPesanan: meta.id_pesanan,
        kodePesanan: meta.kode_pesanan,
        recipientId: isBuyer ? meta.seller_owner_id_pengguna : meta.id_pembeli,
        cancelledBy: isBuyer ? 'pembeli' : 'penjual',
        updatedCatatan,
      });
    },
  };
}

export const orderService = createOrderService();
