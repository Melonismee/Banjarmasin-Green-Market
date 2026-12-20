import { asc, desc, eq, inArray } from 'drizzle-orm';
import { resolve } from 'node:path';
import { env } from '../config/env';
import { db } from '../db/client';
import {
  laporanKetidaksesuaian,
  notifikasi,
  pengguna,
  pesanan,
  produk,
  profilPenjual,
} from '../db/schema';
import { ForbiddenError, NotFoundError, ValidationError } from '../lib/app-error';
import type { ReportStatus, ReportType } from '../lib/enums';
import { deleteStoredFile, resolveSafePath, savePrivateFile } from '../lib/storage';
import type { AuthUser } from '../types/hono';
import {
  imageOptimizer as defaultImageOptimizer,
  type ImageOptimizer,
} from './image-optimization.service';
import type {
  AdminReportsQuery,
  CreateReportInput,
  UpdateReportInput,
} from '../validators/report.schema';

export interface ReportDto {
  id_laporan: number;
  kode_laporan: string;
  id_pelapor: number;
  id_produk: number;
  id_pesanan: number | null;
  id_penangan: number | null;
  jenis_masalah: ReportType;
  deskripsi: string;
  foto_bukti: string | null;
  status_laporan: ReportStatus;
  catatan_admin: string | null;
  dibuat_pada: string;
  selesai_pada: string | null;
  pelapor?: {
    id_pengguna: number;
    nama: string;
    email: string;
  } | null;
  produk: {
    id_produk: number;
    nama_produk: string;
    nama_usaha?: string;
  } | null;
  pesanan: {
    id_pesanan: number;
    kode_pesanan: string;
  } | null;
}

export interface ReportEvidenceStorage {
  save(filename: string, buffer: Uint8Array | ArrayBuffer): Promise<{ relativePath: string }>;
  remove(relativePath: string): Promise<void>;
  readAbsolutePath(relativePath: string): string;
}

const defaultEvidenceStorage: ReportEvidenceStorage = {
  async save(filename, buffer) {
    const saved = await savePrivateFile('reports', filename, buffer);
    return { relativePath: saved.relativePath };
  },
  async remove(relativePath) {
    await deleteStoredFile('private', relativePath);
  },
  readAbsolutePath(relativePath) {
    return resolveSafePath(resolve(env.STORAGE_PRIVATE_DIR), relativePath);
  },
};

export interface ReportRepository {
  productExists(idProduk: number): Promise<boolean>;
  orderBelongsToUser(idPesanan: number, idPembeli: number): Promise<boolean>;
  createReport(params: {
    idPelapor: number;
    input: CreateReportInput;
    fotoBuktiPath: string | null;
  }): Promise<ReportDto>;
  listMyReports(idPelapor: number): Promise<ReportDto[]>;
  listAdminReports(query: AdminReportsQuery): Promise<ReportDto[]>;
  findReportMetaById(idLaporan: number): Promise<{
    id_laporan: number;
    id_pelapor: number;
    foto_bukti: string | null;
  } | null>;
  updateReportTransaction(params: {
    idLaporan: number;
    idPelapor: number;
    idAdmin: number;
    input: UpdateReportInput;
  }): Promise<ReportDto>;
}

function formatReportCode(idLaporan: number): string {
  return `LAP-${String(idLaporan).padStart(4, '0')}`;
}

async function hydrateReports(
  rows: Array<{
    id_laporan: number;
    id_pelapor: number;
    id_produk: number;
    id_pesanan: number | null;
    id_penangan: number | null;
    jenis_masalah: string;
    deskripsi: string;
    foto_bukti: string | null;
    status_laporan: string;
    catatan_admin: string | null;
    dibuat_pada: Date;
    selesai_pada: Date | null;
    pelapor_nama?: string;
    pelapor_email?: string;
    produk_nama: string;
    seller_nama_usaha: string;
    pesanan_kode: string | null;
  }>,
  includeReporter = false
): Promise<ReportDto[]> {
  return rows.map((row) => ({
    id_laporan: row.id_laporan,
    kode_laporan: formatReportCode(row.id_laporan),
    id_pelapor: row.id_pelapor,
    id_produk: row.id_produk,
    id_pesanan: row.id_pesanan,
    id_penangan: row.id_penangan,
    jenis_masalah: row.jenis_masalah as ReportType,
    deskripsi: row.deskripsi,
    foto_bukti: row.foto_bukti,
    status_laporan: row.status_laporan as ReportStatus,
    catatan_admin: row.catatan_admin,
    dibuat_pada: row.dibuat_pada.toISOString(),
    selesai_pada: row.selesai_pada ? row.selesai_pada.toISOString() : null,
    ...(includeReporter
      ? {
          pelapor: {
            id_pengguna: row.id_pelapor,
            nama: row.pelapor_nama ?? '',
            email: row.pelapor_email ?? '',
          },
        }
      : {}),
    produk: {
      id_produk: row.id_produk,
      nama_produk: row.produk_nama,
      nama_usaha: row.seller_nama_usaha,
    },
    pesanan:
      row.id_pesanan !== null && row.pesanan_kode !== null
        ? { id_pesanan: row.id_pesanan, kode_pesanan: row.pesanan_kode }
        : null,
  }));
}

export function createDrizzleReportRepository(): ReportRepository {
  return {
    async productExists(idProduk) {
      const rows = await db
        .select({ id_produk: produk.id_produk })
        .from(produk)
        .where(eq(produk.id_produk, idProduk))
        .limit(1);
      return rows.length > 0;
    },

    async orderBelongsToUser(idPesanan, idPembeli) {
      const rows = await db
        .select({ id_pembeli: pesanan.id_pembeli })
        .from(pesanan)
        .where(eq(pesanan.id_pesanan, idPesanan))
        .limit(1);
      return rows[0]?.id_pembeli === idPembeli;
    },

    async createReport({ idPelapor, input, fotoBuktiPath }) {
      const [inserted] = await db
        .insert(laporanKetidaksesuaian)
        .values({
          id_pelapor: idPelapor,
          id_produk: input.id_produk,
          id_pesanan: input.id_pesanan,
          jenis_masalah: input.jenis_masalah,
          deskripsi: input.deskripsi,
          foto_bukti: fotoBuktiPath,
          status_laporan: 'baru',
        })
        .returning({ id_laporan: laporanKetidaksesuaian.id_laporan });

      const rows = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          id_pelapor: laporanKetidaksesuaian.id_pelapor,
          id_produk: laporanKetidaksesuaian.id_produk,
          id_pesanan: laporanKetidaksesuaian.id_pesanan,
          id_penangan: laporanKetidaksesuaian.id_penangan,
          jenis_masalah: laporanKetidaksesuaian.jenis_masalah,
          deskripsi: laporanKetidaksesuaian.deskripsi,
          foto_bukti: laporanKetidaksesuaian.foto_bukti,
          status_laporan: laporanKetidaksesuaian.status_laporan,
          catatan_admin: laporanKetidaksesuaian.catatan_admin,
          dibuat_pada: laporanKetidaksesuaian.dibuat_pada,
          selesai_pada: laporanKetidaksesuaian.selesai_pada,
          produk_nama: produk.nama_produk,
          seller_nama_usaha: profilPenjual.nama_usaha,
          pesanan_kode: pesanan.kode_pesanan,
        })
        .from(laporanKetidaksesuaian)
        .innerJoin(produk, eq(laporanKetidaksesuaian.id_produk, produk.id_produk))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .leftJoin(pesanan, eq(laporanKetidaksesuaian.id_pesanan, pesanan.id_pesanan))
        .where(eq(laporanKetidaksesuaian.id_laporan, inserted.id_laporan))
        .limit(1);

      const hydrated = await hydrateReports(rows);
      if (!hydrated[0]) throw new NotFoundError('Laporan gagal dimuat setelah dibuat.');
      return hydrated[0];
    },

    async listMyReports(idPelapor) {
      const rows = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          id_pelapor: laporanKetidaksesuaian.id_pelapor,
          id_produk: laporanKetidaksesuaian.id_produk,
          id_pesanan: laporanKetidaksesuaian.id_pesanan,
          id_penangan: laporanKetidaksesuaian.id_penangan,
          jenis_masalah: laporanKetidaksesuaian.jenis_masalah,
          deskripsi: laporanKetidaksesuaian.deskripsi,
          foto_bukti: laporanKetidaksesuaian.foto_bukti,
          status_laporan: laporanKetidaksesuaian.status_laporan,
          catatan_admin: laporanKetidaksesuaian.catatan_admin,
          dibuat_pada: laporanKetidaksesuaian.dibuat_pada,
          selesai_pada: laporanKetidaksesuaian.selesai_pada,
          produk_nama: produk.nama_produk,
          seller_nama_usaha: profilPenjual.nama_usaha,
          pesanan_kode: pesanan.kode_pesanan,
        })
        .from(laporanKetidaksesuaian)
        .innerJoin(produk, eq(laporanKetidaksesuaian.id_produk, produk.id_produk))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .leftJoin(pesanan, eq(laporanKetidaksesuaian.id_pesanan, pesanan.id_pesanan))
        .where(eq(laporanKetidaksesuaian.id_pelapor, idPelapor))
        .orderBy(desc(laporanKetidaksesuaian.dibuat_pada), desc(laporanKetidaksesuaian.id_laporan));

      return hydrateReports(rows);
    },

    async listAdminReports(query) {
      const whereClause =
        query.status === 'terbuka'
          ? inArray(laporanKetidaksesuaian.status_laporan, ['baru', 'diproses'])
          : query.status !== 'semua'
            ? eq(laporanKetidaksesuaian.status_laporan, query.status)
            : undefined;

      const rows = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          id_pelapor: laporanKetidaksesuaian.id_pelapor,
          id_produk: laporanKetidaksesuaian.id_produk,
          id_pesanan: laporanKetidaksesuaian.id_pesanan,
          id_penangan: laporanKetidaksesuaian.id_penangan,
          jenis_masalah: laporanKetidaksesuaian.jenis_masalah,
          deskripsi: laporanKetidaksesuaian.deskripsi,
          foto_bukti: laporanKetidaksesuaian.foto_bukti,
          status_laporan: laporanKetidaksesuaian.status_laporan,
          catatan_admin: laporanKetidaksesuaian.catatan_admin,
          dibuat_pada: laporanKetidaksesuaian.dibuat_pada,
          selesai_pada: laporanKetidaksesuaian.selesai_pada,
          pelapor_nama: pengguna.nama,
          pelapor_email: pengguna.email,
          produk_nama: produk.nama_produk,
          seller_nama_usaha: profilPenjual.nama_usaha,
          pesanan_kode: pesanan.kode_pesanan,
        })
        .from(laporanKetidaksesuaian)
        .innerJoin(pengguna, eq(laporanKetidaksesuaian.id_pelapor, pengguna.id_pengguna))
        .innerJoin(produk, eq(laporanKetidaksesuaian.id_produk, produk.id_produk))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .leftJoin(pesanan, eq(laporanKetidaksesuaian.id_pesanan, pesanan.id_pesanan))
        .where(whereClause)
        .orderBy(asc(laporanKetidaksesuaian.dibuat_pada), asc(laporanKetidaksesuaian.id_laporan));

      let list = await hydrateReports(rows, true);

      const kw = query.q.trim().toLowerCase();
      if (kw) {
        list = list.filter(
          (r) =>
            r.kode_laporan.toLowerCase().includes(kw) ||
            (r.produk?.nama_produk ?? '').toLowerCase().includes(kw) ||
            (r.pelapor?.nama ?? '').toLowerCase().includes(kw)
        );
      }

      return list;
    },

    async findReportMetaById(idLaporan) {
      const rows = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          id_pelapor: laporanKetidaksesuaian.id_pelapor,
          foto_bukti: laporanKetidaksesuaian.foto_bukti,
        })
        .from(laporanKetidaksesuaian)
        .where(eq(laporanKetidaksesuaian.id_laporan, idLaporan))
        .limit(1);

      return rows[0] ?? null;
    },

    async updateReportTransaction({ idLaporan, idPelapor, idAdmin, input }) {
      const isFinal = input.status_laporan === 'selesai' || input.status_laporan === 'ditolak';

      await db.transaction(async (tx) => {
        await tx
          .update(laporanKetidaksesuaian)
          .set({
            status_laporan: input.status_laporan,
            id_penangan: idAdmin,
            catatan_admin: input.catatan_admin,
            ...(isFinal ? { selesai_pada: new Date() } : {}),
          })
          .where(eq(laporanKetidaksesuaian.id_laporan, idLaporan));

        const kode = formatReportCode(idLaporan);
        await tx.insert(notifikasi).values({
          id_pengguna: idPelapor,
          jenis_notifikasi: 'laporan_diperbarui',
          judul: `Laporan ${kode} diperbarui`,
          isi: `Status laporan Anda berubah menjadi ${input.status_laporan}. Catatan admin: ${input.catatan_admin}`,
          id_referensi: idLaporan,
        });
      });

      const rows = await db
        .select({
          id_laporan: laporanKetidaksesuaian.id_laporan,
          id_pelapor: laporanKetidaksesuaian.id_pelapor,
          id_produk: laporanKetidaksesuaian.id_produk,
          id_pesanan: laporanKetidaksesuaian.id_pesanan,
          id_penangan: laporanKetidaksesuaian.id_penangan,
          jenis_masalah: laporanKetidaksesuaian.jenis_masalah,
          deskripsi: laporanKetidaksesuaian.deskripsi,
          foto_bukti: laporanKetidaksesuaian.foto_bukti,
          status_laporan: laporanKetidaksesuaian.status_laporan,
          catatan_admin: laporanKetidaksesuaian.catatan_admin,
          dibuat_pada: laporanKetidaksesuaian.dibuat_pada,
          selesai_pada: laporanKetidaksesuaian.selesai_pada,
          pelapor_nama: pengguna.nama,
          pelapor_email: pengguna.email,
          produk_nama: produk.nama_produk,
          seller_nama_usaha: profilPenjual.nama_usaha,
          pesanan_kode: pesanan.kode_pesanan,
        })
        .from(laporanKetidaksesuaian)
        .innerJoin(pengguna, eq(laporanKetidaksesuaian.id_pelapor, pengguna.id_pengguna))
        .innerJoin(produk, eq(laporanKetidaksesuaian.id_produk, produk.id_produk))
        .innerJoin(profilPenjual, eq(produk.id_penjual, profilPenjual.id_penjual))
        .leftJoin(pesanan, eq(laporanKetidaksesuaian.id_pesanan, pesanan.id_pesanan))
        .where(eq(laporanKetidaksesuaian.id_laporan, idLaporan))
        .limit(1);

      const hydrated = await hydrateReports(rows, true);
      if (!hydrated[0]) throw new NotFoundError('Laporan tidak ditemukan.');
      return hydrated[0];
    },
  };
}

export interface ReportService {
  createReport(
    user: AuthUser,
    input: CreateReportInput,
    evidenceFile: File | null
  ): Promise<ReportDto>;
  getMyReports(idPelapor: number): Promise<ReportDto[]>;
  getAdminReports(query: AdminReportsQuery): Promise<ReportDto[]>;
  updateReport(
    idLaporan: number,
    idAdmin: number,
    input: UpdateReportInput
  ): Promise<ReportDto>;
  getAuthorizedEvidencePath(user: AuthUser, idLaporan: number): Promise<{ absolutePath: string }>;
}

export function createReportService(
  repo: ReportRepository = createDrizzleReportRepository(),
  optimizer: ImageOptimizer = defaultImageOptimizer,
  evidenceStorage: ReportEvidenceStorage = defaultEvidenceStorage
): ReportService {
  return {
    async createReport(user, input, evidenceFile) {
      if (user.peran === 'admin') {
        throw new ForbiddenError('Akun admin tidak dapat membuat laporan pembeli.');
      }

      const prodValid = await repo.productExists(input.id_produk);
      if (!prodValid) {
        throw new ValidationError(
          { id_produk: ['Produk yang dilaporkan tidak ditemukan.'] },
          'Pilih produk yang valid untuk dilaporkan.'
        );
      }

      if (input.id_pesanan !== null) {
        const ownsOrder = await repo.orderBelongsToUser(input.id_pesanan, user.id_pengguna);
        if (!ownsOrder) {
          throw new ForbiddenError('Pesanan yang dikaitkan bukan milik akun Anda.');
        }
      }

      let fotoBuktiPath: string | null = null;
      if (evidenceFile instanceof File && evidenceFile.size > 0) {
        const optimized = await optimizer.optimizeProductPhoto(evidenceFile);
        const saved = await evidenceStorage.save(optimized.filename, optimized.buffer);
        fotoBuktiPath = saved.relativePath;
      }

      try {
        return await repo.createReport({
          idPelapor: user.id_pengguna,
          input,
          fotoBuktiPath,
        });
      } catch (err) {
        if (fotoBuktiPath) {
          await evidenceStorage.remove(fotoBuktiPath).catch(() => {});
        }
        throw err;
      }
    },

    getMyReports(idPelapor) {
      return repo.listMyReports(idPelapor);
    },

    getAdminReports(query) {
      return repo.listAdminReports(query);
    },

    async updateReport(idLaporan, idAdmin, input) {
      const meta = await repo.findReportMetaById(idLaporan);
      if (!meta) {
        throw new NotFoundError('Laporan tidak ditemukan.');
      }

      return repo.updateReportTransaction({
        idLaporan: meta.id_laporan,
        idPelapor: meta.id_pelapor,
        idAdmin,
        input,
      });
    },

    async getAuthorizedEvidencePath(user, idLaporan) {
      const meta = await repo.findReportMetaById(idLaporan);
      if (!meta || !meta.foto_bukti) {
        throw new NotFoundError('Foto bukti laporan tidak ditemukan.');
      }

      if (user.peran !== 'admin' && meta.id_pelapor !== user.id_pengguna) {
        throw new ForbiddenError(
          'Foto bukti laporan hanya dapat diakses oleh pelapor atau admin.'
        );
      }

      return {
        absolutePath: evidenceStorage.readAbsolutePath(meta.foto_bukti),
      };
    },
  };
}

export const reportService = createReportService();
