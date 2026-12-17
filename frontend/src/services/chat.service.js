import { apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function requireCurrentUser(db) {
  const stored = authStorage.getUser();
  if (!stored) {
    const err = new Error('Silakan masuk terlebih dahulu untuk mengakses pesan.');
    err.status = 401;
    throw err;
  }
  const user = db.pengguna.find((u) => Number(u.id_pengguna) === Number(stored.id_pengguna));
  if (!user) {
    const err = new Error('Sesi akun tidak ditemukan. Silakan masuk ulang.');
    err.status = 401;
    throw err;
  }
  return user;
}

function getParticipantContext(db, conv, currentUser) {
  const buyer = db.pengguna.find((u) => Number(u.id_pengguna) === Number(conv.id_pembeli));
  const sellerUser = db.pengguna.find(
    (u) => Number(u.profil_penjual?.id_penjual) === Number(conv.id_penjual),
  );
  const sellerProfile = sellerUser?.profil_penjual || null;
  const isBuyer = Number(currentUser.id_pengguna) === Number(conv.id_pembeli);
  const isSeller = Boolean(
    currentUser.profil_penjual && Number(currentUser.profil_penjual.id_penjual) === Number(conv.id_penjual),
  );

  return { buyer, sellerUser, sellerProfile, isBuyer, isSeller };
}

function hydrateConversation(db, conv, currentUser) {
  const { buyer, sellerUser, sellerProfile, isBuyer } = getParticipantContext(db, conv, currentUser);
  const messages = db.pesan
    .filter((m) => Number(m.id_percakapan) === Number(conv.id_percakapan))
    .sort((a, b) => new Date(a.dikirim_pada) - new Date(b.dikirim_pada));

  const lastMessage = messages[messages.length - 1] || null;
  const unreadCount = messages.filter(
    (m) => Number(m.id_pengirim) !== Number(currentUser.id_pengguna) && !m.dibaca_pada,
  ).length;

  const product = conv.id_produk
    ? db.produk.find((p) => Number(p.id_produk) === Number(conv.id_produk)) || null
    : null;

  const mainFoto = product?.fotos?.find((f) => f.foto_utama)?.url_foto || product?.fotos?.[0]?.url_foto || null;

  const lawanBicara = isBuyer
    ? {
        id_pengguna: sellerUser?.id_pengguna || null,
        id_penjual: sellerProfile?.id_penjual || conv.id_penjual,
        nama: sellerProfile?.nama_usaha || sellerUser?.nama || 'Mitra Penjual',
        sub_label: sellerProfile?.kecamatan || 'Mitra Terverifikasi',
        peran: 'penjual',
        terverifikasi: sellerProfile?.status_verifikasi === 'terverifikasi',
      }
    : {
        id_pengguna: buyer?.id_pengguna || conv.id_pembeli,
        id_penjual: null,
        nama: buyer?.nama || 'Pembeli',
        sub_label: buyer?.kecamatan || 'Pembeli Banjarmasin',
        peran: 'pembeli',
        terverifikasi: false,
      };

  return {
    id_percakapan: conv.id_percakapan,
    id_pembeli: conv.id_pembeli,
    id_penjual: conv.id_penjual,
    id_produk: conv.id_produk || null,
    dibuat_pada: conv.dibuat_pada,
    terakhir_aktif: lastMessage?.dikirim_pada || conv.dibuat_pada,
    jumlah_belum_dibaca: unreadCount,
    lawan_bicara: lawanBicara,
    peran_saya: isBuyer ? 'pembeli' : 'penjual',
    pesan_terakhir: lastMessage
      ? {
          id_pesan: lastMessage.id_pesan,
          id_pengirim: lastMessage.id_pengirim,
          isi_pesan: lastMessage.isi_pesan,
          dikirim_pada: lastMessage.dikirim_pada,
          dibaca_pada: lastMessage.dibaca_pada,
        }
      : null,
    produk: product
      ? {
          id_produk: product.id_produk,
          nama_produk: product.nama_produk,
          harga: product.harga,
          satuan: product.satuan,
          stok: product.stok,
          status_tayang: product.status_tayang,
          foto_utama: mainFoto,
        }
      : null,
  };
}

export const chatService = {
  async getVerifiedSellers() {
    if (!isMockApiEnabled()) {
      // Ambil daftar penjual terverifikasi dari katalog produk atau endpoint khusus jika tersedia
      const res = await apiRequest('/products', { query: { per_page: 50 } });
      const seen = new Map();
      (res.data || []).forEach((item) => {
        if (item.penjual && !seen.has(item.penjual.id_penjual)) {
          seen.set(item.penjual.id_penjual, {
            id_penjual: item.penjual.id_penjual,
            nama_usaha: item.penjual.nama_usaha,
            kecamatan: item.kecamatan || 'Kota Banjarmasin',
            status_verifikasi: item.penjual.status_verifikasi,
          });
        }
      });
      return { success: true, message: 'OK', data: Array.from(seen.values()) };
    }

    await mockDelay(120);
    const db = getMockDb();
    const current = authStorage.getUser();
    const sellers = db.pengguna
      .filter(
        (u) =>
          u.profil_penjual?.status_verifikasi === 'terverifikasi' &&
          Number(u.id_pengguna) !== Number(current?.id_pengguna),
      )
      .map((u) => ({
        id_penjual: u.profil_penjual.id_penjual,
        nama_usaha: u.profil_penjual.nama_usaha,
        jenis_usaha: u.profil_penjual.jenis_usaha,
        kecamatan: u.profil_penjual.kecamatan,
        alamat: u.profil_penjual.alamat,
        status_verifikasi: u.profil_penjual.status_verifikasi,
      }));

    return { success: true, message: 'Daftar mitra terverifikasi berhasil dimuat.', data: sellers };
  },

  async getConversations({ q = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/conversations', { query: { q: q || undefined } });
    }

    await mockDelay(140);
    const db = getMockDb();
    const current = requireCurrentUser(db);

    const mySellerId = current.profil_penjual?.id_penjual;
    let items = db.percakapan
      .filter(
        (c) =>
          Number(c.id_pembeli) === Number(current.id_pengguna) ||
          (mySellerId && Number(c.id_penjual) === Number(mySellerId)),
      )
      .map((c) => hydrateConversation(db, c, current));

    if (q.trim()) {
      const keyword = q.trim().toLowerCase();
      items = items.filter(
        (c) =>
          c.lawan_bicara.nama.toLowerCase().includes(keyword) ||
          (c.produk?.nama_produk || '').toLowerCase().includes(keyword) ||
          (c.pesan_terakhir?.isi_pesan || '').toLowerCase().includes(keyword),
      );
    }

    items.sort((a, b) => new Date(b.terakhir_aktif) - new Date(a.terakhir_aktif));

    return {
      success: true,
      message: 'Daftar percakapan berhasil dimuat.',
      data: items,
    };
  },

  async startConversation({ id_penjual, id_produk = null }) {
    if (!isMockApiEnabled()) {
      return apiRequest('/conversations', {
        method: 'POST',
        body: { id_penjual: Number(id_penjual), id_produk: id_produk ? Number(id_produk) : null },
      });
    }

    await mockDelay(150);
    const db = getMockDb();
    const current = requireCurrentUser(db);

    if (current.peran === 'admin') {
      const err = new Error('Akun admin tidak dapat memulai percakapan transaksi.');
      err.status = 403;
      throw err;
    }

    const sellerUser = db.pengguna.find(
      (u) => Number(u.profil_penjual?.id_penjual) === Number(id_penjual),
    );
    if (!sellerUser?.profil_penjual) {
      const err = new Error('Mitra penjual tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    if (Number(sellerUser.id_pengguna) === Number(current.id_pengguna)) {
      const err = new Error('Anda tidak dapat mengirim pesan ke toko Anda sendiri.');
      err.status = 409;
      throw err;
    }

    // Idempotent: cari percakapan yang sudah ada antara pembeli & penjual ini
    let existing = db.percakapan.find(
      (c) =>
        Number(c.id_pembeli) === Number(current.id_pengguna) &&
        Number(c.id_penjual) === Number(id_penjual),
    );

    if (existing) {
      if (id_produk && Number(existing.id_produk) !== Number(id_produk)) {
        existing.id_produk = Number(id_produk);
        saveMockDb(db);
      }
      return {
        success: true,
        message: 'Percakapan ditemukan.',
        data: hydrateConversation(db, existing, current),
      };
    }

    const created = {
      id_percakapan: nextId(db.percakapan, 'id_percakapan'),
      id_pembeli: current.id_pengguna,
      id_penjual: Number(id_penjual),
      id_produk: id_produk ? Number(id_produk) : null,
      dibuat_pada: new Date().toISOString(),
    };
    db.percakapan.push(created);
    saveMockDb(db);

    return {
      success: true,
      message: 'Percakapan baru berhasil dimulai.',
      data: hydrateConversation(db, created, current),
    };
  },

  async getMessages(conversationId, { after_id } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/conversations/${conversationId}/messages`, {
        query: { after_id: after_id || undefined },
      });
    }

    await mockDelay(120);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const conv = db.percakapan.find((c) => Number(c.id_percakapan) === Number(conversationId));
    if (!conv) {
      const err = new Error('Percakapan tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    const { isBuyer, isSeller } = getParticipantContext(db, conv, current);
    if (!isBuyer && !isSeller) {
      const err = new Error('Anda tidak memiliki akses ke percakapan ini.');
      err.status = 403;
      throw err;
    }

    let messages = db.pesan
      .filter((m) => Number(m.id_percakapan) === Number(conversationId))
      .sort((a, b) => new Date(a.dikirim_pada) - new Date(b.dikirim_pada));

    if (after_id) {
      messages = messages.filter((m) => Number(m.id_pesan) > Number(after_id));
    }

    const hydratedMessages = messages.map((m) => {
      const sender = db.pengguna.find((u) => Number(u.id_pengirim || u.id_pengguna) === Number(m.id_pengirim));
      return {
        ...m,
        nama_pengirim: sender?.nama || 'Pengguna',
        dari_saya: Number(m.id_pengirim) === Number(current.id_pengguna),
      };
    });

    return {
      success: true,
      message: 'Pesan berhasil dimuat.',
      data: {
        percakapan: hydrateConversation(db, conv, current),
        messages: hydratedMessages,
      },
    };
  },

  async sendMessage(conversationId, { isi_pesan }) {
    const cleanText = String(isi_pesan || '').trim();
    if (!cleanText) {
      const err = new Error('Tuliskan isi pesan terlebih dahulu.');
      err.status = 422;
      throw err;
    }

    if (!isMockApiEnabled()) {
      return apiRequest(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { isi_pesan: cleanText },
      });
    }

    await mockDelay(130);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const conv = db.percakapan.find((c) => Number(c.id_percakapan) === Number(conversationId));
    if (!conv) {
      const err = new Error('Percakapan tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    const { buyer, sellerUser, isBuyer, isSeller } = getParticipantContext(db, conv, current);
    if (!isBuyer && !isSeller) {
      const err = new Error('Anda tidak memiliki akses ke percakapan ini.');
      err.status = 403;
      throw err;
    }

    const now = new Date().toISOString();
    const created = {
      id_pesan: nextId(db.pesan, 'id_pesan'),
      id_percakapan: Number(conversationId),
      id_pengirim: current.id_pengguna,
      isi_pesan: cleanText,
      dikirim_pada: now,
      dibaca_pada: null,
    };
    db.pesan.push(created);

    // Pemicu notifikasi otomatis pesan_baru ke lawan percakapan
    const recipientId = isBuyer ? sellerUser?.id_pengguna : buyer?.id_pengguna;
    if (recipientId) {
      db.notifikasi.unshift({
        id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
        id_pengguna: recipientId,
        jenis_notifikasi: 'pesan_baru',
        judul: `Pesan baru dari ${current.nama}`,
        isi: cleanText.length > 90 ? `${cleanText.slice(0, 90)}...` : cleanText,
        id_referensi: Number(conversationId),
        dibaca_pada: null,
        dibuat_pada: now,
      });
    }

    saveMockDb(db);

    return {
      success: true,
      message: 'Pesan terkirim.',
      data: {
        ...created,
        nama_pengirim: current.nama,
        dari_saya: true,
      },
    };
  },

  async markAsRead(conversationId) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/conversations/${conversationId}/read`, { method: 'PATCH' });
    }

    const db = getMockDb();
    const current = requireCurrentUser(db);
    const now = new Date().toISOString();
    let changed = false;

    db.pesan.forEach((m) => {
      if (
        Number(m.id_percakapan) === Number(conversationId) &&
        Number(m.id_pengirim) !== Number(current.id_pengguna) &&
        !m.dibaca_pada
      ) {
        m.dibaca_pada = now;
        changed = true;
      }
    });

    if (changed) saveMockDb(db);
    return { success: true, message: 'Pesan ditandai sudah dibaca.', data: null };
  },
};
