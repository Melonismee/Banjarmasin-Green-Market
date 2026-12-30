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

export const PRODUCT_DETAIL_TOUR_STEPS = [
  {
    target: '[data-tour="detail-gallery"]',
    title: 'Periksa foto asli produk',
    description:
      'Klik gambar kecil di bawah galeri untuk melihat kondisi tekstur dan kemasan asli produk yang diunggah penjual.',
  },
  {
    target: '[data-tour="detail-summary"]',
    title: 'Cek harga, stok, dan lencana penjual',
    description:
      'Pastikan lencana Penjual Terverifikasi, ketersediaan stok, serta alamat kecamatan pengambilan sebelum memesan.',
  },
  {
    target: '[data-tour="detail-actions"]',
    title: 'Ajukan pesanan atau chat penjual',
    description:
      'Gunakan Chat Penjual untuk menanyakan detail mutu atau jumlah besar, lalu klik Ajukan Pesanan jika sudah sesuai.',
  },
  {
    target: '[data-tour="detail-info-map"]',
    title: 'Baca informasi mutu dan peta lokasi',
    description:
      'Bagian ini menjelaskan kondisi, mutu olahan, nomor pendaftaran bila ada, serta titik lokasi pengambilan pada peta OpenStreetMap.',
  },
  {
    target: '[data-tour="detail-reviews"]',
    title: 'Lihat ulasan pembeli sebelumnya',
    description:
      'Ulasan berasal dari pembeli yang benar-benar telah menyelesaikan pesanan pada produk ini.',
  },
];

export const CHAT_TOUR_STEPS = [
  {
    target: '[data-tour="chat-start-btn"]',
    title: 'Mulai obrolan dengan mitra mana saja',
    description:
      'Klik Mulai Chat untuk memilih salah satu bank sampah, KSM, atau UMKM terverifikasi tanpa harus membuka halaman produk terlebih dahulu.',
  },
  {
    target: '[data-tour="chat-list"]',
    title: 'Cari dan pilih percakapan',
    description:
      'Daftar ini menampilkan seluruh obrolan beserta cuplikan pesan terakhir dan penanda angka pesan yang belum dibaca.',
  },
  {
    target: '[data-tour="chat-room"]',
    title: 'Ruang pesan dan kartu konteks produk',
    description:
      'Jika obrolan dimulai dari halaman produk, kartu ringkasan produk tampil otomatis di atas agar negosiasi stok dan jadwal lebih jelas.',
  },
];

export const ORDER_REQUEST_TOUR_STEPS = [
  {
    target: '[data-tour="order-req-seller"]',
    title: 'Terikat satu mitra penjual',
    description:
      'Satu pengajuan pesanan khusus untuk satu penjual agar jadwal dan titik temu pengambilan di Banjarmasin lebih mudah disepakati.',
  },
  {
    target: '[data-tour="order-req-items"]',
    title: 'Atur jumlah atau tambah produk lain',
    description:
      'Sesuaikan jumlah dengan validasi stok otomatis, atau klik Tambah Produk dari Penjual Ini untuk menggabungkan beberapa produk dari toko yang sama.',
  },
  {
    target: '[data-tour="order-req-summary"]',
    title: 'Periksa ringkasan dan kirim pengajuan',
    description:
      'Harga satuan dikunci saat pengajuan dikirim. Setelah itu penjual akan menyepakati titik temu serta jadwal pengambilan.',
  },
];

export const SELLER_PRODUCTS_TOUR_STEPS = [
  {
    target: '[data-tour="seller-prod-add"]',
    title: 'Tambah produk baru',
    description:
      'Klik tombol ini untuk mengunggah kompos, pupuk cair, pakan maggot, atau media tanam baru ke antrean kurasi admin.',
  },
  {
    target: '[data-tour="seller-prod-filter"]',
    title: 'Cari dan saring status tayang',
    description:
      'Saring produk berdasarkan status Tayang, Menunggu pemeriksaan, Perlu perbaikan, Ditolak, atau Nonaktif.',
  },
  {
    target: '[data-tour="seller-prod-list"]',
    title: 'Edit, cek catatan admin, atau nonaktifkan',
    description:
      'Bila ada catatan perbaikan dari admin, kotak kuning tampil di bawah produk. Menonaktifkan produk menyembunyikannya dari katalog tanpa menghapus riwayat pesanan.',
  },
];

export const PRODUCT_FORM_TOUR_STEPS = [
  {
    target: '[data-tour="prod-form-identity"]',
    title: '1. Isi nama, jenis, dan minimal 1 foto asli',
    description:
      'Gunakan foto asli produk yang dijual dan pilih salah satu sebagai Foto Utama agar tampil menarik di katalog.',
  },
  {
    target: '[data-tour="prod-form-pricing"]',
    title: '2. Tentukan harga, satuan, dan stok',
    description:
      'Masukkan harga dalam Rupiah, satuan penjualan seperti karung, kg, atau botol, serta jumlah stok yang benar-benar siap diambil.',
  },
  {
    target: '[data-tour="prod-form-quality"]',
    title: '3. Jelaskan mutu dan lokasi pengambilan',
    description:
      'Tulis kondisi, karakteristik mutu (aroma, tekstur, lama fermentasi), kecamatan, dan alamat pengambilan. Nomor pendaftaran bersifat opsional.',
  },
  {
    target: '[data-tour="prod-form-submit"]',
    title: 'Ajukan untuk diperiksa admin',
    description:
      'Setelah dikirim, admin memeriksa kelengkapan data dan foto asli sebelum produk resmi ditayangkan di katalog publik.',
  },
];

export const SELLER_ORDERS_TOUR_STEPS = [
  {
    target: '[data-tour="seller-orders-tabs"]',
    title: 'Saring pesanan berdasarkan tahapnya',
    description:
      'Pantau pesanan yang Perlu Direspons, sudah Disepakati, sedang Diambil / Dikirim, hingga Selesai.',
  },
  {
    target: '[data-tour="seller-orders-list"]',
    title: 'Pilih pesanan dan cek tanda Lunas',
    description:
      'Daftar kiri menampilkan kode pesanan, nama pembeli, nominal, serta penanda cepat apakah pembayaran sudah Lunas atau Belum bayar.',
  },
  {
    target: '[data-tour="seller-orders-detail"]',
    title: 'Sepakati titik temu, cek bayar, dan serahkan barang',
    description:
      'Isi metode serah, alamat titik temu, dan jadwal WITA saat menyepakati. Setelah pembeli melunasi pembayaran, klik Tandai Diambil / Dikirim.',
  },
];

export const ADMIN_MODERATION_TOUR_STEPS = [
  {
    target: '[data-tour="admin-mod-tabs"]',
    title: 'Pilih antrean Penjual, Produk, atau Laporan',
    description:
      'Gunakan tiga tab ini untuk berpindah antara verifikasi identitas mitra, kurasi kelayakan produk, dan tindak lanjut laporan pembeli.',
  },
  {
    target: '[data-tour="admin-mod-queue"]',
    title: 'Antrean terurut dari pengajuan terlama',
    description:
      'Daftar kiri diurutkan FIFO (terlama dulu) agar pengajuan yang paling lama menunggu diproses terlebih dahulu.',
  },
  {
    target: '[data-tour="admin-mod-detail"]',
    title: 'Periksa berkas dan kirim keputusan beserta catatan',
    description:
      'Tinjau identitas, dokumen privat, foto asli, atau bukti laporan. Saat menolak atau meminta perbaikan, wajib isi catatan agar mitra tahu apa yang harus diperbaiki.',
  },
];
