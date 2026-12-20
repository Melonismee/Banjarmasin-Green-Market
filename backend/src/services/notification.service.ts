import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { notifikasi } from '../db/schema';
import { buildPaginationMeta, type PaginationMeta } from '../lib/api-response';
import { NotFoundError } from '../lib/app-error';
import type { NotificationType } from '../lib/enums';

export interface NotificationDto {
  id_notifikasi: number;
  id_pengguna: number;
  jenis_notifikasi: NotificationType;
  judul: string;
  isi: string;
  id_referensi: number | null;
  dibaca_pada: string | null;
  dibuat_pada: string;
}

export interface NotificationListQuery {
  filter: 'semua' | 'belum_dibaca';
  page: number;
  per_page: number;
}

export interface NotificationRepository {
  listByUser(
    idPengguna: number,
    query: NotificationListQuery
  ): Promise<{
    items: NotificationDto[];
    total: number;
    totalSemua: number;
    unreadCount: number;
  }>;
  getUnreadCount(idPengguna: number): Promise<number>;
  markRead(idPengguna: number, idNotifikasi: number): Promise<NotificationDto | null>;
  markAllRead(idPengguna: number): Promise<number>;
}

function mapNotificationRow(row: {
  id_notifikasi: number;
  id_pengguna: number;
  jenis_notifikasi: string;
  judul: string;
  isi: string;
  id_referensi: number | null;
  dibaca_pada: Date | null;
  dibuat_pada: Date;
}): NotificationDto {
  return {
    id_notifikasi: row.id_notifikasi,
    id_pengguna: row.id_pengguna,
    jenis_notifikasi: row.jenis_notifikasi as NotificationType,
    judul: row.judul,
    isi: row.isi,
    id_referensi: row.id_referensi,
    dibaca_pada: row.dibaca_pada ? row.dibaca_pada.toISOString() : null,
    dibuat_pada: row.dibuat_pada.toISOString(),
  };
}

export function createDrizzleNotificationRepository(): NotificationRepository {
  return {
    async listByUser(idPengguna, query) {
      const [counts] = await db
        .select({
          total_semua: sql<number>`count(*)::int`,
          unread_count: sql<number>`count(*) filter (where ${notifikasi.dibaca_pada} is null)::int`,
        })
        .from(notifikasi)
        .where(eq(notifikasi.id_pengguna, idPengguna));

      const totalSemua = counts?.total_semua ?? 0;
      const unreadCount = counts?.unread_count ?? 0;
      const total = query.filter === 'belum_dibaca' ? unreadCount : totalSemua;

      const conditions = [eq(notifikasi.id_pengguna, idPengguna)];
      if (query.filter === 'belum_dibaca') {
        conditions.push(isNull(notifikasi.dibaca_pada));
      }

      const offset = (query.page - 1) * query.per_page;
      const rows = await db
        .select()
        .from(notifikasi)
        .where(and(...conditions))
        .orderBy(desc(notifikasi.dibuat_pada), desc(notifikasi.id_notifikasi))
        .limit(query.per_page)
        .offset(offset);

      return {
        items: rows.map(mapNotificationRow),
        total,
        totalSemua,
        unreadCount,
      };
    },

    async getUnreadCount(idPengguna) {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifikasi)
        .where(and(eq(notifikasi.id_pengguna, idPengguna), isNull(notifikasi.dibaca_pada)));

      return row?.count ?? 0;
    },

    async markRead(idPengguna, idNotifikasi) {
      const existing = await db
        .select()
        .from(notifikasi)
        .where(
          and(
            eq(notifikasi.id_notifikasi, idNotifikasi),
            eq(notifikasi.id_pengguna, idPengguna)
          )
        )
        .limit(1);

      const current = existing[0];
      if (!current) return null;

      if (current.dibaca_pada) {
        return mapNotificationRow(current);
      }

      const [updated] = await db
        .update(notifikasi)
        .set({ dibaca_pada: new Date() })
        .where(eq(notifikasi.id_notifikasi, idNotifikasi))
        .returning();

      return mapNotificationRow(updated);
    },

    async markAllRead(idPengguna) {
      const updated = await db
        .update(notifikasi)
        .set({ dibaca_pada: new Date() })
        .where(and(eq(notifikasi.id_pengguna, idPengguna), isNull(notifikasi.dibaca_pada)))
        .returning({ id_notifikasi: notifikasi.id_notifikasi });

      return updated.length;
    },
  };
}

export interface NotificationService {
  list(
    idPengguna: number,
    query: NotificationListQuery
  ): Promise<{
    items: NotificationDto[];
    meta: PaginationMeta & { total_semua: number; unread_count: number };
  }>;
  getUnreadCount(idPengguna: number): Promise<number>;
  markRead(idPengguna: number, idNotifikasi: number): Promise<NotificationDto>;
  markAllRead(idPengguna: number): Promise<void>;
}

export function createNotificationService(
  repo: NotificationRepository = createDrizzleNotificationRepository()
): NotificationService {
  return {
    async list(idPengguna, query) {
      const { items, total, totalSemua, unreadCount } = await repo.listByUser(idPengguna, query);
      return {
        items,
        meta: {
          ...buildPaginationMeta(query.page, query.per_page, total),
          total_semua: totalSemua,
          unread_count: unreadCount,
        },
      };
    },

    getUnreadCount(idPengguna) {
      return repo.getUnreadCount(idPengguna);
    },

    async markRead(idPengguna, idNotifikasi) {
      const updated = await repo.markRead(idPengguna, idNotifikasi);
      if (!updated) {
        throw new NotFoundError('Notifikasi tidak ditemukan.');
      }
      return updated;
    },

    async markAllRead(idPengguna) {
      await repo.markAllRead(idPengguna);
    },
  };
}

export const notificationService = createNotificationService();
