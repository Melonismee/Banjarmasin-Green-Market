import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { pengguna, personalAccessTokens, profilPenjual } from '../db/schema';
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../lib/app-error';
import type { AccountStatus, SellerVerificationStatus, UserRole } from '../lib/enums';
import { generateAccessToken } from '../lib/token';
import type { AuthSellerProfile, AuthUser } from '../types/hono';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../validators/auth.schema';

export interface PublicUserDto extends AuthUser {
  dibuat_pada: string;
}

export interface UserWithPasswordRecord {
  user: PublicUserDto;
  kata_sandi_hash: string;
}

export interface AuthSessionResult {
  token: string;
  user: PublicUserDto;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserWithPasswordRecord | null>;
  findById(idPengguna: number): Promise<UserWithPasswordRecord | null>;
  createUser(input: {
    nama: string;
    email: string;
    no_telepon: string | null;
    kecamatan: string | null;
    kata_sandi_hash: string;
  }): Promise<PublicUserDto>;
  updateUser(
    idPengguna: number,
    input: {
      nama: string;
      no_telepon: string | null;
      kecamatan: string | null;
      kata_sandi_hash?: string;
    }
  ): Promise<PublicUserDto | null>;
  createAccessToken(input: {
    id_pengguna: number;
    nama_token: string;
    token_hash: string;
    kedaluwarsa_pada: Date;
  }): Promise<{ id_token: number }>;
  revokeAccessToken(idToken: number): Promise<void>;
}

function mapSellerProfile(row: {
  id_penjual: number | null;
  nama_usaha: string | null;
  jenis_usaha: string | null;
  penjual_kecamatan: string | null;
  penjual_alamat: string | null;
  latitude: string | null;
  longitude: string | null;
  status_verifikasi: string | null;
}): AuthSellerProfile | null {
  if (!row.id_penjual) return null;

  return {
    id_penjual: row.id_penjual,
    nama_usaha: row.nama_usaha ?? '',
    jenis_usaha: row.jenis_usaha ?? '',
    kecamatan: row.penjual_kecamatan ?? '',
    alamat: row.penjual_alamat ?? '',
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    status_verifikasi: (row.status_verifikasi ?? 'menunggu') as SellerVerificationStatus,
  };
}

function mapPublicUserRow(row: {
  id_pengguna: number;
  nama: string;
  email: string;
  no_telepon: string | null;
  kecamatan: string | null;
  peran: string;
  status_akun: string;
  dibuat_pada: Date;
  id_penjual: number | null;
  nama_usaha: string | null;
  jenis_usaha: string | null;
  penjual_kecamatan: string | null;
  penjual_alamat: string | null;
  latitude: string | null;
  longitude: string | null;
  status_verifikasi: string | null;
}): PublicUserDto {
  return {
    id_pengguna: row.id_pengguna,
    nama: row.nama,
    email: row.email,
    no_telepon: row.no_telepon,
    kecamatan: row.kecamatan,
    peran: row.peran as UserRole,
    status_akun: row.status_akun as AccountStatus,
    dibuat_pada: row.dibuat_pada.toISOString(),
    profil_penjual: mapSellerProfile(row),
  };
}

const userWithSellerSelection = {
  id_pengguna: pengguna.id_pengguna,
  nama: pengguna.nama,
  email: pengguna.email,
  no_telepon: pengguna.no_telepon,
  kecamatan: pengguna.kecamatan,
  kata_sandi_hash: pengguna.kata_sandi_hash,
  peran: pengguna.peran,
  status_akun: pengguna.status_akun,
  dibuat_pada: pengguna.dibuat_pada,
  id_penjual: profilPenjual.id_penjual,
  nama_usaha: profilPenjual.nama_usaha,
  jenis_usaha: profilPenjual.jenis_usaha,
  penjual_kecamatan: profilPenjual.kecamatan,
  penjual_alamat: profilPenjual.alamat,
  latitude: profilPenjual.latitude,
  longitude: profilPenjual.longitude,
  status_verifikasi: profilPenjual.status_verifikasi,
};

export function createDrizzleAuthRepository(): AuthRepository {
  return {
    async findByEmail(email) {
      const rows = await db
        .select(userWithSellerSelection)
        .from(pengguna)
        .leftJoin(profilPenjual, eq(pengguna.id_pengguna, profilPenjual.id_pengguna))
        .where(eq(pengguna.email, email))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      return {
        user: mapPublicUserRow(row),
        kata_sandi_hash: row.kata_sandi_hash,
      };
    },

    async findById(idPengguna) {
      const rows = await db
        .select(userWithSellerSelection)
        .from(pengguna)
        .leftJoin(profilPenjual, eq(pengguna.id_pengguna, profilPenjual.id_pengguna))
        .where(eq(pengguna.id_pengguna, idPengguna))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      return {
        user: mapPublicUserRow(row),
        kata_sandi_hash: row.kata_sandi_hash,
      };
    },

    async createUser(input) {
      const [created] = await db
        .insert(pengguna)
        .values({
          nama: input.nama,
          email: input.email,
          no_telepon: input.no_telepon,
          kecamatan: input.kecamatan,
          kata_sandi_hash: input.kata_sandi_hash,
          peran: 'pembeli',
          status_akun: 'aktif',
        })
        .returning({
          id_pengguna: pengguna.id_pengguna,
          nama: pengguna.nama,
          email: pengguna.email,
          no_telepon: pengguna.no_telepon,
          kecamatan: pengguna.kecamatan,
          peran: pengguna.peran,
          status_akun: pengguna.status_akun,
          dibuat_pada: pengguna.dibuat_pada,
        });

      return {
        id_pengguna: created.id_pengguna,
        nama: created.nama,
        email: created.email,
        no_telepon: created.no_telepon,
        kecamatan: created.kecamatan,
        peran: created.peran as UserRole,
        status_akun: created.status_akun as AccountStatus,
        dibuat_pada: created.dibuat_pada.toISOString(),
        profil_penjual: null,
      };
    },

    async updateUser(idPengguna, input) {
      const updatePayload: {
        nama: string;
        no_telepon: string | null;
        kecamatan: string | null;
        kata_sandi_hash?: string;
      } = {
        nama: input.nama,
        no_telepon: input.no_telepon,
        kecamatan: input.kecamatan,
      };

      if (input.kata_sandi_hash) {
        updatePayload.kata_sandi_hash = input.kata_sandi_hash;
      }

      const [updated] = await db
        .update(pengguna)
        .set(updatePayload)
        .where(eq(pengguna.id_pengguna, idPengguna))
        .returning({ id_pengguna: pengguna.id_pengguna });

      if (!updated) return null;

      const fresh = await this.findById(updated.id_pengguna);
      return fresh?.user ?? null;
    },

    async createAccessToken(input) {
      const [created] = await db
        .insert(personalAccessTokens)
        .values({
          id_pengguna: input.id_pengguna,
          nama_token: input.nama_token,
          token_hash: input.token_hash,
          kedaluwarsa_pada: input.kedaluwarsa_pada,
        })
        .returning({ id_token: personalAccessTokens.id_token });

      return created;
    },

    async revokeAccessToken(idToken) {
      await db.delete(personalAccessTokens).where(eq(personalAccessTokens.id_token, idToken));
    },
  };
}

export interface AuthService {
  register(input: RegisterInput): Promise<AuthSessionResult>;
  login(input: LoginInput): Promise<AuthSessionResult>;
  logout(tokenId: number): Promise<void>;
  getMe(idPengguna: number): Promise<PublicUserDto>;
  updateProfile(idPengguna: number, input: UpdateProfileInput): Promise<PublicUserDto>;
}

export function createAuthService(repo: AuthRepository = createDrizzleAuthRepository()): AuthService {
  return {
    async register(input) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await repo.findByEmail(normalizedEmail);
      if (existing) {
        throw new ValidationError(
          { email: ['Alamat email ini sudah digunakan.'] },
          'Email sudah terdaftar. Silakan masuk dengan akun Anda.'
        );
      }

      const passwordHash = await Bun.password.hash(input.kata_sandi, {
        algorithm: 'bcrypt',
        cost: 10,
      });

      const user = await repo.createUser({
        nama: input.nama.trim(),
        email: normalizedEmail,
        no_telepon: input.no_telepon ?? null,
        kecamatan: input.kecamatan ?? null,
        kata_sandi_hash: passwordHash,
      });

      const token = generateAccessToken();
      await repo.createAccessToken({
        id_pengguna: user.id_pengguna,
        nama_token: 'web',
        token_hash: token.tokenHash,
        kedaluwarsa_pada: token.expiresAt,
      });

      return { token: token.plainToken, user };
    },

    async login(input) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const record = await repo.findByEmail(normalizedEmail);

      if (!record) {
        throw new UnauthorizedError('Email atau kata sandi tidak sesuai.');
      }

      const passwordOk = await Bun.password.verify(input.kata_sandi, record.kata_sandi_hash);
      if (!passwordOk) {
        throw new UnauthorizedError('Email atau kata sandi tidak sesuai.');
      }

      if (record.user.status_akun === 'ditangguhkan') {
        throw new ForbiddenError('Akun Anda sedang ditangguhkan oleh pengelola platform.');
      }

      const token = generateAccessToken();
      await repo.createAccessToken({
        id_pengguna: record.user.id_pengguna,
        nama_token: 'web',
        token_hash: token.tokenHash,
        kedaluwarsa_pada: token.expiresAt,
      });

      return { token: token.plainToken, user: record.user };
    },

    async logout(tokenId) {
      await repo.revokeAccessToken(tokenId);
    },

    async getMe(idPengguna) {
      const record = await repo.findById(idPengguna);
      if (!record) {
        throw new NotFoundError('Pengguna tidak ditemukan.');
      }
      return record.user;
    },

    async updateProfile(idPengguna, input) {
      const existing = await repo.findById(idPengguna);
      if (!existing) {
        throw new NotFoundError('Pengguna tidak ditemukan.');
      }

      let nextPasswordHash: string | undefined;
      const newPassword = input.kata_sandi_baru ?? '';

      if (newPassword.length > 0) {
        const oldPassword = input.kata_sandi_lama ?? '';
        const oldValid = await Bun.password.verify(oldPassword, existing.kata_sandi_hash);
        if (!oldValid) {
          throw new ValidationError(
            { kata_sandi_lama: ['Kata sandi lama tidak sesuai.'] },
            'Perubahan profil gagal. Periksa kembali kata sandi lama Anda.'
          );
        }

        nextPasswordHash = await Bun.password.hash(newPassword, {
          algorithm: 'bcrypt',
          cost: 10,
        });
      }

      const updated = await repo.updateUser(idPengguna, {
        nama: input.nama.trim(),
        no_telepon: input.no_telepon ?? null,
        kecamatan: input.kecamatan ?? null,
        kata_sandi_hash: nextPasswordHash,
      });

      if (!updated) {
        throw new NotFoundError('Pengguna tidak ditemukan.');
      }

      return updated;
    },
  };
}

export const authService = createAuthService();
