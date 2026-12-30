const TOUR_STORAGE_PREFIX = 'bgm_tour_seen_v1_';

export function hasSeenTour(tourKey) {
  if (typeof window === 'undefined' || !tourKey) return true;
  try {
    return window.localStorage.getItem(`${TOUR_STORAGE_PREFIX}${tourKey}`) === '1';
  } catch {
    return false;
  }
}

export function markTourSeen(tourKey) {
  if (typeof window === 'undefined' || !tourKey) return;
  try {
    window.localStorage.setItem(`${TOUR_STORAGE_PREFIX}${tourKey}`, '1');
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

export function resetAllTours() {
  if (typeof window === 'undefined') return;
  try {
    Object.keys(window.localStorage).forEach((key) => {
      if (key.startsWith(TOUR_STORAGE_PREFIX)) {
        window.localStorage.removeItem(key);
      }
    });
  } catch {
    // Abaikan
  }
}

export const CATALOG_BUYER_TOUR_STEPS = [
  {
    target: '[data-tour="katalog-search"]',
    title: 'Cari produk dengan kata kunci',
    description:
      'Ketik nama atau jenis produk seperti kompos, pupuk cair, pakan maggot, atau media tanam lalu klik Cari.',
  },
  {
    target: ['[data-tour="katalog-filter-desktop"]', '[data-tour="katalog-filter-mobile"]'],
    title: 'Saring jenis, kecamatan, dan harga',
    description:
      'Pilih kategori dan salah satu dari 5 kecamatan di Kota Banjarmasin agar titik pengambilan paling dekat dengan lokasi Anda.',
  },
  {
    target: '[data-tour="katalog-grid"]',
    title: 'Pilih produk dari mitra terverifikasi',
    description:
      'Seluruh produk di katalog sudah diperiksa admin. Klik kartu produk untuk melihat foto asli, informasi mutu, ulasan pembeli, dan peta pengambilan.',
  },
  {
    target: '[data-tour="katalog-seller-cta"]',
    title: 'Daftar sebagai mitra penjual',
    description:
      'Pengelola bank sampah, KSM, atau UMKM pengolah limbah organik dapat mengajukan verifikasi usaha melalui tautan ini.',
  },
  {
    target: ['[data-tour="nav-account-desktop"]', '[data-tour="nav-menu-mobile"]'],
    title: 'Masuk akun dan pantau transaksi',
    description:
      'Masuk ke akun untuk menghubungi penjual lewat chat, mengajukan pesanan, membayar lewat sandbox, dan memantau notifikasi.',
  },
];

export const SELLER_VERIFICATION_TOUR_STEPS = [
  {
    target: '[data-tour="verif-identity"]',
    title: 'Isi identitas usaha mitra',
    description:
      'Lengkapi nama bank sampah, KSM, atau UMKM, pilih jenis mitra, kecamatan di Banjarmasin, serta alamat lengkap lokasi pengambilan.',
  },
  {
    target: '[data-tour="verif-map"]',
    title: 'Tandai titik lokasi pada peta',
    description:
      'Klik atau geser pin di peta OpenStreetMap sesuai lokasi usaha agar pembeli dapat melihat titik temu dengan akurat.',
  },
  {
    target: '[data-tour="verif-doc"]',
    title: 'Unggah dokumen identitas mitra',
    description:
      'Lampirkan berkas JPG, PNG, atau PDF maksimal 5 MB. Dokumen disimpan pada penyimpanan privat dan hanya dapat diakses pemilik serta admin.',
  },
  {
    target: '[data-tour="verif-status"]',
    title: 'Pantau status pemeriksaan admin',
    description:
      'Status berubah dari Menunggu ke Terverifikasi setelah disetujui. Jika ditolak, alasan tampil di sini dan Anda dapat memperbaiki lalu mengajukan ulang.',
  },
];

export const SELLER_DASHBOARD_TOUR_STEPS = [
  {
    target: '[data-tour="seller-rekap"]',
    title: 'Pantau rekap penjualan selesai',
    description:
      'Ringkasan ini menampilkan total penjualan dari pesanan yang sudah diterima pembeli, jumlah pesanan selesai, dan jumlah produk tayang.',
  },
  {
    target: '[data-tour="seller-pending-orders"]',
    title: 'Respons pesanan yang masuk',
    description:
      'Pesanan baru muncul di daftar ini. Klik Tindak lanjuti untuk mengisi titik temu, jadwal pengambilan, dan menyepakati pesanan.',
  },
  {
    target: '[data-tour="seller-inventory"]',
    title: 'Cek persediaan dan stok menipis',
    description:
      'Daftar produk diurutkan dari stok paling sedikit agar Anda segera memperbarui stok atau menindaklanjuti catatan perbaikan dari admin.',
  },
  {
    target: '[data-tour="seller-add-product"]',
    title: 'Unggah produk baru ke katalog',
    description:
      'Klik Tambah Produk untuk memasang produk olahan organik baru lengkap dengan minimal 1 foto asli dan informasi mutu.',
  },
];

export const ORDERS_LIST_TOUR_STEPS = [
  {
    target: '[data-tour="orders-tabs"]',
    title: 'Saring status transaksi Anda',
    description:
      'Pantau perpindahan pesanan mulai dari Diajukan, Disepakati (siap dibayar), Diambil / Dikirim, hingga Selesai.',
  },
  {
    target: '[data-tour="orders-list"]',
    title: 'Buka detail pesanan untuk membayar dan melihat peta',
    description:
      'Klik Lihat Detail pada pesanan untuk mengakses pembayaran Midtrans Sandbox, peta titik temu pengambilan, konfirmasi terima, dan ulasan produk.',
  },
];

export const ORDER_DETAIL_TOUR_STEPS = [
  {
    target: '[data-tour="order-stepper"]',
    title: 'Tahapan status pesanan',
    description:
      'Ikuti 4 tahap transaksi dari Diajukan, Disepakati penjual, Diambil / Dikirim, hingga Selesai setelah Anda mengonfirmasi penerimaan barang.',
  },
  {
    target: '[data-tour="order-items"]',
    title: 'Daftar produk terkunci dan ulasan',
    description:
      'Harga satuan dikunci sejak pengajuan. Setelah pesanan berstatus Selesai, tombol Beri Ulasan aktif pada setiap produk.',
  },
  {
    target: '[data-tour="order-pickup-map"]',
    title: 'Titik temu, jadwal, dan peta OpenStreetMap',
    description:
      'Periksa metode serah terima, jadwal WITA, dan lokasi mitra pada peta sebelum datang mengambil barang.',
  },
  {
    target: '[data-tour="order-payment-panel"]',
    title: 'Pembayaran Midtrans Sandbox dan bukti verifikasi',
    description:
      'Saat pesanan Disepakati, pilih metode bayar lalu selesaikan lewat Midtrans Snap Sandbox atau simulasi lokal, kemudian klik Cek & Verifikasi Status.',
  },
];

export const REPORTS_TOUR_STEPS = [
  {
    target: '[data-tour="report-create-btn"]',
    title: 'Buat laporan ketidaksesuaian baru',
    description:
      'Gunakan tombol ini atau tautan Laporkan dari halaman Detail Produk dan Detail Pesanan untuk mengirim laporan beserta foto bukti opsional.',
  },
  {
    target: '[data-tour="report-list"]',
    title: 'Pantau tindak lanjut dari admin',
    description:
      'Setiap laporan menampilkan status Baru, Ditindaklanjuti, hingga Selesai lengkap dengan tanggapan resmi dari admin pengelola.',
  },
];
