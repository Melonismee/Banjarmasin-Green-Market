import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { authService as defaultAuthService, type AuthService } from '../services/auth.service';
import type { AppEnv } from '../types/hono';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.schema';

async function readJsonSafely(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ValidationError(
      { body: ['Format data JSON tidak valid.'] },
      'Format data yang dikirim tidak valid.'
    );
  }
}

export interface AuthRoutesDeps {
  authService?: AuthService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createAuthRoutes(deps: AuthRoutesDeps = {}) {
  const service = deps.authService ?? defaultAuthService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  // POST /api/v1/auth/register
  router.post('/auth/register', async (c) => {
    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(registerSchema, body);
    const result = await service.register(input);
    return createdResponse(c, result, 'Akun berhasil dibuat.');
  });

  // POST /api/v1/auth/login
  router.post('/auth/login', async (c) => {
    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(loginSchema, body);
    const result = await service.login(input);
    return okResponse(c, result, 'Login berhasil.');
  });

  // POST /api/v1/auth/logout
  router.post('/auth/logout', authMw, async (c) => {
    const tokenId = c.get('tokenId');
    if (tokenId === undefined) {
      throw new UnauthorizedError();
    }
    await service.logout(tokenId);
    return okResponse(c, null, 'Berhasil keluar dari akun.');
  });

  // GET /api/v1/auth/me
  router.get('/auth/me', authMw, async (c) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }
    const profile = await service.getMe(user.id_pengguna);
    return okResponse(c, profile, 'Profil pengguna berhasil diambil.');
  });

  // PUT /api/v1/profile
  router.put('/profile', authMw, async (c) => {
    const user = c.get('user');
    if (!user) {
      throw new UnauthorizedError();
    }
    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(updateProfileSchema, body);
    const updated = await service.updateProfile(user.id_pengguna, input);
    return okResponse(c, updated, 'Profil berhasil diperbarui.');
  });

  return router;
}
