import { and, asc, desc, eq, gt, inArray, isNull, ne, or } from 'drizzle-orm';
import { db } from '../db/client';
import {
  fotoProduk,
  notifikasi,
  pengguna,
  percakapan,
  pesan,
  produk,
  profilPenjual,
} from '../db/schema';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/app-error';
import type { ProductPublishStatus } from '../lib/enums';
import type { AuthUser } from '../types/hono';
import { toPublicPhotoUrl } from './product.service';

export interface ConversationDto {
  id_percakapan: number;
  id_pembeli: number;
  id_penjual: number;
  id_produk: number | null;
  dibuat_pada: string;
  terakhir_aktif: string;
  jumlah_belum_dibaca: number;
  peran_saya: 'pembeli' | 'penjual';
  lawan_bicara: {
    id_pengguna: number | null;
    id_penjual: number | null;
    nama: string;
    sub_label: string;
    peran: 'pembeli' | 'penjual';
    terverifikasi: boolean;
  };
  pesan_terakhir: {
    id_pesan: number;
    id_pengirim: number;
    isi_pesan: string;
    dikirim_pada: string;
    dibaca_pada: string | null;
  } | null;
  produk: {
    id_produk: number;
    nama_produk: string;
    harga: number;
    satuan: string;
    stok: number;
    status_tayang: ProductPublishStatus;
    foto_utama: string;
  } | null;
}

export interface ChatMessageDto {
  id_pesan: number;
  id_percakapan: number;
  id_pengirim: number;
  isi_pesan: string;
  dikirim_pada: string;
  dibaca_pada: string | null;
  nama_pengirim: string;
  dari_saya: boolean;
}

export interface ConversationRecordMeta {
  id_percakapan: number;
  id_pembeli: number;
  id_penjual: number;
  id_produk: number | null;
  seller_owner_id_pengguna: number;
  buyer_nama: string;
  seller_nama_usaha: string;
}

export interface ChatRepository {
  findSellerById(idPenjual: number): Promise<{ id_penjual: number; id_pengguna: number } | null>;
  productExists(idProduk: number): Promise<boolean>;
  listConversationsForUser(user: AuthUser): Promise<ConversationDto[]>;
  findConversationMetaById(idPercakapan: number): Promise<ConversationRecordMeta | null>;
  findConversationByParticipants(
    idPembeli: number,
    idPenjual: number
  ): Promise<{ id_percakapan: number; id_produk: number | null } | null>;
  createConversation(params: {
    idPembeli: number;
    idPenjual: number;
    idProduk: number | null;
  }): Promise<number>;
  updateConversationProduct(idPercakapan: number, idProduk: number): Promise<void>;
  getHydratedConversationById(idPercakapan: number, user: AuthUser): Promise<ConversationDto | null>;
  listMessages(
    idPercakapan: number,
    currentUserId: number,
    afterId?: number
  ): Promise<ChatMessageDto[]>;
  createMessageTransaction(params: {
    idPercakapan: number;
    senderId: number;
    senderName: string;
    recipientId: number;
    isiPesan: string;
  }): Promise<ChatMessageDto>;
  markMessagesRead(idPercakapan: number, currentUserId: number): Promise<void>;
}

async function hydrateConversations(
  convRows: Array<{
    id_percakapan: number;
    id_pembeli: number;
    id_penjual: number;
    id_produk: number | null;
    dibuat_pada: Date;
    buyer_nama: string;
    buyer_kecamatan: string | null;
    seller_owner_id: number;
    seller_nama_usaha: string;
    seller_kecamatan: string;
    seller_status_verifikasi: string;
    produk_id: number | null;
    produk_nama: string | null;
    produk_harga: string | null;
    produk_satuan: string | null;
    produk_stok: string | null;
    produk_status: string | null;
  }>,
  user: AuthUser
): Promise<ConversationDto[]> {
  if (convRows.length === 0) return [];

  const convIds = convRows.map((c) => c.id_percakapan);
  const productIds = [
    ...new Set(convRows.map((c) => c.produk_id).filter((id): id is number => id !== null)),
  ];

  const [msgRows, fotoRows] = await Promise.all([
    db
      .select({
        id_pesan: pesan.id_pesan,
        id_percakapan: pesan.id_percakapan,
        id_pengirim: pesan.id_pengirim,
        isi_pesan: pesan.isi_pesan,
        dikirim_pada: pesan.dikirim_pada,
        dibaca_pada: pesan.dibaca_pada,
      })
      .from(pesan)
      .where(inArray(pesan.id_percakapan, convIds))
      .orderBy(asc(pesan.dikirim_pada), asc(pesan.id_pesan)),
    productIds.length > 0
      ? db
          .select({
            id_produk: fotoProduk.id_produk,
            url_foto: fotoProduk.url_foto,
            foto_utama: fotoProduk.foto_utama,
          })
          .from(fotoProduk)
          .where(inArray(fotoProduk.id_produk, productIds))
          .orderBy(desc(fotoProduk.foto_utama), asc(fotoProduk.urutan))
      : Promise.resolve([]),
  ]);

  const msgByConv = new Map<number, typeof msgRows>();
  for (const m of msgRows) {
    const arr = msgByConv.get(m.id_percakapan) ?? [];
    arr.push(m);
    msgByConv.set(m.id_percakapan, arr);
  }

  const mainPhotoByProduct = new Map<number, string>();
  for (const f of fotoRows) {
    if (!mainPhotoByProduct.has(f.id_produk)) {
      mainPhotoByProduct.set(f.id_produk, toPublicPhotoUrl(f.url_foto));
    }
  }

  return convRows.map((c) => {
    const messages = msgByConv.get(c.id_percakapan) ?? [];
    const last = messages[messages.length - 1] ?? null;
    const unread = messages.filter(
      (m) => m.id_pengirim !== user.id_pengguna && m.dibaca_pada === null
    ).length;
    const isBuyer = c.id_pembeli === user.id_pengguna;

    return {
      id_percakapan: c.id_percakapan,
      id_pembeli: c.id_pembeli,
      id_penjual: c.id_penjual,
      id_produk: c.id_produk,
      dibuat_pada: c.dibuat_pada.toISOString(),
      terakhir_aktif: last ? last.dikirim_pada.toISOString() : c.dibuat_pada.toISOString(),
      jumlah_belum_dibaca: unread,
      peran_saya: isBuyer ? 'pembeli' : 'penjual',
      lawan_bicara: isBuyer
        ? {
            id_pengguna: c.seller_owner_id,
            id_penjual: c.id_penjual,
            nama: c.seller_nama_usaha,
            sub_label: c.seller_kecamatan,
            peran: 'penjual',
            terverifikasi: c.seller_status_verifikasi === 'terverifikasi',
          }
        : {
            id_pengguna: c.id_pembeli,
            id_penjual: null,
            nama: c.buyer_nama,
            sub_label: c.buyer_kecamatan ?? 'Pembeli Banjarmasin',
            peran: 'pembeli',
            terverifikasi: false,
          },
      pesan_terakhir: last
        ? {
            id_pesan: last.id_pesan,
            id_pengirim: last.id_pengirim,
            isi_pesan: last.isi_pesan,
            dikirim_pada: last.dikirim_pada.toISOString(),
            dibaca_pada: last.dibaca_pada ? last.dibaca_pada.toISOString() : null,
          }
        : null,
      produk: c.produk_id
        ? {
            id_produk: c.produk_id,
            nama_produk: c.produk_nama ?? '',
            harga: Number(c.produk_harga ?? 0),
            satuan: c.produk_satuan ?? 'unit',
            stok: Number(c.produk_stok ?? 0),
            status_tayang: (c.produk_status ?? 'tayang') as ProductPublishStatus,
            foto_utama:
              mainPhotoByProduct.get(c.produk_id) ?? '/images/placeholder-product.svg',
          }
        : null,
    };
  });
}

const conversationBaseSelect = {
  id_percakapan: percakapan.id_percakapan,
  id_pembeli: percakapan.id_pembeli,
  id_penjual: percakapan.id_penjual,
  id_produk: percakapan.id_produk,
  dibuat_pada: percakapan.dibuat_pada,
  buyer_nama: pengguna.nama,
  buyer_kecamatan: pengguna.kecamatan,
  seller_owner_id: profilPenjual.id_pengguna,
  seller_nama_usaha: profilPenjual.nama_usaha,
  seller_kecamatan: profilPenjual.kecamatan,
  seller_status_verifikasi: profilPenjual.status_verifikasi,
  produk_id: produk.id_produk,
  produk_nama: produk.nama_produk,
  produk_harga: produk.harga,
  produk_satuan: produk.satuan,
  produk_stok: produk.stok,
  produk_status: produk.status_tayang,
};

export function createDrizzleChatRepository(): ChatRepository {
  return {
    async findSellerById(idPenjual) {
      const rows = await db
        .select({
          id_penjual: profilPenjual.id_penjual,
          id_pengguna: profilPenjual.id_pengguna,
        })
        .from(profilPenjual)
        .where(eq(profilPenjual.id_penjual, idPenjual))
        .limit(1);

      return rows[0] ?? null;
    },

    async productExists(idProduk) {
      const rows = await db
        .select({ id_produk: produk.id_produk })
        .from(produk)
        .where(eq(produk.id_produk, idProduk))
        .limit(1);

      return rows.length > 0;
    },

    async listConversationsForUser(user) {
      const sellerId = user.profil_penjual?.id_penjual;
      const whereClause = sellerId
        ? or(eq(percakapan.id_pembeli, user.id_pengguna), eq(percakapan.id_penjual, sellerId))
        : eq(percakapan.id_pembeli, user.id_pengguna);

      const rows = await db
        .select(conversationBaseSelect)
        .from(percakapan)
        .innerJoin(pengguna, eq(percakapan.id_pembeli, pengguna.id_pengguna))
        .innerJoin(profilPenjual, eq(percakapan.id_penjual, profilPenjual.id_penjual))
        .leftJoin(produk, eq(percakapan.id_produk, produk.id_produk))
        .where(whereClause);

      return hydrateConversations(rows, user);
    },

    async findConversationMetaById(idPercakapan) {
      const rows = await db
        .select({
          id_percakapan: percakapan.id_percakapan,
          id_pembeli: percakapan.id_pembeli,
          id_penjual: percakapan.id_penjual,
          id_produk: percakapan.id_produk,
          seller_owner_id_pengguna: profilPenjual.id_pengguna,
          buyer_nama: pengguna.nama,
          seller_nama_usaha: profilPenjual.nama_usaha,
        })
        .from(percakapan)
        .innerJoin(pengguna, eq(percakapan.id_pembeli, pengguna.id_pengguna))
        .innerJoin(profilPenjual, eq(percakapan.id_penjual, profilPenjual.id_penjual))
        .where(eq(percakapan.id_percakapan, idPercakapan))
        .limit(1);

      return rows[0] ?? null;
    },

    async findConversationByParticipants(idPembeli, idPenjual) {
      const rows = await db
        .select({
          id_percakapan: percakapan.id_percakapan,
          id_produk: percakapan.id_produk,
        })
        .from(percakapan)
        .where(and(eq(percakapan.id_pembeli, idPembeli), eq(percakapan.id_penjual, idPenjual)))
        .limit(1);

      return rows[0] ?? null;
    },

    async createConversation({ idPembeli, idPenjual, idProduk }) {
      const [inserted] = await db
        .insert(percakapan)
        .values({
          id_pembeli: idPembeli,
          id_penjual: idPenjual,
          id_produk: idProduk,
        })
        .returning({ id_percakapan: percakapan.id_percakapan });

      return inserted.id_percakapan;
    },

    async updateConversationProduct(idPercakapan, idProduk) {
      await db
        .update(percakapan)
        .set({ id_produk: idProduk })
        .where(eq(percakapan.id_percakapan, idPercakapan));
    },

    async getHydratedConversationById(idPercakapan, user) {
      const rows = await db
        .select(conversationBaseSelect)
        .from(percakapan)
        .innerJoin(pengguna, eq(percakapan.id_pembeli, pengguna.id_pengguna))
        .innerJoin(profilPenjual, eq(percakapan.id_penjual, profilPenjual.id_penjual))
        .leftJoin(produk, eq(percakapan.id_produk, produk.id_produk))
        .where(eq(percakapan.id_percakapan, idPercakapan))
        .limit(1);

      if (rows.length === 0) return null;
      const hydrated = await hydrateConversations(rows, user);
      return hydrated[0] ?? null;
    },

    async listMessages(idPercakapan, currentUserId, afterId) {
      const conditions = [eq(pesan.id_percakapan, idPercakapan)];
      if (afterId !== undefined) {
        conditions.push(gt(pesan.id_pesan, afterId));
      }

      const rows = await db
        .select({
          id_pesan: pesan.id_pesan,
          id_percakapan: pesan.id_percakapan,
          id_pengirim: pesan.id_pengirim,
          isi_pesan: pesan.isi_pesan,
          dikirim_pada: pesan.dikirim_pada,
          dibaca_pada: pesan.dibaca_pada,
          nama_pengirim: pengguna.nama,
        })
        .from(pesan)
        .innerJoin(pengguna, eq(pesan.id_pengirim, pengguna.id_pengguna))
        .where(and(...conditions))
        .orderBy(asc(pesan.dikirim_pada), asc(pesan.id_pesan));

      return rows.map((row) => ({
        id_pesan: row.id_pesan,
        id_percakapan: row.id_percakapan,
        id_pengirim: row.id_pengirim,
        isi_pesan: row.isi_pesan,
        dikirim_pada: row.dikirim_pada.toISOString(),
        dibaca_pada: row.dibaca_pada ? row.dibaca_pada.toISOString() : null,
        nama_pengirim: row.nama_pengirim,
        dari_saya: row.id_pengirim === currentUserId,
      }));
    },

    async createMessageTransaction({ idPercakapan, senderId, senderName, recipientId, isiPesan }) {
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(pesan)
          .values({
            id_percakapan: idPercakapan,
            id_pengirim: senderId,
            isi_pesan: isiPesan,
          })
          .returning();

        const snippet = isiPesan.length > 90 ? `${isiPesan.slice(0, 90)}...` : isiPesan;
        await tx.insert(notifikasi).values({
          id_pengguna: recipientId,
          jenis_notifikasi: 'pesan_baru',
          judul: `Pesan baru dari ${senderName}`,
          isi: snippet,
          id_referensi: idPercakapan,
        });

        return {
          id_pesan: created.id_pesan,
          id_percakapan: created.id_percakapan,
          id_pengirim: created.id_pengirim,
          isi_pesan: created.isi_pesan,
          dikirim_pada: created.dikirim_pada.toISOString(),
          dibaca_pada: created.dibaca_pada ? created.dibaca_pada.toISOString() : null,
          nama_pengirim: senderName,
          dari_saya: true,
        };
      });
    },

    async markMessagesRead(idPercakapan, currentUserId) {
      await db
        .update(pesan)
        .set({ dibaca_pada: new Date() })
        .where(
          and(
            eq(pesan.id_percakapan, idPercakapan),
            ne(pesan.id_pengirim, currentUserId),
            isNull(pesan.dibaca_pada)
          )
        );
    },
  };
}

export interface ChatService {
  listConversations(user: AuthUser, search?: string): Promise<ConversationDto[]>;
  startConversation(
    user: AuthUser,
    input: { id_penjual: number; id_produk: number | null }
  ): Promise<{ conversation: ConversationDto; created: boolean }>;
  getMessages(
    user: AuthUser,
    idPercakapan: number,
    afterId?: number
  ): Promise<{ percakapan: ConversationDto; messages: ChatMessageDto[] }>;
  sendMessage(
    user: AuthUser,
    idPercakapan: number,
    isiPesan: string
  ): Promise<ChatMessageDto>;
  markAsRead(user: AuthUser, idPercakapan: number): Promise<void>;
}

function assertParticipant(user: AuthUser, meta: ConversationRecordMeta) {
  const isBuyer = meta.id_pembeli === user.id_pengguna;
  const isSeller = Boolean(
    user.profil_penjual && user.profil_penjual.id_penjual === meta.id_penjual
  );

  if (!isBuyer && !isSeller) {
    throw new ForbiddenError('Anda tidak memiliki akses ke percakapan ini.');
  }

  return { isBuyer, isSeller };
}

export function createChatService(
  repo: ChatRepository = createDrizzleChatRepository()
): ChatService {
  return {
    async listConversations(user, search = '') {
      let items = await repo.listConversationsForUser(user);
      const kw = search.trim().toLowerCase();
      if (kw) {
        items = items.filter(
          (c) =>
            c.lawan_bicara.nama.toLowerCase().includes(kw) ||
            (c.produk?.nama_produk ?? '').toLowerCase().includes(kw) ||
            (c.pesan_terakhir?.isi_pesan ?? '').toLowerCase().includes(kw)
        );
      }

      items.sort(
        (a, b) => new Date(b.terakhir_aktif).getTime() - new Date(a.terakhir_aktif).getTime()
      );
      return items;
    },

    async startConversation(user, input) {
      if (user.peran === 'admin') {
        throw new ForbiddenError('Akun admin tidak dapat memulai percakapan transaksi.');
      }

      const seller = await repo.findSellerById(input.id_penjual);
      if (!seller) {
        throw new NotFoundError('Mitra penjual tidak ditemukan.');
      }

      if (seller.id_pengguna === user.id_pengguna) {
        throw new ConflictError('Anda tidak dapat mengirim pesan ke toko Anda sendiri.');
      }

      if (input.id_produk !== null) {
        const exists = await repo.productExists(input.id_produk);
        if (!exists) {
          throw new NotFoundError('Produk yang ditanyakan tidak ditemukan.');
        }
      }

      const existing = await repo.findConversationByParticipants(
        user.id_pengguna,
        input.id_penjual
      );

      if (existing) {
        if (input.id_produk !== null && existing.id_produk !== input.id_produk) {
          await repo.updateConversationProduct(existing.id_percakapan, input.id_produk);
        }
        const conv = await repo.getHydratedConversationById(existing.id_percakapan, user);
        if (!conv) throw new NotFoundError('Percakapan tidak ditemukan.');
        return { conversation: conv, created: false };
      }

      const createdId = await repo.createConversation({
        idPembeli: user.id_pengguna,
        idPenjual: input.id_penjual,
        idProduk: input.id_produk,
      });

      const conv = await repo.getHydratedConversationById(createdId, user);
      if (!conv) throw new NotFoundError('Percakapan gagal dimuat.');
      return { conversation: conv, created: true };
    },

    async getMessages(user, idPercakapan, afterId) {
      const meta = await repo.findConversationMetaById(idPercakapan);
      if (!meta) {
        throw new NotFoundError('Percakapan tidak ditemukan.');
      }

      assertParticipant(user, meta);

      const [conv, messages] = await Promise.all([
        repo.getHydratedConversationById(idPercakapan, user),
        repo.listMessages(idPercakapan, user.id_pengguna, afterId),
      ]);

      if (!conv) {
        throw new NotFoundError('Percakapan tidak ditemukan.');
      }

      return { percakapan: conv, messages };
    },

    async sendMessage(user, idPercakapan, isiPesan) {
      const meta = await repo.findConversationMetaById(idPercakapan);
      if (!meta) {
        throw new NotFoundError('Percakapan tidak ditemukan.');
      }

      const { isBuyer } = assertParticipant(user, meta);
      const recipientId = isBuyer ? meta.seller_owner_id_pengguna : meta.id_pembeli;

      return repo.createMessageTransaction({
        idPercakapan,
        senderId: user.id_pengguna,
        senderName: user.nama,
        recipientId,
        isiPesan: isiPesan.trim(),
      });
    },

    async markAsRead(user, idPercakapan) {
      const meta = await repo.findConversationMetaById(idPercakapan);
      if (!meta) {
        throw new NotFoundError('Percakapan tidak ditemukan.');
      }

      assertParticipant(user, meta);
      await repo.markMessagesRead(idPercakapan, user.id_pengguna);
    },
  };
}

export const chatService = createChatService();
