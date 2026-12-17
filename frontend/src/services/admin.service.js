import { ApiError, apiRequest, isMockApiEnabled } from '@/lib/api-client';
import { authStorage } from '@/lib/auth-storage';
import { getMockDb, mockDelay, nextId, saveMockDb } from '@/mocks/mock-store';

function getMockAdmin(db) {
  const token = authStorage.getToken();
  const idMatch = String(token || '').match(/^mock-token-(\d+)$/);
  if (!idMatch) throw new ApiError('Silakan masuk sebagai admin.', { status: 401 });
  const user = db.pengguna.find((u) => u.id_pengguna === Number(idMatch[1]) && u.peran === 'admin');
  if (!user) throw new ApiError('Akses ini khusus untuk admin pengelola platform.', { status: 403 });
  return user;
}

function pushNotification(db, { id_pengguna, jenis_notifikasi, judul, isi, id_referensi }) {
  db.notifikasi.unshift({
    id_notifikasi: nextId(db.notifikasi, 'id_notifikasi'),
    id_pengguna,
    jenis_notifikasi,
    judul,
    isi,
    id_referensi,
    dibaca_pada: null,
    dibuat_pada: new Date().toISOString(),
  });
}

export const adminService = {
  async getDashboard({ periode = 'semua' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/admin/dashboard', { query: { periode } });
    }

    await mockDelay(140);
    const db = getMockDb();
    getMockAdmin(db);

    const pendingVerifs = db.verifikasi_penjual
      .filter((v) => v.status === 'menunggu')
      .sort((a, b) => new Date(a.diajukan_pada) - new Date(b.diajukan_pada));

    const pendingProducts = db.produk
      .filter((p) => p.status_tayang === 'menunggu_verifikasi')
      .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada));

    const openReports = db.laporan_ketidaksesuaian
      .filter((r) => r.status_laporan === 'baru' || r.status_laporan === 'diproses')
      .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada));

    const oldestVerif = pendingVerifs[0]
      ? {
          id_verifikasi: pendingVerifs[0].id_verifikasi,
          nama_mitra:
            db.pengguna.find((u) => u.profil_penjual?.id_penjual === pendingVerifs[0].id_penjual)
              ?.profil_penjual?.nama_usaha || 'Mitra Penjual',
          diajukan_pada: pendingVerifs[0].diajukan_pada,
        }
      : null;

    const oldestProduct = pendingProducts[0]
      ? {
          id_produk: pendingProducts[0].id_produk,
          nama_produk: pendingProducts[0].nama_produk,
          dibuat_pada: pendingProducts[0].dibuat_pada,
        }
      : null;

    const oldestReport = openReports[0]
      ? {
          id_laporan: openReports[0].id_laporan,
          kode_laporan: `LAP-${String(openReports[0].id_laporan).padStart(4, '0')}`,
          dibuat_pada: openReports[0].dibuat_pada,
        }
      : null;

    const now = new Date();
    const filterByCurrentMonth = (iso) => {
      if (periode !== 'bulan_ini') return true;
      const d = new Date(iso);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    };

    const mitraTerverifikasi = db.pengguna.filter(
      (u) => u.profil_penjual?.status_verifikasi === 'terverifikasi' && filterByCurrentMonth(u.dibuat_pada),
    ).length;

    const produkTayang = db.produk.filter(
      (p) => p.status_tayang === 'tayang' && filterByCurrentMonth(p.dibuat_pada),
    ).length;

    const transaksiSelesaiList = db.pesanan.filter(
      (o) => o.status_pesanan === 'selesai' && filterByCurrentMonth(o.diperbarui_pada),
    );

    const nilaiTransaksiSelesai = transaksiSelesaiList.reduce((acc, o) => acc + Number(o.total_harga || 0), 0);

    return {
      success: true,
      message: 'Ringkasan dasbor admin berhasil diambil.',
      data: {
        antrean: {
          verifikasi_penjual: { jumlah: pendingVerifs.length, terlama: oldestVerif },
          pemeriksaan_produk: { jumlah: pendingProducts.length, terlama: oldestProduct },
          laporan_pembeli: { jumlah: openReports.length, terlama: oldestReport },
        },
        statistik: {
          periode,
          mitra_terverifikasi: mitraTerverifikasi,
          produk_tayang: produkTayang,
          transaksi_selesai: transaksiSelesaiList.length,
          nilai_transaksi_selesai: nilaiTransaksiSelesai,
        },
      },
    };
  },

  async getVerifications({ status = 'menunggu', q = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/admin/verifications', { query: { status, q } });
    }

    await mockDelay(140);
    const db = getMockDb();
    getMockAdmin(db);

    let list = db.verifikasi_penjual
      .map((v) => {
        const owner = db.pengguna.find((u) => u.profil_penjual?.id_penjual === v.id_penjual);
        return {
          ...v,
          pemilik: owner
            ? { id_pengguna: owner.id_pengguna, nama: owner.nama, email: owner.email, no_telepon: owner.no_telepon }
            : null,
          profil_penjual: owner?.profil_penjual || null,
        };
      })
      .sort((a, b) => new Date(a.diajukan_pada) - new Date(b.diajukan_pada));

    if (status && status !== 'semua') {
      list = list.filter((v) => v.status === status);
    }

    const kw = String(q || '').trim().toLowerCase();
    if (kw) {
      list = list.filter(
        (v) =>
          (v.profil_penjual?.nama_usaha || '').toLowerCase().includes(kw) ||
          (v.profil_penjual?.kecamatan || '').toLowerCase().includes(kw) ||
          (v.pemilik?.nama || '').toLowerCase().includes(kw),
      );
    }

    return { success: true, message: 'Antrean verifikasi penjual berhasil diambil.', data: list };
  },

  async decideVerification(id, { keputusan, catatan = '' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/admin/verifications/${id}`, {
        method: 'PATCH',
        body: { keputusan, catatan },
      });
    }

    await mockDelay(180);
    const db = getMockDb();
    const admin = getMockAdmin(db);
    const verif = db.verifikasi_penjual.find((v) => Number(v.id_verifikasi) === Number(id));

    if (!verif) throw new ApiError('Data pengajuan verifikasi tidak ditemukan.', { status: 404 });
    if (verif.status !== 'menunggu') {
      throw new ApiError('Pengajuan verifikasi ini sudah diputuskan sebelumnya.', { status: 409 });
    }
    if (keputusan === 'ditolak' && !String(catatan || '').trim()) {
      throw new ApiError('Alasan penolakan wajib diisi agar calon penjual mengetahui perbaikannya.', {
        status: 422,
        errors: { catatan: ['Alasan penolakan wajib diisi.'] },
      });
    }

    const owner = db.pengguna.find((u) => u.profil_penjual?.id_penjual === verif.id_penjual);
    if (!owner || !owner.profil_penjual) {
      throw new ApiError('Profil penjual terkait tidak ditemukan.', { status: 404 });
    }

    // Denormalisasi terkontrol: sinkronisasi dua entitas sekaligus
    verif.status = keputusan;
    verif.id_admin = admin.id_pengguna;
    verif.catatan = String(catatan || '').trim() || null;
    verif.diputuskan_pada = new Date().toISOString();

    owner.profil_penjual.status_verifikasi = keputusan === 'disetujui' ? 'terverifikasi' : 'ditolak';

    pushNotification(db, {
      id_pengguna: owner.id_pengguna,
      jenis_notifikasi: 'hasil_verifikasi',
      judul: keputusan === 'disetujui' ? 'Akun penjual telah terverifikasi' : 'Pengajuan verifikasi ditolak',
      isi:
        keputusan === 'disetujui'
          ? `${owner.profil_penjual.nama_usaha} telah disetujui admin. Anda kini dapat menambah produk di katalog.`
          : `Pengajuan ${owner.profil_penjual.nama_usaha} ditolak. Alasan: ${verif.catatan}`,
      id_referensi: verif.id_verifikasi,
    });

    saveMockDb(db);

    return {
      success: true,
      message:
        keputusan === 'disetujui'
          ? 'Penjual berhasil disetujui dan berstatus Terverifikasi.'
          : 'Pengajuan penjual ditolak dan notifikasi telah dikirim.',
      data: verif,
    };
  },

  async getProducts({ status = 'menunggu_verifikasi', q = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/admin/products', { query: { status, q } });
    }

    await mockDelay(140);
    const db = getMockDb();
    getMockAdmin(db);

    let list = db.produk
      .map((p) => {
        const kategori = db.kategori_produk.find((k) => k.id_kategori === p.id_kategori);
        const owner = db.pengguna.find((u) => u.profil_penjual?.id_penjual === p.id_penjual);
        return {
          ...p,
          kategori,
          penjual: owner?.profil_penjual || null,
          foto_utama:
            p.fotos?.find((f) => f.foto_utama)?.url_foto ||
            p.fotos?.[0]?.url_foto ||
            '/images/placeholder-product.svg',
        };
      })
      .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada));

    if (status && status !== 'semua') {
      list = list.filter((p) => p.status_tayang === status);
    }

    const kw = String(q || '').trim().toLowerCase();
    if (kw) {
      list = list.filter(
        (p) =>
          p.nama_produk.toLowerCase().includes(kw) ||
          (p.penjual?.nama_usaha || '').toLowerCase().includes(kw) ||
          p.kecamatan.toLowerCase().includes(kw),
      );
    }

    return { success: true, message: 'Daftar pemeriksaan produk berhasil diambil.', data: list };
  },

  async moderateProduct(id, { keputusan, catatan_verifikasi = '' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/admin/products/${id}/moderate`, {
        method: 'PATCH',
        body: { keputusan, catatan_verifikasi },
      });
    }

    await mockDelay(180);
    const db = getMockDb();
    getMockAdmin(db);

    const product = db.produk.find((p) => Number(p.id_produk) === Number(id));
    if (!product) throw new ApiError('Produk tidak ditemukan.', { status: 404 });

    if (keputusan !== 'tayang' && !String(catatan_verifikasi || '').trim()) {
      throw new ApiError('Catatan pemeriksaan wajib diisi ketika meminta perbaikan atau menolak produk.', {
        status: 422,
        errors: { catatan_verifikasi: ['Catatan pemeriksaan wajib diisi.'] },
      });
    }

    product.status_tayang = keputusan;
    product.catatan_verifikasi = String(catatan_verifikasi || '').trim() || null;

    const owner = db.pengguna.find((u) => u.profil_penjual?.id_penjual === product.id_penjual);
    if (owner) {
      const titleMap = {
        tayang: 'Produk disetujui dan tayang di katalog',
        perlu_perbaikan: 'Produk perlu perbaikan',
        ditolak: 'Produk ditolak admin',
      };
      pushNotification(db, {
        id_pengguna: owner.id_pengguna,
        jenis_notifikasi: 'hasil_produk',
        judul: titleMap[keputusan] || 'Hasil pemeriksaan produk',
        isi:
          keputusan === 'tayang'
            ? `Produk "${product.nama_produk}" telah lolos pemeriksaan dan kini tampil di katalog.`
            : `Produk "${product.nama_produk}" mendapat catatan admin: ${product.catatan_verifikasi}`,
        id_referensi: product.id_produk,
      });
    }

    saveMockDb(db);

    return {
      success: true,
      message:
        keputusan === 'tayang'
          ? 'Produk disetujui dan langsung tayang di katalog.'
          : 'Catatan pemeriksaan produk berhasil dikirim ke penjual.',
      data: product,
    };
  },

  async getReports({ status = 'terbuka', q = '' } = {}) {
    if (!isMockApiEnabled()) {
      return apiRequest('/admin/reports', { query: { status: status === 'terbuka' ? '' : status, q } });
    }

    await mockDelay(140);
    const db = getMockDb();
    getMockAdmin(db);

    let list = db.laporan_ketidaksesuaian
      .map((r) => {
        const pelapor = db.pengguna.find((u) => u.id_pengguna === r.id_pelapor);
        const produk = db.produk.find((p) => p.id_produk === r.id_produk);
        const pesanan = r.id_pesanan ? db.pesanan.find((o) => o.id_pesanan === r.id_pesanan) : null;
        return {
          ...r,
          kode_laporan: `LAP-${String(r.id_laporan).padStart(4, '0')}`,
          pelapor: pelapor ? { id_pengguna: pelapor.id_pengguna, nama: pelapor.nama, email: pelapor.email } : null,
          produk: produk ? { id_produk: produk.id_produk, nama_produk: produk.nama_produk } : null,
          pesanan: pesanan ? { id_pesanan: pesanan.id_pesanan, kode_pesanan: pesanan.kode_pesanan } : null,
        };
      })
      .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada));

    if (status === 'terbuka') {
      list = list.filter((r) => r.status_laporan === 'baru' || r.status_laporan === 'diproses');
    } else if (status && status !== 'semua') {
      list = list.filter((r) => r.status_laporan === status);
    }

    const kw = String(q || '').trim().toLowerCase();
    if (kw) {
      list = list.filter(
        (r) =>
          r.kode_laporan.toLowerCase().includes(kw) ||
          (r.produk?.nama_produk || '').toLowerCase().includes(kw) ||
          (r.pelapor?.nama || '').toLowerCase().includes(kw),
      );
    }

    return { success: true, message: 'Daftar laporan ketidaksesuaian berhasil diambil.', data: list };
  },

  async updateReport(id, { status_laporan, catatan_admin = '' }) {
    if (!isMockApiEnabled()) {
      return apiRequest(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: { status_laporan, catatan_admin },
      });
    }

    await mockDelay(180);
    const db = getMockDb();
    const admin = getMockAdmin(db);

    const report = db.laporan_ketidaksesuaian.find((r) => Number(r.id_laporan) === Number(id));
    if (!report) throw new ApiError('Laporan tidak ditemukan.', { status: 404 });

    if (!String(catatan_admin || '').trim()) {
      throw new ApiError('Catatan pemeriksaan atau tindak lanjut admin wajib diisi.', {
        status: 422,
        errors: { catatan_admin: ['Catatan tindak lanjut wajib diisi.'] },
      });
    }

    report.status_laporan = status_laporan;
    report.id_penangan = admin.id_pengguna;
    report.catatan_admin = String(catatan_admin).trim();
    if (status_laporan === 'selesai' || status_laporan === 'ditolak') {
      report.selesai_pada = new Date().toISOString();
    }

    pushNotification(db, {
      id_pengguna: report.id_pelapor,
      jenis_notifikasi: 'laporan_diperbarui',
      judul: `Laporan LAP-${String(report.id_laporan).padStart(4, '0')} diperbarui`,
      isi: `Status laporan Anda berubah menjadi ${status_laporan}. Catatan admin: ${report.catatan_admin}`,
      id_referensi: report.id_laporan,
    });

    saveMockDb(db);

    return {
      success: true,
      message: 'Status laporan berhasil diperbarui.',
      data: report,
    };
  },
};
