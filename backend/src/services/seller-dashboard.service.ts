import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { itemPesanan, pengguna, pesanan, produk } from '../db/schema';
import type { OrderStatus, ProductPublishStatus } from '../lib/enums';
import type { AuthSellerProfile } from '../types/hono';

export interface SellerDashboardQuery {
  bulan?: number;
  tahun?: number;
}

export interface SellerDashboardResult {
  profil_penjual: AuthSellerProfile;
  pesanan_perlu_direspons: Array<{
    id_pesanan: number;
    kode_pesanan: string;
    nama_pembeli: string;
    ringkasan_item: string;
    status_pesanan: OrderStatus;
    total_harga: number;
    dibuat_pada: string;
  }>;
  persediaan_produk: Array<{
    id_produk: number;
    nama_produk: string;
    harga: number;
    satuan: string;
    stok: number;
    status_tayang: ProductPublishStatus;
    catatan_verifikasi: string | null;
  }>;
  rekap_penjualan: {
    periode: string;
    bulan: number;
    tahun: number;
    total_penjualan_selesai: number;
    jumlah_pesanan_selesai: number;
    jumlah_produk_tayang: number;
  };
}

export interface SellerDashboardRepository {
  getDashboardData(
    seller: AuthSellerProfile,
    query: SellerDashboardQuery
  ): Promise<SellerDashboardResult>;
}

export function createDrizzleSellerDashboardRepository(): SellerDashboardRepository {
  return {
    async getDashboardData(seller, query) {
      const now = new Date();
      const targetMonth = query.bulan ?? now.getUTCMonth() + 1;
      const targetYear = query.tahun ?? now.getUTCFullYear();

      const pendingOrderRows = await db
        .select({
          id_pesanan: pesanan.id_pesanan,
          kode_pesanan: pesanan.kode_pesanan,
          nama_pembeli: pengguna.nama,
          status_pesanan: pesanan.status_pesanan,
          total_harga: pesanan.total_harga,
          dibuat_pada: pesanan.dibuat_pada,
        })
        .from(pesanan)
        .innerJoin(pengguna, eq(pesanan.id_pembeli, pengguna.id_pengguna))
        .where(
          and(
            eq(pesanan.id_penjual, seller.id_penjual),
            inArray(pesanan.status_pesanan, ['diajukan', 'disepakati'])
          )
        )
        .orderBy(asc(pesanan.dibuat_pada), asc(pesanan.id_pesanan));

      const pendingOrderIds = pendingOrderRows.map((o) => o.id_pesanan);
      const itemSummaryMap = new Map<number, string>();

      if (pendingOrderIds.length > 0) {
        const orderItems = await db
          .select({
            id_pesanan: itemPesanan.id_pesanan,
            nama_produk: produk.nama_produk,
          })
          .from(itemPesanan)
          .innerJoin(produk, eq(itemPesanan.id_produk, produk.id_produk))
          .where(inArray(itemPesanan.id_pesanan, pendingOrderIds))
          .orderBy(asc(itemPesanan.id_item));

        const grouped = new Map<number, string[]>();
        for (const it of orderItems) {
          const arr = grouped.get(it.id_pesanan) ?? [];
          arr.push(it.nama_produk);
          grouped.set(it.id_pesanan, arr);
        }

        for (const [oid, names] of grouped.entries()) {
          const first = names[0] ?? 'Produk';
          itemSummaryMap.set(
            oid,
            names.length > 1 ? `${first} +${names.length - 1} lainnya` : first
          );
        }
      }

      const inventoryRows = await db
        .select({
          id_produk: produk.id_produk,
          nama_produk: produk.nama_produk,
          harga: produk.harga,
          satuan: produk.satuan,
          stok: produk.stok,
          status_tayang: produk.status_tayang,
          catatan_verifikasi: produk.catatan_verifikasi,
        })
        .from(produk)
        .where(eq(produk.id_penjual, seller.id_penjual))
        .orderBy(asc(produk.stok), asc(produk.id_produk));

      const completedConditions = [
        eq(pesanan.id_penjual, seller.id_penjual),
        eq(pesanan.status_pesanan, 'selesai'),
      ];

      if (query.bulan || query.tahun) {
        const start = new Date(Date.UTC(targetYear, targetMonth - 1, 1, 0, 0, 0));
        const end = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0));
        completedConditions.push(sql`${pesanan.diperbarui_pada} >= ${start}`);
        completedConditions.push(sql`${pesanan.diperbarui_pada} < ${end}`);
      }

      const [completedStat] = await db
        .select({
          count: sql<number>`count(*)::int`,
          total: sql<string>`coalesce(sum(${pesanan.total_harga}), 0)`,
        })
        .from(pesanan)
        .where(and(...completedConditions));

      const jumlahProdukTayang = inventoryRows.filter((p) => p.status_tayang === 'tayang').length;

      return {
        profil_penjual: seller,
        pesanan_perlu_direspons: pendingOrderRows.map((o) => ({
          id_pesanan: o.id_pesanan,
          kode_pesanan: o.kode_pesanan,
          nama_pembeli: o.nama_pembeli,
          ringkasan_item: itemSummaryMap.get(o.id_pesanan) ?? '0 item',
          status_pesanan: o.status_pesanan as OrderStatus,
          total_harga: Number(o.total_harga),
          dibuat_pada: o.dibuat_pada.toISOString(),
        })),
        persediaan_produk: inventoryRows.map((p) => ({
          id_produk: p.id_produk,
          nama_produk: p.nama_produk,
          harga: Number(p.harga),
          satuan: p.satuan,
          stok: Number(p.stok),
          status_tayang: p.status_tayang as ProductPublishStatus,
          catatan_verifikasi: p.catatan_verifikasi,
        })),
        rekap_penjualan: {
          periode: `${targetYear}-${String(targetMonth).padStart(2, '0')}`,
          bulan: targetMonth,
          tahun: targetYear,
          total_penjualan_selesai: Number(completedStat?.total ?? 0),
          jumlah_pesanan_selesai: completedStat?.count ?? 0,
          jumlah_produk_tayang: jumlahProdukTayang,
        },
      };
    },
  };
}

export interface SellerDashboardService {
  getDashboard(
    seller: AuthSellerProfile,
    query: SellerDashboardQuery
  ): Promise<SellerDashboardResult>;
}

export function createSellerDashboardService(
  repo: SellerDashboardRepository = createDrizzleSellerDashboardRepository()
): SellerDashboardService {
  return {
    getDashboard(seller, query) {
      return repo.getDashboardData(seller, query);
    },
  };
}

export const sellerDashboardService = createSellerDashboardService();
