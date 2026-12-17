import { apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

export const reviewService = {
  async submitReview(itemId, { rating, komentar = '' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/order-items/${itemId}/review`, {
        method: 'POST',
        body: { rating: Number(rating), komentar: komentar?.trim() || null },
      });
    }

    await mockDelay(190);
    const db = getMockDb();
    const stored = authStorage.getUser();
    if (!stored) {
      const err = new Error('Silakan masuk terlebih dahulu untuk memberi ulasan.');
      err.status = 401;
      throw err;
    }

    const parentOrder = db.pesanan.find((o) =>
      (o.items || []).some((it) => Number(it.id_item) === Number(itemId)),
    );
    if (!parentOrder) {
      const err = new Error('Item pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    if (Number(parentOrder.id_pembeli) !== Number(stored.id_pengguna)) {
      const err = new Error('Hanya pembeli pemilik pesanan yang dapat memberikan ulasan.');
      err.status = 403;
      throw err;
    }
    if (parentOrder.status_pesanan !== 'selesai') {
      const err = new Error('Ulasan hanya dapat dikirim setelah pesanan selesai dan diterima.');
      err.status = 409;
      throw err;
    }

    const existing = db.ulasan.find((u) => Number(u.id_item) === Number(itemId));
    if (existing) {
      const err = new Error('Anda sudah mengirim ulasan untuk produk pada pesanan ini.');
      err.status = 409;
      throw err;
    }

    const targetItem = parentOrder.items.find((it) => Number(it.id_item) === Number(itemId));
    const parsedRating = Number(rating);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      const err = new Error('Penilaian harus berupa angka 1 sampai 5.');
      err.status = 422;
      throw err;
    }

    const created = {
      id_ulasan: nextId(db.ulasan, 'id_ulasan'),
      id_item: Number(itemId),
      id_produk: targetItem.id_produk,
      id_pembeli: stored.id_pengguna,
      rating: parsedRating,
      komentar: komentar?.trim() || null,
      dibuat_pada: new Date().toISOString(),
    };

    db.ulasan.unshift(created);
    saveMockDb(db);

    return {
      success: true,
      message: 'Terima kasih, ulasan Anda telah tersimpan dan tampil di halaman produk.',
      data: created,
    };
  },
};
