import { eq } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import { db } from '../db/client';
import { pengguna, personalAccessTokens, profilPenjual } from '../db/schema';
import { ForbiddenError, UnauthorizedError } from '../lib/app-error';
import type { AccountStatus, SellerVerificationStatus, UserRole } from '../lib/enums';
import { extractBearerToken, hashToken } from '../lib/token';
import type { AppEnv, AuthUser } from '../types/hono';

export interface ResolvedTokenSession {
  tokenId: number;
  expiresAt: Date | null;
  user: AuthUser;
}

export type TokenSessionResolver = (tokenHash: string) => Promise<ResolvedTokenSession | null>;

async function resolveSessionFromDatabase(tokenHash: string): Promise<ResolvedTokenSession | null> {
  const rows = await db
    .select({
      tokenId: personalAccessTokens.id_token,
      expiresAt: personalAccessTokens.kedaluwarsa_pada,
      id_pengguna: pengguna.id_pengguna,
      nama: pengguna.nama,
      email: pengguna.email,
      no_telepon: pengguna.no_telepon,
      kecamatan: pengguna.kecamatan,
      peran: pengguna.peran,
      status_akun: pengguna.status_akun,
      id_penjual: profilPenjual.id_penjual,
      nama_usaha: profilPenjual.nama_usaha,
      jenis_usaha: profilPenjual.jenis_usaha,
      penjual_kecamatan: profilPenjual.kecamatan,
      penjual_alamat: profilPenjual.alamat,
      latitude: profilPenjual.latitude,
      longitude: profilPenjual.longitude,
      status_verifikasi: profilPenjual.status_verifikasi,
    })
    .from(personalAccessTokens)
    .innerJoin(pengguna, eq(personalAccessTokens.id_pengguna, pengguna.id_pengguna))
    .leftJoin(profilPenjual, eq(pengguna.id_pengguna, profilPenjual.id_pengguna))
    .where(eq(personalAccessTokens.token_hash, tokenHash))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    tokenId: row.tokenId,
    expiresAt: row.expiresAt,
    user: {
      id_pengguna: row.id_pengguna,
      nama: row.nama,
      email: row.email,
      no_telepon: row.no_telepon,
      kecamatan: row.kecamatan,
      peran: row.peran as UserRole,
      status_akun: row.status_akun as AccountStatus,
      profil_penjual: row.id_penjual
        ? {
            id_penjual: row.id_penjual,
            nama_usaha: row.nama_usaha ?? '',
            jenis_usaha: row.jenis_usaha ?? '',
            kecamatan: row.penjual_kecamatan ?? '',
            alamat: row.penjual_alamat ?? '',
            latitude: row.latitude !== null ? Number(row.latitude) : null,
            longitude: row.longitude !== null ? Number(row.longitude) : null,
            status_verifikasi: (row.status_verifikasi ?? 'menunggu') as SellerVerificationStatus,
          }
        : null,
    },
  };
}

export function createAuthMiddleware(resolver: TokenSessionResolver = resolveSessionFromDatabase) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const plainToken = extractBearerToken(c.req.header('Authorization'));
    if (!plainToken) {
      throw new UnauthorizedError('Silakan masuk terlebih dahulu untuk mengakses fitur ini.');
    }

    const tokenHash = hashToken(plainToken);
    const session = await resolver(tokenHash);
    if (!session) {
      throw new UnauthorizedError('Token autentikasi tidak valid. Silakan masuk kembali.');
    }

    if (session.expiresAt && session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedError('Sesi Anda telah kedaluwarsa. Silakan masuk kembali.');
    }

    if (session.user.status_akun === 'ditangguhkan') {
      throw new ForbiddenError('Akun Anda sedang ditangguhkan. Silakan hubungi pengelola platform.');
    }

    c.set('user', session.user);
    c.set('tokenId', session.tokenId);
    c.set('tokenHash', tokenHash);

    await next();
  });
}

export const requireAuth = createAuthMiddleware();
