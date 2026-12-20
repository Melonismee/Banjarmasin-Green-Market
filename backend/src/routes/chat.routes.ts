import { Hono, type MiddlewareHandler } from 'hono';
import { createdResponse, okResponse } from '../lib/api-response';
import { NotFoundError, UnauthorizedError, ValidationError } from '../lib/app-error';
import { parseWithIndonesianErrors } from '../lib/validation';
import { requireAuth } from '../middleware/auth.middleware';
import { chatService as defaultChatService, type ChatService } from '../services/chat.service';
import type { AppEnv } from '../types/hono';
import {
  messagesQuerySchema,
  sendMessageSchema,
  startConversationSchema,
} from '../validators/chat.schema';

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

export interface ChatRoutesDeps {
  service?: ChatService;
  authMiddleware?: MiddlewareHandler<AppEnv>;
}

export function createChatRoutes(deps: ChatRoutesDeps = {}) {
  const service = deps.service ?? defaultChatService;
  const authMw = deps.authMiddleware ?? requireAuth;

  const router = new Hono<AppEnv>();

  router.use('/conversations', authMw);
  router.use('/conversations/*', authMw);

  // GET /api/v1/conversations
  router.get('/conversations', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const list = await service.listConversations(user, c.req.query('q') || '');
    return okResponse(c, list, 'Daftar percakapan berhasil dimuat.');
  });

  // POST /api/v1/conversations
  router.post('/conversations', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(startConversationSchema, body);
    const { conversation, created } = await service.startConversation(user, input);

    if (created) {
      return createdResponse(c, conversation, 'Percakapan baru berhasil dimulai.');
    }
    return okResponse(c, conversation, 'Percakapan ditemukan.');
  });

  // GET /api/v1/conversations/:id/messages
  router.get('/conversations/:id/messages', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Percakapan tidak ditemukan.');
    }

    const query = parseWithIndonesianErrors(messagesQuerySchema, {
      after_id: c.req.query('after_id') || undefined,
    });

    const data = await service.getMessages(user, id, query.after_id);
    return okResponse(c, data, 'Pesan berhasil dimuat.');
  });

  // POST /api/v1/conversations/:id/messages
  router.post('/conversations/:id/messages', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Percakapan tidak ditemukan.');
    }

    const body = await readJsonSafely(c.req.raw);
    const input = parseWithIndonesianErrors(sendMessageSchema, body);
    const msg = await service.sendMessage(user, id, input.isi_pesan);
    return createdResponse(c, msg, 'Pesan terkirim.');
  });

  // PATCH /api/v1/conversations/:id/read
  router.patch('/conversations/:id/read', async (c) => {
    const user = c.get('user');
    if (!user) throw new UnauthorizedError();

    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundError('Percakapan tidak ditemukan.');
    }

    await service.markAsRead(user, id);
    return okResponse(c, null, 'Pesan ditandai sudah dibaca.');
  });

  return router;
}
