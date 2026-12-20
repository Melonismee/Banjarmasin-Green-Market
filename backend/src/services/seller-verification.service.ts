import { desc, eq } from 'drizzle-orm';
import { resolve } from 'node:path';
import { env } from '../config/env';
import { db } from '../db/client';
import { pengguna, profilPenjual, verifikasiPenjual } from '../db/schema';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../lib/app-error';
import type {
  AccountStatus,
  BusinessType,
  SellerVerificationStatus,
  UserRole,
  VerificationDecisionStatus,
} from '../lib/enums';
import {
  ALLOWED_DOC_MIME_TYPES,
  buildStoredFilename,
  deleteStoredFile,
  MAX_UPLOAD_BYTES,
  resolveSafePath,
  savePrivateFile,
} from '../lib/storage';
import type { AuthUser } from '../types/hono';
import type { SellerVerificationSubmitInput } from '../validators/seller.schema';

export interface SellerProfileDto {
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
}

export interface VerificationRecordDto {
  id_verifikasi: number;
  id_penjual: number;
  id_admin: number | null;
  dokumen_identitas: string;
  status: VerificationDecisionStatus;
  catatan: string | null;
  diajukan_pada: string;
  diputuskan_pada: string | null;
}

export interface VerificationStatusResult {
  status_verifikasi: SellerVerificationStatus | 'belum_diajukan';
  profil_penjual: SellerProfileDto | null;
  pengajuan_terakhir: VerificationRecordDto | null;
  riwayat_verifikasi: VerificationRecordDto[];
}

export interface VerificationSubmitResult {
  user: AuthUser & { dibuat_pada: string };
  profil_penjual: SellerProfileDto;
  verifikasi: VerificationRecordDto;
}

export interface VerificationDocumentMeta {
  id_verifikasi: number;
  id_penjual: number;
  owner_id_pengguna: number;
  dokumen_identitas: string;
}

export interface SellerVerificationRepository {
  findSellerProfileByUserId(idPengguna: number): Promise<SellerProfileDto | null>;
  listVerificationsBySellerId(idPenjual: number): Promise<VerificationRecordDto[]>;
  submitVerificationTransaction(params: {
    idPengguna: number;
    existingSellerId: number | null;
    promoteRoleToSeller: boolean;
    input: SellerVerificationSubmitInput;
    dokumenIdentitasPath: string;
  }): Promise<VerificationSubmitResult>;
  findVerificationDocumentById(idVerifikasi: number): Promise<VerificationDocumentMeta | null>;
}

export interface VerificationFileStorage {
  save(filename: string, content: Uint8Array | ArrayBuffer): Promise<{ relativePath: string }>;
  remove(relativePath: string): Promise<void>;
  readAbsolutePath(relativePath: string): string;
}

const defaultFileStorage: VerificationFileStorage = {
  async save(filename, content) {
    const saved = await savePrivateFile('verifications', filename, content);
    return { relativePath: saved.relativePath };
  },
  async remove(relativePath) {
    await deleteStoredFile('private', relativePath);
  },
  readAbsolutePath(relativePath) {
    return resolveSafePath(resolve(env.STORAGE_PRIVATE_DIR), relativePath);
  },
};

function mapSellerProfileRow(row: {
  id_penjual: number;
  id_pengguna: number;
  nama_usaha: string;
  jenis_usaha: string;
  deskripsi_usaha: string | null;
  alamat: string;
  kecamatan: string;
  latitude: string | null;
  longitude: string | null;
  status_verifikasi: string;
}): SellerProfileDto {
  return {
    id_penjual: row.id_penjual,
    id_pengguna: row.id_pengguna,
    nama_usaha: row.nama_usaha,
    jenis_usaha: row.jenis_usaha as BusinessType,
    deskripsi_usaha: row.deskripsi_usaha,
    alamat: row.alamat,
    kecamatan: row.kecamatan,
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    status_verifikasi: row.status_verifikasi as SellerVerificationStatus,
  };
}

function mapVerificationRow(row: {
  id_verifikasi: number;
  id_penjual: number;
  id_admin: number | null;
  dokumen_identitas: string;
  status: string;
  catatan: string | null;
  diajukan_pada: Date;
  diputuskan_pada: Date | null;
}): VerificationRecordDto {
  return {
    id_verifikasi: row.id_verifikasi,
    id_penjual: row.id_penjual,
    id_admin: row.id_admin,
    dokumen_identitas: row.dokumen_identitas,
    status: row.status as VerificationDecisionStatus,
    catatan: row.catatan,
    diajukan_pada: row.diajukan_pada.toISOString(),
    diputuskan_pada: row.diputuskan_pada ? row.diputuskan_pada.toISOString() : null,
  };
}

export function createDrizzleSellerVerificationRepository(): SellerVerificationRepository {
  return {
    async findSellerProfileByUserId(idPengguna) {
      const rows = await db
        .select()
        .from(profilPenjual)
        .where(eq(profilPenjual.id_pengguna, idPengguna))
        .limit(1);

      return rows[0] ? mapSellerProfileRow(rows[0]) : null;
    },

    async listVerificationsBySellerId(idPenjual) {
      const rows = await db
        .select()
        .from(verifikasiPenjual)
        .where(eq(verifikasiPenjual.id_penjual, idPenjual))
        .orderBy(desc(verifikasiPenjual.diajukan_pada), desc(verifikasiPenjual.id_verifikasi));

      return rows.map(mapVerificationRow);
    },

    async submitVerificationTransaction({
      idPengguna,
      existingSellerId,
      promoteRoleToSeller,
      input,
      dokumenIdentitasPath,
    }) {
      return db.transaction(async (tx) => {
        const latValue = input.latitude !== null ? input.latitude.toFixed(7) : null;
        const lngValue = input.longitude !== null ? input.longitude.toFixed(7) : null;

        let savedSeller: SellerProfileDto;

        if (existingSellerId === null) {
          const [insertedSeller] = await tx
            .insert(profilPenjual)
            .values({
              id_pengguna: idPengguna,
              nama_usaha: input.nama_usaha,
              jenis_usaha: input.jenis_usaha,
              deskripsi_usaha: input.deskripsi_usaha,
              alamat: input.alamat,
              kecamatan: input.kecamatan,
              latitude: latValue,
              longitude: lngValue,
              status_verifikasi: 'menunggu',
            })
            .returning();

          savedSeller = mapSellerProfileRow(insertedSeller);
        } else {
          const [updatedSeller] = await tx
            .update(profilPenjual)
            .set({
              nama_usaha: input.nama_usaha,
              jenis_usaha: input.jenis_usaha,
              deskripsi_usaha: input.deskripsi_usaha,
              alamat: input.alamat,
              kecamatan: input.kecamatan,
              latitude: latValue,
              longitude: lngValue,
              status_verifikasi: 'menunggu',
            })
            .where(eq(profilPenjual.id_penjual, existingSellerId))
            .returning();

          savedSeller = mapSellerProfileRow(updatedSeller);
        }

        if (promoteRoleToSeller) {
          await tx
            .update(pengguna)
            .set({ peran: 'penjual' })
            .where(eq(pengguna.id_pengguna, idPengguna));
        }

        const [insertedVerif] = await tx
          .insert(verifikasiPenjual)
          .values({
            id_penjual: savedSeller.id_penjual,
            id_admin: null,
            dokumen_identitas: dokumenIdentitasPath,
            status: 'menunggu',
            catatan: null,
          })
          .returning();

        const [userRow] = await tx
          .select({
            id_pengguna: pengguna.id_pengguna,
            nama: pengguna.nama,
            email: pengguna.email,
            no_telepon: pengguna.no_telepon,
            kecamatan: pengguna.kecamatan,
            peran: pengguna.peran,
            status_akun: pengguna.status_akun,
            dibuat_pada: pengguna.dibuat_pada,
          })
          .from(pengguna)
          .where(eq(pengguna.id_pengguna, idPengguna))
          .limit(1);

        if (!userRow) {
          throw new NotFoundError('Pengguna tidak ditemukan.');
        }

        return {
          user: {
            id_pengguna: userRow.id_pengguna,
            nama: userRow.nama,
            email: userRow.email,
            no_telepon: userRow.no_telepon,
            kecamatan: userRow.kecamatan,
            peran: userRow.peran as UserRole,
            status_akun: userRow.status_akun as AccountStatus,
            dibuat_pada: userRow.dibuat_pada.toISOString(),
            profil_penjual: {
              id_penjual: savedSeller.id_penjual,
              nama_usaha: savedSeller.nama_usaha,
              jenis_usaha: savedSeller.jenis_usaha,
              kecamatan: savedSeller.kecamatan,
              alamat: savedSeller.alamat,
              latitude: savedSeller.latitude,
              longitude: savedSeller.longitude,
              status_verifikasi: savedSeller.status_verifikasi,
            },
          },
          profil_penjual: savedSeller,
          verifikasi: mapVerificationRow(insertedVerif),
        };
      });
    },

    async findVerificationDocumentById(idVerifikasi) {
      const rows = await db
        .select({
          id_verifikasi: verifikasiPenjual.id_verifikasi,
          id_penjual: verifikasiPenjual.id_penjual,
          owner_id_pengguna: profilPenjual.id_pengguna,
          dokumen_identitas: verifikasiPenjual.dokumen_identitas,
        })
        .from(verifikasiPenjual)
        .innerJoin(profilPenjual, eq(verifikasiPenjual.id_penjual, profilPenjual.id_penjual))
        .where(eq(verifikasiPenjual.id_verifikasi, idVerifikasi))
        .limit(1);

      return rows[0] ?? null;
    },
  };
}

export interface SellerVerificationService {
  getStatus(idPengguna: number): Promise<VerificationStatusResult>;
  submit(
    user: AuthUser,
    input: SellerVerificationSubmitInput,
    documentFile: File | null
  ): Promise<VerificationSubmitResult>;
  getAuthorizedDocumentPath(
    user: AuthUser,
    idVerifikasi: number
  ): Promise<{ absolutePath: string; relativePath: string }>;
}

export function createSellerVerificationService(
  repo: SellerVerificationRepository = createDrizzleSellerVerificationRepository(),
  fileStorage: VerificationFileStorage = defaultFileStorage
): SellerVerificationService {
  return {
    async getStatus(idPengguna) {
      const profil = await repo.findSellerProfileByUserId(idPengguna);
      if (!profil) {
        return {
          status_verifikasi: 'belum_diajukan',
          profil_penjual: null,
          pengajuan_terakhir: null,
          riwayat_verifikasi: [],
        };
      }

      const riwayat = await repo.listVerificationsBySellerId(profil.id_penjual);
      return {
        status_verifikasi: profil.status_verifikasi,
        profil_penjual: profil,
        pengajuan_terakhir: riwayat[0] ?? null,
        riwayat_verifikasi: riwayat,
      };
    },

    async submit(user, input, documentFile) {
      const existingProfile = await repo.findSellerProfileByUserId(user.id_pengguna);

      if (existingProfile?.status_verifikasi === 'terverifikasi') {
        throw new ConflictError('Akun penjual Anda sudah berstatus terverifikasi.');
      }

      if (existingProfile?.status_verifikasi === 'menunggu') {
        throw new ConflictError(
          'Pengajuan verifikasi sebelumnya masih menunggu pemeriksaan admin.'
        );
      }

      if (!(documentFile instanceof File)) {
        throw new ValidationError(
          { dokumen_identitas: ['Dokumen identitas mitra wajib diunggah.'] },
          'Unggah dokumen identitas mitra terlebih dahulu.'
        );
      }

      if (!ALLOWED_DOC_MIME_TYPES.includes(documentFile.type as (typeof ALLOWED_DOC_MIME_TYPES)[number])) {
        throw new ValidationError(
          { dokumen_identitas: ['Format dokumen harus JPG, PNG, atau PDF.'] },
          'Format dokumen identitas tidak didukung.'
        );
      }

      if (documentFile.size <= 0) {
        throw new ValidationError(
          { dokumen_identitas: ['Berkas dokumen identitas tidak boleh kosong.'] },
          'Berkas dokumen identitas tidak valid.'
        );
      }

      if (documentFile.size > MAX_UPLOAD_BYTES) {
        throw new ValidationError(
          { dokumen_identitas: ['Ukuran dokumen maksimal 5 MB.'] },
          'Ukuran dokumen identitas melebihi batas maksimal 5 MB.'
        );
      }

      const filename = buildStoredFilename(documentFile.type, documentFile.name);
      const buffer = await documentFile.arrayBuffer();
      const savedFile = await fileStorage.save(filename, buffer);

      try {
        return await repo.submitVerificationTransaction({
          idPengguna: user.id_pengguna,
          existingSellerId: existingProfile?.id_penjual ?? null,
          promoteRoleToSeller: user.peran === 'pembeli',
          input,
          dokumenIdentitasPath: savedFile.relativePath,
        });
      } catch (err) {
        // Bersihkan berkas privat jika transaksi database gagal
        await fileStorage.remove(savedFile.relativePath).catch(() => {});
        throw err;
      }
    },

    async getAuthorizedDocumentPath(user, idVerifikasi) {
      const meta = await repo.findVerificationDocumentById(idVerifikasi);
      if (!meta) {
        throw new NotFoundError('Dokumen verifikasi tidak ditemukan.');
      }

      const isAdmin = user.peran === 'admin';
      const isOwner = meta.owner_id_pengguna === user.id_pengguna;

      if (!isAdmin && !isOwner) {
        throw new ForbiddenError(
          'Dokumen identitas bersifat rahasia dan hanya dapat diakses oleh pemilik akun atau admin.'
        );
      }

      return {
        absolutePath: fileStorage.readAbsolutePath(meta.dokumen_identitas),
        relativePath: meta.dokumen_identitas,
      };
    },
  };
}

export const sellerVerificationService = createSellerVerificationService();
