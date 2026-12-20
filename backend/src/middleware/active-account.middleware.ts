import { createMiddleware } from 'hono/factory';
import { ForbiddenError, UnauthorizedError } from '../lib/app-error';
import type { AppEnv } from '../types/hono';

export const requireActiveAccount = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get('user');
  if (!user) {
    throw new UnauthorizedError();
  }

  if (user.status_akun === 'ditangguhkan') {
    throw new ForbiddenError('Akun Anda sedang ditangguhkan. Silakan hubungi pengelola platform.');
  }

  await next();
});
