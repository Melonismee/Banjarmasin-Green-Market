import { and, asc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../db/client';
import {
  fotoProduk,
  kategoriProduk,
  laporanKetidaksesuaian,
  notifikasi,
  pengguna,
  pesanan,
  produk,
  profilPenjual,
  verifikasiPenjual,
} from '../db/schema';
import { ConflictError, NotFoundError } from '../lib/app-error';
import type {
  BusinessType,
  ProductPublishStatus,
  SellerVerificationStatus,
  VerificationDecisionStatus,
} from '../lib/enums';
import type {
  AdminDashboardQuery,
  AdminProductsQuery,
  AdminVerificationsQuery,
  DecideVerificationInput,
  ModerateProductInput,
} from '../validators/admin.schema';

export interface AdminDashboardResult {
  antrean: {
    verifikasi_penjual: {
      jumlah: number;
      terlama: {
        id_verifikasi: number;
        nama_mitra: string;
        diajukan_pada: string;
      } | null;
    };
    pemeriksaan_produk: {
      jumlah: number;
      terlama: {
        id_produk: number;
        nama_produk: string;
        dibuat_pada: string;
      } | null;
    };
    laporan_pembeli: {
      jumlah: number;
      terlama: {
        id_laporan: number;
        kode_laporan: string;
        dibuat_pada: string;
      } | null;
    };
  };
  statistik: {
    periode: string;
    mitra_terverifikasi: number;
    produk_tayang: number;
    transaksi_selesai: number;
    nilai_transaksi_selesai: number;
  };
}

export interface AdminVerificationItemDto {
  id_verifikasi: number;
  id_penjual: number;
  id_admin: number | null;
  dokumen_identitas: string;
  status: VerificationDecisionStatus;
  catatan: string | null;
  diajukan_pada: string;
  diputuskan_pada: string | null;
  pemilik: {
    id_pengguna: number;
    nama: string;
    email: string;
    no_telepon: string | null;
  } | null;
  profil_penjual: {
    id_penjual: number;
    id_pengguna: number;
    nama_usaha: string;
    jenis_usaha: BusinessType;
    deskripsi_usaha: string | null;
    alamat: string;
    kecamatan: string;
    latitude: number | null;
    longitude: number | null;
    status_verifikasi: SellerVerificationStatus;
  } | null;
}

export interface AdminProductItemDto {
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
  kategori: { id_kategori: number; nama_kategori: string } | null;
  penjual: {
    id_penjual: number;
    nama_usaha: string;
    jenis_usaha: BusinessType;
    kecamatan: string;
    status_verifikasi: SellerVerificationStatus;
  } | null;
  foto_utama: string;
}

export interface VerificationDecisionOutput {
  id_verifikasi: number;
  id_penjual: number;
  id_admin: number | null;
  dokumen_identitas: string;
  status: VerificationDecisionStatus;
  catatan: string | null;
  diajukan_pada: string;
  diputuskan_pada: string | null;
}

export interface ModerateProductOutput {
  id_produk: number;
  id_penjual: number;
  nama_produk: string;
  status_tayang: ProductPublishStatus;
  catatan_verifikasi: string | null;
}

export interface AdminRepository {
  getDashboardData(query: AdminDashboardQuery): Promise<AdminDashboardResult>;
  listVerifications(query: AdminVerificationsQuery): Promise<AdminVerificationItemDto[]>;
  findVerificationForDecision(idVerifikasi: number): Promise<{
    id_verifikasi: number;
    id_penjual: number;
    status: VerificationDecisionStatus;
    owner_id_pengguna: number;
    nama_usaha: string;
  } | null>;
  decideVerificationTransaction(params: {
    idVerifikasi: number;
    idPenjual: number;
    ownerIdPengguna: number;
    namaUsaha: string;
    idAdmin: number;
    keputusan: 'disetujui' | 'ditolak';
    catatan: string | null;
  }): Promise<VerificationDecisionOutput>;
  listProducts(query: AdminProductsQuery): Promise<AdminProductItemDto[]>;
  findProductForModeration(idProduk: number): Promise<{
    id_produk: number;
    id_penjual: number;
    nama_produk: string;
    owner_id_pengguna: number;
  } | null>;
  moderateProductTransaction(params: {
    idProduk: number;
    ownerIdPengguna: number;
    namaProduk: string;
    keputusan: 'tayang' | 'perlu_perbaikan' | 'ditolak';
    catatanVerifikasi: string | null;
  }): Promise<ModerateProductOutput>;
}

function buildPublicMediaUrl(urlFoto?: string | null): string {
  if (!urlFoto) return '/images/placeholder-product.svg';
  if (/^https?:\/\//i.test(urlFoto) || urlFoto.startsWith('/')) return urlFoto;
  return `${env.APP_URL.replace(/\/$/, '')}/storage/${urlFoto.replace(/^\/+/, '')}`;
}

function formatReportCode(idLaporan: number): string {
  return `LAP-${String(idLaporan).padStart(4, '0')}`;
}

function resolvePeriodRange(query: AdminDashboardQuery): {
  label: string;
  start: Date | null;
  end: Date | null;
} {
  if (query.bulan && query.tahun) {
    const start = new Date(Date.UTC(query.tahun, query.bulan - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(query.tahun, query.bulan, 1, 0, 0, 0));
    return {
      label: `${query.tahun}-${String(query.bulan).padStart(2, '0')}`,
      start,
      end,
    };
  }

  if (query.periode === 'bulan_ini') {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
    return { label: 'bulan_ini', start, end };
  }

  return { label: 'semua', start: null, end: null };
}

export function createDrizzleAdminRepository(): AdminRepository {
  return {
    async getDashboardData(query) {
      const period = resolvePeriodRange(query);

      const [pendingVerifCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(verifikasiPenjual)
        .where(eq(verifikasiPenjual.status, 'menunggu'));

      const [oldestVerifRow] = await db
        .select({
          id_verifikasi: verifikasiPenjual.id_verifikasi,
          nama_mitra: profilPenjual.nama_usaha,
          diajukan_pada: verifikasiPenjual.diajukan_pada,
        })
        .from(verifikasiPenjual)
        .innerJoin(profilPenjual, eq(verifikasiPenjual.id_penjual, profilPenjual.id_penjual))
        .where(eq(verifikasiPenjual.status, 'menunggu'))
        .orderBy(asc(verifikasiPenjual.diajukan_pada))
        .limit(1);

      const [pendingProductCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(produk)
        .where(eq(produk.status_tayang, 'menunggu_verifikasi'));

      const [oldestProductRow] = await db
        .select({
          id_produk: produk.id_produk,
          nama_produk: produk.nama_produk,
          dibuat_pada: produk.dibuat_pada,
        })
        .from(produk)
        .where(eq(produk.status_tayang, 'menunggu_verifikasi'))
        .orderBy(asc(produk.dibuat_pada))
        .limit(1);

      const [openReportCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(laporanKetidaksesuaian)
        .where(inArray(laporanKetidaksesuaian.status_laporan, ['baru', 'diproses']));

      const [oldestReportRow] = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          dibuat_pada: laporanKetidaksesuaian.dibuat_pada,
        })
        .from(laporanKetidaksesuaian)
        .where(inArray(laporanKetidaksesuaian.status_laporan, ['baru', 'diproses']))
        .orderBy(asc(laporanKetidaksesuaian.dibuat_pada))
        .limit(1);

      const mitraConditions = [eq(profilPenjual.status_verifikasi, 'terverifikasi')];
      const produkConditions = [eq(produk.status_tayang, 'tayang')];
      const orderConditions = [eq(pesanan.status_pesanan, 'selesai')];

      if (period.start && period.end) {
        mitraConditions.push(sql`${pengguna.dibuat_pada} >= ${period.start}`);
        mitraConditions.push(sql`${pengguna.dibuat_pada} < ${period.end}`);

        produkConditions.push(sql`${produk.dibuat_pada} >= ${period.start}`);
        produkConditions.push(sql`${produk.dibuat_pada} < ${period.end}`);

        orderConditions.push(sql`${pesanan.diperbarui_pada} >= ${period.start}`);
        orderConditions.push(sql`${pesanan.diperbarui_pada} < ${period.end}`);
      }

      const [mitraStat] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(profilPenjual)
        .innerJoin(pengguna, eq(profilPenjual.id_pengguna, pengguna.id_pengguna))
        .where(and(...mitraConditions));

      const [produkStat] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(produk)
        .where(and(...produkConditions));

      const [orderStat] = await db
        .select({
          count: sql<number>`count(*)::int`,
          total: sql<string>`coalesce(sum(${pesanan.total_harga}), 0)`,
        })
        .from(pesanan)
        .where(and(...orderConditions));

      return {
        antrean: {
          verifikasi_penjual: {
            jumlah: pendingVerifCount?.count ?? 0,
            terlama: oldestVerifRow
              ? {
                  id_verifikasi: oldestVerifRow.id_verifikasi,
                  nama_mitra: oldestVerifRow.nama_mitra,
                  diajukan_pada: oldestVerifRow.diajukan_pada.toISOString(),
                }
              : null,
          },
          pemeriksaan_produk: {
            jumlah: pendingProductCount?.count ?? 0,
            terlama: oldestProductRow
              ? {
                  id_produk: oldestProductRow.id_produk,
                  nama_produk: oldestProductRow.nama_produk,
                  dibuat_pada: oldestProductRow.dibuat_pada.toISOString(),
                }
              : null,
          },
          laporan_pembeli: {
            jumlah: openReportCount?.count ?? 0,
            terlama: oldestReportRow
              ? {
                  id_laporan: oldestReportRow.id_laporan,
                  kode_laporan: formatReportCode(oldestReportRow.id_laporan),
                  dibuat_pada: oldestReportRow.dibuat_pada.toISOString(),
                }
              : null,
          },
        },
        statistik: {
          periode: period.label,
          mitra_terverifikasi: mitraStat?.count ?? 0,
          produk_tayang: produkStat?.count ?? 0,
          transaksi_selesai: orderStat?.count ?? 0,
          nilai_transaksi_selesai: Number(orderStat?.total ?? 0),
        },
      };
    },

    async listVerifications(query) {
      const conditions = [];

      if (query.status !== 'semua') {
        conditions.push(eq(verifikasiPenjual.status, query.status));
      }

      if (query.q) {
        const pattern = `%${query.q}%`;
        conditions.push(
          or(
            ilike(profilPenjual.nama_usaha, pattern),
            ilike(profilPenjual.kecamatan, pattern),
            ilike(pengguna.nama, pattern)
          )!
        );
      }

      const rows = await db
        .select({
          id_verifikasi: verifikasiPenjual.id_verifikasi,
          id_penjual: verifikasiPenjual.id_penjual,
          id_admin: verifikasiPenjual.id_admin,
          dokumen_identitas: verifikasiPenjual.dokumen_identitas,
          status: verifikasiPenjual.status,
          catatan: verifikasiPenjual.catatan,
          diajukan_pada: verifikasiPenjual.diajukan_pada,
          diputuskan_pada: verifikasiPenjual.diputuskan_pada,
          owner_id_pengguna: pengguna.id_pengguna,
          owner_nama: pengguna.nama,
          owner_email: pengguna.email,
          owner_no_telepon: pengguna.no_telepon,
          seller_nama_usaha: profilPenjual.nama_usaha,
          seller_jenis_usaha: profilPenjual.jenis_usaha,
          seller_deskripsi_usaha: profilPenjual.deskripsi_usaha,
          seller_alamat: profilPenjual.alamat,
          seller_kecamatan: profilPenjual.kecamatan,
          seller_latitude: profilPenjual.latitude,
          seller_longitude: profilPenjual.longitude,
          seller_status_verifikasi: profilPenjual.status_verifikasi,
        })
        .from(verifikasiPenjual)
        .innerJoin(profilPenjual, eq(verifikasiPenjual.id_penjual, profilPenjual.id_penjual))
        .innerJoin(pengguna, eq(profilPenjual.id_pengguna, pengguna.id_pengguna))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(verifikasiPenjual.diajukan_pada), asc(verifikasiPenjual.id_verifikasi));

      return rows.map((row) => ({
        id_verifikasi: row.id_verifikasi,
        id_penjual: row.id_penjual,
        id_admin: row.id_admin,
        dokumen_identitas: row.dokumen_identitas,
        status: row.status as VerificationDecisionStatus,
        catatan: row.catatan,
        diajukan_pada: row.diajukan_pada.toISOString(),
        diputuskan_pada: row.diputuskan_pada ? row.diputuskan_pada.toISOString() : null,
        pemilik: {
          id_pengguna: row.owner_id_pengguna,
          nama: row.owner_nama,
          email: row.owner_email,
          no_telepon: row.owner_no_telepon,
        },
        profil_penjual: {
          id_penjual: row.id_penjual,
          id_pengguna: row.owner_id_pengguna,
          nama_usaha: row.seller_nama_usaha,
          jenis_usaha: row.seller_jenis_usaha as BusinessType,
          deskripsi_usaha: row.seller_deskripsi_usaha,
          alamat: row.seller_alamat,
          kecamatan: row.seller_kecamatan,
          latitude: row.seller_latitude !== null ? Number(row.seller_latitude) : null,
          longitude: row.seller_longitude !== null ? Number(row.seller_longitude) : null,
          status_verifikasi: row.seller_status_verifikasi as SellerVerificationStatus,
        },
      }));
    },

    async findVerificationForDecision(idVerifikasi) {
      const rows = await db
        .select({
          id_verifikasi: verifikasiPenjual.id_verifikasi,
          id_penjual: verifikasiPenjual.id_penjual,
          status: verifikasiPenjual.status,
          owner_id_pengguna: profilPenjual.id_pengguna,
          nama_usaha: profilPenjual.nama_usaha,
        })
        .from(verifikasiPenjual)
        .innerJoin(profilPenjual, eq(verifikasiPenjual.id_penjual, profilPenjual.id_penjual))
        .where(eq(verifikasiPenjual.id_verifikasi, idVerifikasi))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      return {
        ...row,
        status: row.status as VerificationDecisionStatus,
      };
    },

    async decideVerificationTransaction({
      idVerifikasi,
      idPenjual,
      ownerIdPengguna,
      namaUsaha,
      idAdmin,
      keputusan,
      catatan,
    }) {
      return db.transaction(async (tx) => {
        const now = new Date();
        const [updatedVerif] = await tx
          .update(verifikasiPenjual)
          .set({
            status: keputusan,
            id_admin: idAdmin,
            catatan,
            diputuskan_pada: now,
          })
          .where(eq(verifikasiPenjual.id_verifikasi, idVerifikasi))
          .returning();

        // Denormalisasi terkontrol: sinkronisasi profil_penjual.status_verifikasi
        await tx
          .update(profilPenjual)
          .set({
            status_verifikasi: keputusan === 'disetujui' ? 'terverifikasi' : 'ditolak',
          })
          .where(eq(profilPenjual.id_penjual, idPenjual));

        // Pemicu notifikasi in-app otomatis (FR-11)
        await tx.insert(notifikasi).values({
          id_pengguna: ownerIdPengguna,
          jenis_notifikasi: 'hasil_verifikasi',
          judul:
            keputusan === 'disetujui'
              ? 'Akun penjual telah terverifikasi'
              : 'Pengajuan verifikasi ditolak',
          isi:
            keputusan === 'disetujui'
              ? `${namaUsaha} telah disetujui admin. Anda kini dapat menambah produk di katalog.`
              : `Pengajuan ${namaUsaha} ditolak. Alasan: ${catatan}`,
          id_referensi: idVerifikasi,
        });

        return {
          id_verifikasi: updatedVerif.id_verifikasi,
          id_penjual: updatedVerif.id_penjual,
          id_admin: updatedVerif.id_admin,
          dokumen_identitas: updatedVerif.dokumen_identitas,
          status: updatedVerif.status as VerificationDecisionStatus,
          catatan: updatedVerif.catatan,
          diajukan_pada: updatedVerif.diajukan_pada.toISOString(),
          diputuskan_pada: updatedVerif.diputuskan_pada
            ? updatedVerif.diputuskan_pada.toISOString()
            : null,
        };
      });
    },

    async listProducts(query) {
      const conditions = [];

      if (query.status !== 'semua') {
        conditions.push(eq(produk.status_tayang, query.status));
      }

      if (query.q) {
        const pattern = `%${query.q}%`;
        conditions.push(
          or(
            ilike(produk.nama_produk, pattern),
            ilike(profilPenjual.nama_usaha, pattern),
            ilike(produk.kecamatan, pattern)
          )!
        );
      }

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
          seller_nama_usaha: profilPenjual.nama_usaha,
          seller_jenis_usaha: profilPenjual.jenis_usaha,
          seller_kecamatan: profilPenjual.kecamatan,
          seller_status_verifikasi: profilPenjual.status_verifikasi,
          url_foto_utama: fotoProduk.url_foto,
        })
        .from(produk)
        .innerJoin(kategoriProduk, eq(produk.id_kategori, kategoriProduk.id_kategori))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .leftJoin(
          fotoProduk,
          and(eq(fotoProduk.id_produk, produk.id_produk), eq(fotoProduk.foto_utama, true))
        )
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(produk.dibuat_pada), asc(produk.id_produk));

      return rows.map((row) => ({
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
        kategori: {
          id_kategori: row.id_kategori,
          nama_kategori: row.nama_kategori,
        },
        penjual: {
          id_penjual: row.id_penjual,
          nama_usaha: row.seller_nama_usaha,
          jenis_usaha: row.seller_jenis_usaha as BusinessType,
          kecamatan: row.seller_kecamatan,
          status_verifikasi: row.seller_status_verifikasi as SellerVerificationStatus,
        },
        foto_utama: buildPublicMediaUrl(row.url_foto_utama),
      }));
    },

    async findProductForModeration(idProduk) {
      const rows = await db
        .select({
          id_produk: produk.id_produk,
          id_penjual: produk.id_penjual,
          nama_produk: produk.nama_produk,
          owner_id_pengguna: profilPenjual.id_pengguna,
        })
        .from(produk)
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .where(eq(produk.id_produk, idProduk))
        .limit(1);

      return rows[0] ?? null;
    },

    async moderateProductTransaction({
      idProduk,
      ownerIdPengguna,
      namaProduk,
      keputusan,
      catatanVerifikasi,
    }) {
      return db.transaction(async (tx) => {
        const [updated] = await tx
          .update(produk)
          .set({
            status_tayang: keputusan,
            catatan_verifikasi: catatanVerifikasi,
          })
          .where(eq(produk.id_produk, idProduk))
          .returning({
            id_produk: produk.id_produk,
            id_penjual: produk.id_penjual,
            nama_produk: produk.nama_produk,
            status_tayang: produk.status_tayang,
            catatan_verifikasi: produk.catatan_verifikasi,
          });

        const titleMap: Record<'tayang' | 'perlu_perbaikan' | 'ditolak', string> = {
          tayang: 'Produk disetujui dan tayang di katalog',
          perlu_perbaikan: 'Produk perlu perbaikan',
          ditolak: 'Produk ditolak admin',
        };

        await tx.insert(notifikasi).values({
          id_pengguna: ownerIdPengguna,
          jenis_notifikasi: 'hasil_produk',
          judul: titleMap[keputusan],
          isi:
            keputusan === 'tayang'
              ? `Produk "${namaProduk}" telah lolos pemeriksaan dan kini tampil di katalog.`
              : `Produk "${namaProduk}" mendapat catatan admin: ${catatanVerifikasi}`,
          id_referensi: idProduk,
        });

        return {
          ...updated,
          status_tayang: updated.status_tayang as ProductPublishStatus,
        };
      });
    },
  };
}

export interface AdminService {
  getDashboard(query: AdminDashboardQuery): Promise<AdminDashboardResult>;
  listVerifications(query: AdminVerificationsQuery): Promise<AdminVerificationItemDto[]>;
  decideVerification(
    idVerifikasi: number,
    idAdmin: number,
    input: DecideVerificationInput
  ): Promise<VerificationDecisionOutput>;
  listProducts(query: AdminProductsQuery): Promise<AdminProductItemDto[]>;
  moderateProduct(
    idProduk: number,
    input: ModerateProductInput
  ): Promise<ModerateProductOutput>;
}

export function createAdminService(repo: AdminRepository = createDrizzleAdminRepository()): AdminService {
  return {
    getDashboard(query) {
      return repo.getDashboardData(query);
    },

    listVerifications(query) {
      return repo.listVerifications(query);
    },

    async decideVerification(idVerifikasi, idAdmin, input) {
      const target = await repo.findVerificationForDecision(idVerifikasi);
      if (!target) {
        throw new NotFoundError('Data pengajuan verifikasi tidak ditemukan.');
      }

      if (target.status !== 'menunggu') {
        throw new ConflictError('Pengajuan verifikasi ini sudah diputuskan sebelumnya.');
      }

      return repo.decideVerificationTransaction({
        idVerifikasi: target.id_verifikasi,
        idPenjual: target.id_penjual,
        ownerIdPengguna: target.owner_id_pengguna,
        namaUsaha: target.nama_usaha,
        idAdmin,
        keputusan: input.keputusan,
        catatan: input.catatan.length > 0 ? input.catatan : null,
      });
    },

    listProducts(query) {
      return repo.listProducts(query);
    },

    async moderateProduct(idProduk, input) {
      const target = await repo.findProductForModeration(idProduk);
      if (!target) {
        throw new NotFoundError('Produk tidak ditemukan.');
      }

      return repo.moderateProductTransaction({
        idProduk: target.id_produk,
        ownerIdPengguna: target.owner_id_pengguna,
        namaProduk: target.nama_produk,
        keputusan: input.keputusan,
        catatanVerifikasi: input.catatan_verifikasi.length > 0 ? input.catatan_verifikasi : null,
      });
    },
  };
}

export const adminService = createAdminService();
