import { createMiddleware } from 'hono/factory';
import { ForbiddenError, UnauthorizedError } from '../lib/app-error';
import type { AppEnv } from '../types/hono';

export const requireVerifiedSeller = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get('user');
  if (!user) {
    throw new UnauthorizedError();
  }

  if (user.peran !== 'penjual' || !user.profil_penjual) {
    throw new ForbiddenError('Fitur ini hanya dapat diakses oleh mitra penjual terdaftar.');
  }

  if (user.profil_penjual.status_verifikasi !== 'terverifikasi') {
    throw new ForbiddenError(
      'Akun penjual Anda belum terverifikasi. Lengkapi dan tunggu persetujuan admin terlebih dahulu.'
    );
  }

  await next();
});
