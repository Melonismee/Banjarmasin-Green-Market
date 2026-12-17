import { apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function requireCurrentUser(db) {
  const stored = authStorage.getUser();
  if (!stored) {
    const err = new Error('Silakan masuk terlebih dahulu untuk melihat atau mengajukan pesanan.');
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

function generateOrderCode(existingOrders) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(existingOrders.length + 1).padStart(4, '0');
  return `BGM-${y}${m}${d}-${seq}`;
}

function hydrateOrder(db, order) {
  const buyer = db.pengguna.find((u) => Number(u.id_pengguna) === Number(order.id_pembeli));
  const sellerUser = db.pengguna.find(
    (u) => Number(u.profil_penjual?.id_penjual) === Number(order.id_penjual),
  );
  const seller = sellerUser?.profil_penjual || null;

  const items = (order.items || []).map((item) => {
    const product = db.produk.find((p) => Number(p.id_produk) === Number(item.id_produk));
    const mainFoto =
      product?.fotos?.find((f) => f.foto_utama)?.url_foto ||
      product?.fotos?.[0]?.url_foto ||
      '/images/placeholder-product.svg';
    const review = db.ulasan.find((u) => Number(u.id_item) === Number(item.id_item)) || null;

    return {
      ...item,
      nama_produk: product?.nama_produk || 'Produk organik',
      satuan: product?.satuan || 'unit',
      foto_utama: mainFoto,
      sudah_diulas: Boolean(review),
      ulasan: review,
    };
  });

  const payments = db.pembayaran
    .filter((p) => Number(p.id_pesanan) === Number(order.id_pesanan))
    .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

  const latestPayment = payments[0] || null;
  const hasPaidSuccess = payments.some((p) => p.status_pembayaran === 'berhasil');

  return {
    ...order,
    items,
    jumlah_item: items.reduce((sum, it) => sum + Number(it.jumlah || 0), 0),
    pembeli: buyer
      ? {
          id_pengguna: buyer.id_pengguna,
          nama: buyer.nama,
          no_telepon: buyer.no_telepon,
          kecamatan: buyer.kecamatan,
        }
      : null,
    penjual: seller
      ? {
          id_penjual: seller.id_penjual,
          id_pengguna: sellerUser?.id_pengguna || null,
          nama_usaha: seller.nama_usaha,
          jenis_usaha: seller.jenis_usaha,
          alamat: seller.alamat,
          kecamatan: seller.kecamatan,
          latitude: seller.latitude,
          longitude: seller.longitude,
          no_telepon: sellerUser?.no_telepon || null,
          status_verifikasi: seller.status_verifikasi,
        }
      : null,
    pembayaran: payments,
    status_pembayaran_terakhir: hasPaidSuccess
      ? 'berhasil'
      : latestPayment?.status_pembayaran || 'belum_dibayar',
    sudah_lunas: hasPaidSuccess,
  };
}

export const orderService = {
  async getSellerCatalogForOrder(sellerId) {
    if (!isMockApiEnabled()) {
      const res = await apiRequest('/products', { query: { id_penjual: sellerId, per_page: 50 } });
      const products = res.data || [];
      const first = products[0];
      return {
        success: true,
        message: 'OK',
        data: {
          penjual: first?.penjual
            ? {
                ...first.penjual,
                kecamatan: first.kecamatan,
              }
            : null,
          produk: products,
        },
      };
    }

    await mockDelay(130);
    const db = getMockDb();
    const sellerUser = db.pengguna.find(
      (u) => Number(u.profil_penjual?.id_penjual) === Number(sellerId),
    );
    const seller = sellerUser?.profil_penjual;
    if (!seller || seller.status_verifikasi !== 'terverifikasi') {
      const err = new Error('Mitra penjual tidak ditemukan atau belum terverifikasi.');
      err.status = 404;
      throw err;
    }

    const products = db.produk
      .filter((p) => Number(p.id_penjual) === Number(sellerId) && p.status_tayang === 'tayang')
      .map((p) => ({
        id_produk: p.id_produk,
        nama_produk: p.nama_produk,
        harga: p.harga,
        satuan: p.satuan,
        stok: p.stok,
        kecamatan: p.kecamatan,
        foto_utama:
          p.fotos?.find((f) => f.foto_utama)?.url_foto ||
          p.fotos?.[0]?.url_foto ||
          '/images/placeholder-product.svg',
      }));

    return {
      success: true,
      message: 'Daftar produk penjual berhasil dimuat.',
      data: {
        penjual: {
          id_penjual: seller.id_penjual,
          id_pengguna: sellerUser.id_pengguna,
          nama_usaha: seller.nama_usaha,
          kecamatan: seller.kecamatan,
          alamat: seller.alamat,
          status_verifikasi: seller.status_verifikasi,
        },
        produk: products,
      },
    };
  },

  async createOrder({ id_penjual, catatan = '', items = [] }) {
    if (!isMockApiEnabled()) {
      return apiRequest('/orders', {
        method: 'POST',
        body: {
          id_penjual: Number(id_penjual),
          catatan: catatan?.trim() || null,
          items: items.map((it) => ({ id_produk: Number(it.id_produk), jumlah: Number(it.jumlah) })),
        },
      });
    }

    await mockDelay(240);
    const db = getMockDb();
    const current = requireCurrentUser(db);

    if (current.peran === 'admin') {
      const err = new Error('Akun admin tidak dapat mengajukan pesanan.');
      err.status = 403;
      throw err;
    }

    const sellerUser = db.pengguna.find(
      (u) => Number(u.profil_penjual?.id_penjual) === Number(id_penjual),
    );
    if (!sellerUser?.profil_penjual || sellerUser.profil_penjual.status_verifikasi !== 'terverifikasi') {
      const err = new Error('Mitra penjual tidak valid atau belum terverifikasi.');
      err.status = 422;
      throw err;
    }
    if (Number(sellerUser.id_pengguna) === Number(current.id_pengguna)) {
      const err = new Error('Anda tidak dapat mengajukan pesanan untuk produk milik usaha Anda sendiri.');
      err.status = 409;
      throw err;
    }

    if (!Array.isArray(items) || items.length === 0) {
      const err = new Error('Pilih minimal satu produk untuk diajukan.');
      err.status = 422;
      throw err;
    }

    const preparedItems = [];
    let maxItemId = db.pesanan.reduce(
      (max, o) => Math.max(max, ...(o.items || []).map((it) => Number(it.id_item || 0))),
      0,
    );

    for (const rawItem of items) {
      const product = db.produk.find((p) => Number(p.id_produk) === Number(rawItem.id_produk));
      if (!product || product.status_tayang !== 'tayang') {
        const err = new Error('Salah satu produk sudah tidak aktif atau tidak tersedia.');
        err.status = 409;
        throw err;
      }
      if (Number(product.id_penjual) !== Number(id_penjual)) {
        const err = new Error('Satu pengajuan pesanan hanya dapat berisi produk dari satu penjual yang sama.');
        err.status = 422;
        throw err;
      }

      const qty = Number(rawItem.jumlah);
      if (!Number.isInteger(qty) || qty < 1) {
        const err = new Error(`Jumlah untuk "${product.nama_produk}" minimal 1 ${product.satuan}.`);
        err.status = 422;
        throw err;
      }
      if (qty > Number(product.stok)) {
        const err = new Error(
          `Stok "${product.nama_produk}" tidak mencukupi. Tersisa ${product.stok} ${product.satuan}.`,
        );
        err.status = 409;
        throw err;
      }

      maxItemId += 1;
      const subtotal = qty * Number(product.harga);
      preparedItems.push({
        id_item: maxItemId,
        id_produk: product.id_produk,
        jumlah: qty,
        harga_satuan: Number(product.harga),
        subtotal,
      });
    }

    // Kurangi stok secara atomik pada mock store
    preparedItems.forEach((it) => {
      const product = db.produk.find((p) => Number(p.id_produk) === Number(it.id_produk));
      if (product) {
        product.stok = Math.max(0, Number(product.stok) - it.jumlah);
      }
    });

    const totalHarga = preparedItems.reduce((sum, it) => sum + it.subtotal, 0);
    const now = new Date().toISOString();
    const created = {
      id_pesanan: nextId(db.pesanan, 'id_pesanan'),
      kode_pesanan: generateOrderCode(db.pesanan),
      id_pembeli: current.id_pengguna,
      id_penjual: Number(id_penjual),
      status_pesanan: 'diajukan',
      metode_serah: null,
      titik_temu: null,
      jadwal_pengambilan: null,
      catatan: catatan?.trim() || null,
      total_harga: totalHarga,
      dibuat_pada: now,
      diperbarui_pada: now,
      items: preparedItems,
    };

    db.pesanan.unshift(created);
    db.notifikasi.unshift({
      id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
      id_pengguna: sellerUser.id_pengguna,
      jenis_notifikasi: 'status_pesanan',
      judul: 'Pesanan baru perlu direspons',
      isi: `${current.nama} mengajukan pesanan ${created.kode_pesanan}. Tentukan titik temu dan jadwal pengambilan.`,
      id_referensi: created.id_pesanan,
      dibaca_pada: null,
      dibuat_pada: now,
    });

    saveMockDb(db);

    return {
      success: true,
      message: 'Pengajuan pesanan berhasil dikirim ke penjual.',
      data: hydrateOrder(db, created),
    };
  },

  async getBuyerOrders({ status = '', q = '', page = 1, per_page = 8 } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/orders', {
        query: { status: status || undefined, q: q || undefined, page, per_page },
      });
    }

    await mockDelay(150);
    const db = getMockDb();
    const current = requireCurrentUser(db);

    const allMine = db.pesanan
      .filter((o) => Number(o.id_pembeli) === Number(current.id_pengguna))
      .map((o) => hydrateOrder(db, o))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

    const counts = {
      semua: allMine.length,
      diajukan: allMine.filter((o) => o.status_pesanan === 'diajukan').length,
      disepakati: allMine.filter((o) => o.status_pesanan === 'disepakati').length,
      diambil_dikirim: allMine.filter((o) => o.status_pesanan === 'diambil_dikirim').length,
      selesai: allMine.filter((o) => o.status_pesanan === 'selesai').length,
      dibatalkan: allMine.filter((o) => o.status_pesanan === 'dibatalkan').length,
    };

    let filtered = allMine;
    if (status && status !== 'semua') {
      filtered = filtered.filter((o) => o.status_pesanan === status);
    }
    if (q.trim()) {
      const keyword = q.trim().toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.kode_pesanan.toLowerCase().includes(keyword) ||
          (o.penjual?.nama_usaha || '').toLowerCase().includes(keyword) ||
          o.items.some((it) => it.nama_produk.toLowerCase().includes(keyword)),
      );
    }

    const total = filtered.length;
    const lastPage = Math.max(1, Math.ceil(total / per_page));
    const safePage = Math.min(Math.max(1, Number(page) || 1), lastPage);
    const start = (safePage - 1) * per_page;

    return {
      success: true,
      message: 'Daftar pesanan berhasil dimuat.',
      data: filtered.slice(start, start + per_page),
      meta: {
        current_page: safePage,
        per_page,
        total,
        last_page: lastPage,
        counts,
      },
    };
  },

  async getOrderById(orderId) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/orders/${orderId}`);
    }

    await mockDelay(140);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      const err = new Error('Pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    const isBuyer = Number(order.id_pembeli) === Number(current.id_pengguna);
    const isSeller = Boolean(
      current.profil_penjual && Number(current.profil_penjual.id_penjual) === Number(order.id_penjual),
    );
    const isAdmin = current.peran === 'admin';

    if (!isBuyer && !isSeller && !isAdmin) {
      const err = new Error('Anda tidak memiliki izin melihat detail pesanan ini.');
      err.status = 403;
      throw err;
    }

    return {
      success: true,
      message: 'Detail pesanan berhasil dimuat.',
      data: hydrateOrder(db, order),
    };
  },

  async confirmReceived(orderId) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/orders/${orderId}/confirm-received`, { method: 'PATCH' });
    }

    await mockDelay(200);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      const err = new Error('Pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    if (Number(order.id_pembeli) !== Number(current.id_pengguna)) {
      const err = new Error('Hanya pembeli pemilik pesanan yang dapat mengonfirmasi penerimaan.');
      err.status = 403;
      throw err;
    }
    if (order.status_pesanan !== 'diambil_dikirim') {
      const err = new Error('Pesanan hanya dapat dikonfirmasi setelah ditandai diambil atau dikirim oleh penjual.');
      err.status = 409;
      throw err;
    }

    const now = new Date().toISOString();
    order.status_pesanan = 'selesai';
    order.diperbarui_pada = now;

    const sellerUser = db.pengguna.find(
      (u) => Number(u.profil_penjual?.id_penjual) === Number(order.id_penjual),
    );
    if (sellerUser) {
      db.notifikasi.unshift({
        id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
        id_pengguna: sellerUser.id_pengguna,
        jenis_notifikasi: 'status_pesanan',
        judul: `Pesanan ${order.kode_pesanan} selesai`,
        isi: `${current.nama} telah mengonfirmasi penerimaan pesanan.`,
        id_referensi: order.id_pesanan,
        dibaca_pada: null,
        dibuat_pada: now,
      });
    }

    saveMockDb(db);
    return {
      success: true,
      message: 'Penerimaan pesanan berhasil dikonfirmasi. Anda kini dapat memberikan ulasan produk.',
      data: hydrateOrder(db, order),
    };
  },

  async cancelOrder(orderId, { alasan = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/orders/${orderId}/cancel`, {
        method: 'PATCH',
        body: { alasan: alasan?.trim() || undefined },
      });
    }

    await mockDelay(200);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      const err = new Error('Pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }

    const isBuyer = Number(order.id_pembeli) === Number(current.id_pengguna);
    const isSeller = Boolean(
      current.profil_penjual && Number(current.profil_penjual.id_penjual) === Number(order.id_penjual),
    );

    if (!isBuyer && !isSeller) {
      const err = new Error('Anda tidak memiliki izin membatalkan pesanan ini.');
      err.status = 403;
      throw err;
    }

    const hasPaidSuccess = db.pembayaran.some(
      (p) => Number(p.id_pesanan) === Number(order.id_pesanan) && p.status_pembayaran === 'berhasil',
    );
    if (
      !['diajukan', 'disepakati'].includes(order.status_pesanan) ||
      (order.status_pesanan === 'disepakati' && hasPaidSuccess)
    ) {
      const err = new Error('Pesanan yang sudah dibayar lunas atau sedang diserahkan tidak dapat dibatalkan.');
      err.status = 409;
      throw err;
    }

    // Kembalikan stok produk
    (order.items || []).forEach((it) => {
      const product = db.produk.find((p) => Number(p.id_produk) === Number(it.id_produk));
      if (product) {
        product.stok = Number(product.stok || 0) + Number(it.jumlah || 0);
      }
    });

    const now = new Date().toISOString();
    order.status_pesanan = 'dibatalkan';
    order.diperbarui_pada = now;
    if (alasan?.trim()) {
      order.catatan = `${order.catatan ? `${order.catatan} · ` : ''}Dibatalkan: ${alasan.trim()}`;
    }

    const sellerUser = db.pengguna.find(
      (u) => Number(u.profil_penjual?.id_penjual) === Number(order.id_penjual),
    );
    const recipientId = isBuyer ? sellerUser?.id_pengguna : order.id_pembeli;
    if (recipientId) {
      db.notifikasi.unshift({
        id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
        id_pengguna: recipientId,
        jenis_notifikasi: 'status_pesanan',
        judul: `Pesanan ${order.kode_pesanan} dibatalkan`,
        isi: `Pesanan dibatalkan oleh ${isBuyer ? 'pembeli' : 'penjual'} dan stok produk telah dikembalikan.`,
        id_referensi: order.id_pesanan,
        dibaca_pada: null,
        dibuat_pada: now,
      });
    }

    saveMockDb(db);
    return {
      success: true,
      message: 'Pesanan berhasil dibatalkan dan stok produk dikembalikan.',
      data: hydrateOrder(db, order),
    };
  },

  async getSellerOrders({ status = '', q = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/seller/orders', {
        query: { status: status || undefined, q: q || undefined },
      });
    }

    await mockDelay(150);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const seller = current.profil_penjual;

    if (!seller || seller.status_verifikasi !== 'terverifikasi') {
      const err = new Error('Hanya penjual terverifikasi yang dapat mengelola pesanan masuk.');
      err.status = 403;
      throw err;
    }

    const allSellerOrders = db.pesanan
      .filter((o) => Number(o.id_penjual) === Number(seller.id_penjual))
      .map((o) => hydrateOrder(db, o))
      .sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada));

    const counts = {
      semua: allSellerOrders.length,
      diajukan: allSellerOrders.filter((o) => o.status_pesanan === 'diajukan').length,
      disepakati: allSellerOrders.filter((o) => o.status_pesanan === 'disepakati').length,
      diambil_dikirim: allSellerOrders.filter((o) => o.status_pesanan === 'diambil_dikirim').length,
      selesai: allSellerOrders.filter((o) => o.status_pesanan === 'selesai').length,
      dibatalkan: allSellerOrders.filter((o) => o.status_pesanan === 'dibatalkan').length,
    };

    let filtered = allSellerOrders;
    if (status && status !== 'semua') {
      filtered = filtered.filter((o) => o.status_pesanan === status);
    }
    if (q.trim()) {
      const keyword = q.trim().toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.kode_pesanan.toLowerCase().includes(keyword) ||
          (o.pembeli?.nama || '').toLowerCase().includes(keyword) ||
          o.items.some((it) => it.nama_produk.toLowerCase().includes(keyword)),
      );
    }

    return {
      success: true,
      message: 'Daftar pesanan masuk berhasil dimuat.',
      data: filtered,
      meta: { counts },
    };
  },

  async agreeOrder(orderId, { metode_serah, titik_temu, jadwal_pengambilan, catatan = '' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/seller/orders/${orderId}/agree`, {
        method: 'PATCH',
        body: { metode_serah, titik_temu, jadwal_pengambilan, catatan: catatan?.trim() || null },
      });
    }

    await mockDelay(210);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const seller = current.profil_penjual;
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      const err = new Error('Pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    if (!seller || Number(seller.id_penjual) !== Number(order.id_penjual)) {
      const err = new Error('Anda tidak berhak menyepakati pesanan ini.');
      err.status = 403;
      throw err;
    }
    if (order.status_pesanan !== 'diajukan') {
      const err = new Error('Hanya pesanan berstatus Diajukan yang dapat disepakati.');
      err.status = 409;
      throw err;
    }

    const now = new Date().toISOString();
    order.status_pesanan = 'disepakati';
    order.metode_serah = metode_serah;
    order.titik_temu = titik_temu.trim();
    order.jadwal_pengambilan = new Date(jadwal_pengambilan).toISOString();
    order.catatan = catatan?.trim() || order.catatan;
    order.diperbarui_pada = now;

    db.notifikasi.unshift({
      id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
      id_pengguna: order.id_pembeli,
      jenis_notifikasi: 'status_pesanan',
      judul: `Pesanan ${order.kode_pesanan} disepakati`,
      isi: `${seller.nama_usaha} telah menetapkan titik temu dan jadwal pengambilan pesanan Anda.`,
      id_referensi: order.id_pesanan,
      dibaca_pada: null,
      dibuat_pada: now,
    });

    saveMockDb(db);
    return {
      success: true,
      message: 'Pesanan berhasil disepakati. Pembeli telah diberi tahu titik temu dan jadwalnya.',
      data: hydrateOrder(db, order),
    };
  },

  async dispatchOrder(orderId) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/seller/orders/${orderId}/dispatch`, { method: 'PATCH' });
    }

    await mockDelay(190);
    const db = getMockDb();
    const current = requireCurrentUser(db);
    const seller = current.profil_penjual;
    const order = db.pesanan.find((o) => Number(o.id_pesanan) === Number(orderId));

    if (!order) {
      const err = new Error('Pesanan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    if (!seller || Number(seller.id_penjual) !== Number(order.id_penjual)) {
      const err = new Error('Anda tidak berhak memperbarui pesanan ini.');
      err.status = 403;
      throw err;
    }
    if (order.status_pesanan !== 'disepakati') {
      const err = new Error('Pesanan hanya dapat ditandai diambil atau dikirim setelah disepakati.');
      err.status = 409;
      throw err;
    }

    const now = new Date().toISOString();
    order.status_pesanan = 'diambil_dikirim';
    order.diperbarui_pada = now;

    db.notifikasi.unshift({
      id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
      id_pengguna: order.id_pembeli,
      jenis_notifikasi: 'status_pesanan',
      judul: `Pesanan ${order.kode_pesanan} siap atau sedang diserahkan`,
      isi: `${seller.nama_usaha} menandai pesanan sudah diambil atau dikirim. Konfirmasi penerimaan bila barang sudah diterima.`,
      id_referensi: order.id_pesanan,
      dibaca_pada: null,
      dibuat_pada: now,
    });

    saveMockDb(db);
    return {
      success: true,
      message: 'Status pesanan diperbarui menjadi Diambil / Dikirim.',
      data: hydrateOrder(db, order),
    };
  },
};
