import { createMiddleware } from 'hono/factory';
import { ForbiddenError, UnauthorizedError } from '../lib/app-error';
import type { UserRole } from '../lib/enums';
import type { AppEnv } from '../types/hono';

export function requireRole(...allowedRoles: UserRole[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }

    if (!allowedRoles.includes(user.peran)) {
      throw new ForbiddenError('Peran akun Anda tidak diizinkan mengakses halaman atau tindakan ini.');
    }

    await next();
  });
}
