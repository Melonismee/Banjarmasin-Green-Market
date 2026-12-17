/**
 * Mock data & store persisten lokal untuk Banjarmasin Green Market.
 * Struktur field JSON diselaraskan 1:1 dengan docs/API_CONTRACT.md dan database/seed_dummy.sql.
 * Aktif ketika NEXT_PUBLIC_USE_MOCK_API="true".
 */

const STORAGE_KEY = 'bgm_mock_db_v2';

const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();
const hoursAgo = (hours) => new Date(Date.now() - hours * 3600000).toISOString();

export function createInitialMockDb() {
  return {
    kategori_produk: [
      { id_kategori: 1, nama_kategori: 'Kompos', deskripsi: 'Pupuk kompos padat hasil pengomposan sampah organik rumah tangga dan pasar.' },
      { id_kategori: 2, nama_kategori: 'Pupuk Cair', deskripsi: 'Pupuk organik cair (POC) dan eco-enzyme hasil fermentasi limbah organik.' },
      { id_kategori: 3, nama_kategori: 'Pakan Maggot', deskripsi: 'Maggot BSF segar maupun kering untuk pakan ikan dan unggas.' },
      { id_kategori: 4, nama_kategori: 'Media Tanam', deskripsi: 'Campuran kompos matang, sekam, dan bahan organik siap pakai.' },
    ],

    pengguna: [
      {
        id_pengguna: 1,
        nama: 'Admin Pengelola BGM',
        email: 'admin@demo.bgm.id',
        no_telepon: '081100000001',
        kecamatan: 'Banjarmasin Tengah',
        peran: 'admin',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(30),
        profil_penjual: null,
      },
      {
        id_pengguna: 2,
        nama: 'Siti Aminah (Demo)',
        email: 'bahagia@demo.bgm.id',
        no_telepon: '081100000002',
        kecamatan: 'Banjarmasin Barat',
        peran: 'penjual',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(20),
        profil_penjual: {
          id_penjual: 1,
          id_pengguna: 2,
          nama_usaha: 'Bank Sampah IKM Bahagia Teluk Tiram',
          jenis_usaha: 'bank_sampah',
          deskripsi_usaha: 'Pengolah sampah organik kelurahan menjadi pupuk kompos matang dan media tanam siap pakai.',
          alamat: 'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Kel. Teluk Tiram',
          kecamatan: 'Banjarmasin Barat',
          latitude: -3.3267,
          longitude: 114.5784,
          status_verifikasi: 'terverifikasi',
        },
      },
      {
        id_pengguna: 3,
        nama: 'Rahmat Hidayat (Demo)',
        email: 'sungaiandai@demo.bgm.id',
        no_telepon: '081100000003',
        kecamatan: 'Banjarmasin Utara',
        peran: 'penjual',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(15),
        profil_penjual: {
          id_penjual: 2,
          id_pengguna: 3,
          nama_usaha: 'KSM Hijau Sungai Andai',
          jenis_usaha: 'ksm',
          deskripsi_usaha: 'Kelompok Swadaya Masyarakat penghasil pupuk organik cair, eco-enzyme, dan pakan maggot BSF.',
          alamat: 'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Kel. Sungai Andai',
          kecamatan: 'Banjarmasin Utara',
          latitude: -3.2856,
          longitude: 114.6112,
          status_verifikasi: 'terverifikasi',
        },
      },
      {
        id_pengguna: 4,
        nama: 'Norhayati (Demo)',
        email: 'basirih@demo.bgm.id',
        no_telepon: '081100000004',
        kecamatan: 'Banjarmasin Selatan',
        peran: 'penjual',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(5),
        profil_penjual: {
          id_penjual: 3,
          id_pengguna: 4,
          nama_usaha: 'UMKM Maggot Berkah Basirih',
          jenis_usaha: 'umkm',
          deskripsi_usaha: 'Budidaya maggot BSF skala rumahan dari sampah organik pasar tradisional.',
          alamat: 'Jl. Gubernur Soebardjo Gg. Lestari No. 8, Kel. Basirih Selatan',
          kecamatan: 'Banjarmasin Selatan',
          latitude: -3.3562,
          longitude: 114.5855,
          status_verifikasi: 'menunggu',
        },
      },
      {
        id_pengguna: 5,
        nama: 'Budi Santoso (Demo)',
        email: 'pembeli1@demo.bgm.id',
        no_telepon: '081100000005',
        kecamatan: 'Banjarmasin Timur',
        peran: 'pembeli',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(12),
        profil_penjual: null,
      },
      {
        id_pengguna: 6,
        nama: 'Dewi Lestari (Demo)',
        email: 'pembeli2@demo.bgm.id',
        no_telepon: '081100000006',
        kecamatan: 'Banjarmasin Tengah',
        peran: 'pembeli',
        status_akun: 'aktif',
        dibuat_pada: daysAgo(8),
        profil_penjual: null,
      },
    ],

    verifikasi_penjual: [
      {
        id_verifikasi: 1,
        id_penjual: 1,
        id_admin: 1,
        dokumen_identitas: 'verifications/dummy-sk-bank-sampah-bahagia.pdf',
        status: 'disetujui',
        catatan: 'Identitas pengurus dan surat keterangan bank sampah valid.',
        diajukan_pada: daysAgo(14),
        diputuskan_pada: daysAgo(13),
      },
      {
        id_verifikasi: 2,
        id_penjual: 2,
        id_admin: 1,
        dokumen_identitas: 'verifications/dummy-sk-ksm-sungai-andai.pdf',
        status: 'disetujui',
        catatan: 'Dokumen KSM lengkap dan alamat terkonfirmasi.',
        diajukan_pada: daysAgo(10),
        diputuskan_pada: daysAgo(9),
      },
      {
        id_verifikasi: 3,
        id_penjual: 3,
        id_admin: null,
        dokumen_identitas: 'verifications/dummy-identitas-umkm-basirih.pdf',
        status: 'menunggu',
        catatan: null,
        diajukan_pada: daysAgo(1),
        diputuskan_pada: null,
      },
    ],

    produk: [
      {
        id_produk: 1,
        id_penjual: 1,
        id_kategori: 1,
        nama_produk: 'Pupuk Kompos Organik Matang 10 kg',
        deskripsi: 'Kompos hasil fermentasi daun kering dan sisa sayuran, sudah diayak halus dan siap digunakan untuk tanaman pot maupun kebun.',
        harga: 25000,
        satuan: 'karung',
        stok: 35,
        kondisi: 'Kering remah, siap tabur',
        mutu_produk: 'Warna cokelat kehitaman, tidak berbau busuk, bebas plastik, matang fermentasi 45 hari.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Barat',
        alamat_pengambilan: 'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(12),
        fotos: [
          { id_foto: 1, url_foto: '/images/products/kompos-matang.jpg', foto_utama: true, urutan: 1 },
          { id_foto: 101, url_foto: '/images/products/media-tanam.jpg', foto_utama: false, urutan: 2 },
        ],
      },
      {
        id_produk: 2,
        id_penjual: 1,
        id_kategori: 1,
        nama_produk: 'Kompos Curah Halus untuk Kebun 5 kg',
        deskripsi: 'Cocok untuk tanaman hias pot, cabai pekarangan, dan sayur organik rumahan.',
        harga: 14000,
        satuan: 'karung',
        stok: 50,
        kondisi: 'Halus dan bersih',
        mutu_produk: 'Tekstur gembur, kadar air terjaga sekitar 30%, lolos ayakan 5 mm.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Barat',
        alamat_pengambilan: 'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(11),
        fotos: [{ id_foto: 2, url_foto: '/images/products/kompos-matang.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 3,
        id_penjual: 1,
        id_kategori: 4,
        nama_produk: 'Media Tanam Organik Siap Pakai 7 kg',
        deskripsi: 'Campuran kompos matang, sekam bakar, dan cocopeat seimbang untuk tanaman hias dan pembibitan.',
        harga: 20000,
        satuan: 'karung',
        stok: 28,
        kondisi: 'Siap pakai',
        mutu_produk: 'Porositas baik, pH netral kisaran 6,5 sampai 7,0, bebas gulma.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Barat',
        alamat_pengambilan: 'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(10),
        fotos: [{ id_foto: 3, url_foto: '/images/products/media-tanam.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 4,
        id_penjual: 2,
        id_kategori: 2,
        nama_produk: 'Pupuk Organik Cair (POC) Sayuran 1 Liter',
        deskripsi: 'POC hasil fermentasi limbah buah dan sayuran dengan bioaktivator alami untuk menyuburkan daun dan buah.',
        harga: 18000,
        satuan: 'botol',
        stok: 40,
        kondisi: 'Cair tersegel rapi',
        mutu_produk: 'Aroma fermentasi segar, encerkan 1 banding 10 dengan air sebelum disiram.',
        nomor_pendaftaran: 'DEMO-POC-KSM-001',
        kecamatan: 'Banjarmasin Utara',
        alamat_pengambilan: 'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(9),
        fotos: [{ id_foto: 4, url_foto: '/images/products/pupuk-cair.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 5,
        id_penjual: 2,
        id_kategori: 3,
        nama_produk: 'Maggot BSF Segar Pakan Ikan dan Unggas',
        deskripsi: 'Dipanen harian dari biopond organik, tinggi protein untuk lele, patin, dan ayam.',
        harga: 12000,
        satuan: 'kg',
        stok: 25,
        kondisi: 'Segar hidup, panen pagi',
        mutu_produk: 'Ukuran seragam usia 14 sampai 16 hari, bersih dari sisa media.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Utara',
        alamat_pengambilan: 'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(8),
        fotos: [{ id_foto: 5, url_foto: '/images/products/pakan-maggot.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 6,
        id_penjual: 2,
        id_kategori: 3,
        nama_produk: 'Maggot Kering Oven (Dried BSF) 500 gr',
        deskripsi: 'Maggot kering higienis tahan simpan hingga 6 bulan untuk ikan hias dan burung.',
        harga: 35000,
        satuan: 'paket',
        stok: 18,
        kondisi: 'Kering renyah kemasan klip',
        mutu_produk: 'Kadar air rendah, tidak berminyak berlebih, bebas pengawet.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Utara',
        alamat_pengambilan: 'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        status_tayang: 'tayang',
        catatan_verifikasi: null,
        dibuat_pada: daysAgo(7),
        fotos: [{ id_foto: 6, url_foto: '/images/products/pakan-maggot.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 7,
        id_penjual: 2,
        id_kategori: 2,
        nama_produk: 'Eco-Enzyme Serbaguna 1 Liter',
        deskripsi: 'Hasil fermentasi kulit buah 90 hari untuk pupuk cair dan pembersih alami ramah lingkungan.',
        harga: 22000,
        satuan: 'botol',
        stok: 15,
        kondisi: 'Cair matang fermentasi',
        mutu_produk: 'Warna cokelat kekuningan jernih, aroma jeruk fermentasi.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Utara',
        alamat_pengambilan: 'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        status_tayang: 'menunggu_verifikasi',
        catatan_verifikasi: null,
        dibuat_pada: hoursAgo(12),
        fotos: [{ id_foto: 7, url_foto: '/images/products/pupuk-cair.jpg', foto_utama: true, urutan: 1 }],
      },
      {
        id_produk: 8,
        id_penjual: 1,
        id_kategori: 1,
        nama_produk: 'Kompos Kasar Mulsa Kebun 15 kg',
        deskripsi: 'Kompos semi-kasar untuk penutup permukaan tanah kebun buah.',
        harga: 28000,
        satuan: 'karung',
        stok: 10,
        kondisi: 'Kasar lembap',
        mutu_produk: 'Belum diayak.',
        nomor_pendaftaran: null,
        kecamatan: 'Banjarmasin Barat',
        alamat_pengambilan: 'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        status_tayang: 'perlu_perbaikan',
        catatan_verifikasi: 'Mohon tambahkan detail lama fermentasi dan unggah foto close-up tekstur kompos yang lebih terang.',
        dibuat_pada: daysAgo(2),
        fotos: [{ id_foto: 8, url_foto: '/images/products/kompos-matang.jpg', foto_utama: true, urutan: 1 }],
      },
    ],

    percakapan: [
      {
        id_percakapan: 1,
        id_pembeli: 5,
        id_penjual: 1,
        id_produk: 1,
        dibuat_pada: daysAgo(2),
      },
    ],

    pesan: [
      {
        id_pesan: 1,
        id_percakapan: 1,
        id_pengirim: 5,
        isi_pesan: 'Halo Bu, apakah stok kompos 10 kg masih tersedia 5 karung untuk diambil besok pagi?',
        dikirim_pada: daysAgo(2),
        dibaca_pada: daysAgo(2),
      },
      {
        id_pesan: 2,
        id_percakapan: 1,
        id_pengirim: 2,
        isi_pesan: 'Halo Pak Budi, stok masih aman 35 karung. Besok bisa diambil di Bank Sampah Bahagia mulai jam 08.30 WITA.',
        dikirim_pada: hoursAgo(47),
        dibaca_pada: hoursAgo(46),
      },
    ],

    pesanan: [
      {
        id_pesanan: 1,
        kode_pesanan: 'BGM-20261210-0001',
        id_pembeli: 5,
        id_penjual: 1,
        status_pesanan: 'selesai',
        metode_serah: 'ambil_sendiri',
        titik_temu: 'Bank Sampah IKM Bahagia, Jl. Teluk Tiram Darat Gg. Bahagia No. 12',
        jadwal_pengambilan: daysAgo(5),
        catatan: 'Diambil menggunakan mobil bak kecil.',
        total_harga: 75000,
        dibuat_pada: daysAgo(7),
        diperbarui_pada: daysAgo(5),
        items: [
          { id_item: 1, id_produk: 1, jumlah: 3, harga_satuan: 25000, subtotal: 75000 },
        ],
      },
      {
        id_pesanan: 2,
        kode_pesanan: 'BGM-20261217-0002',
        id_pembeli: 6,
        id_penjual: 2,
        status_pesanan: 'diajukan',
        metode_serah: null,
        titik_temu: null,
        jadwal_pengambilan: null,
        catatan: 'Mohon info apakah bisa ambil sore jam 16.00 WITA.',
        total_harga: 60000,
        dibuat_pada: hoursAgo(3),
        diperbarui_pada: hoursAgo(3),
        items: [
          { id_item: 2, id_produk: 4, jumlah: 2, harga_satuan: 18000, subtotal: 36000 },
          { id_item: 3, id_produk: 5, jumlah: 2, harga_satuan: 12000, subtotal: 24000 },
        ],
      },
    ],

    pembayaran: [
      {
        id_pembayaran: 1,
        id_pesanan: 1,
        metode_pembayaran: 'qris',
        jumlah_bayar: 75000,
        status_pembayaran: 'berhasil',
        id_transaksi_gateway: 'SANDBOX-TRX-20261210-0001',
        dibayar_pada: daysAgo(6),
        dibuat_pada: daysAgo(6),
      },
    ],

    ulasan: [
      {
        id_ulasan: 1,
        id_item: 1,
        id_produk: 1,
        id_pembeli: 5,
        rating: 5,
        komentar: 'Komposnya benar-benar halus, tidak bau, dan tanaman cabai saya cepat subur. Pengambilan juga mudah.',
        dibuat_pada: daysAgo(4),
      },
    ],

    laporan_ketidaksesuaian: [
      {
        id_laporan: 1,
        id_pelapor: 6,
        id_produk: 5,
        id_pesanan: null,
        id_penangan: null,
        jenis_masalah: 'info_menyesatkan',
        deskripsi: 'Contoh laporan dummy untuk demo antrean moderasi admin: mohon lengkapi jam panen harian pada deskripsi.',
        foto_bukti: null,
        status_laporan: 'baru',
        catatan_admin: null,
        dibuat_pada: hoursAgo(5),
        selesai_pada: null,
      },
    ],

    notifikasi: [
      {
        id_notifikasi: 1,
        id_pengguna: 3,
        jenis_notifikasi: 'status_pesanan',
        judul: 'Pesanan baru perlu direspons',
        isi: 'Dewi Lestari mengajukan pesanan BGM-20261217-0002 senilai Rp 60.000.',
        id_referensi: 2,
        dibaca_pada: null,
        dibuat_pada: hoursAgo(3),
      },
      {
        id_notifikasi: 2,
        id_pengguna: 2,
        jenis_notifikasi: 'hasil_produk',
        judul: 'Produk perlu perbaikan',
        isi: 'Admin meminta perbaikan pada produk Kompos Kasar Mulsa Kebun 15 kg.',
        id_referensi: 8,
        dibaca_pada: null,
        dibuat_pada: daysAgo(1),
      },
    ],
  };
}

let memoryDb = null;

export function getMockDb() {
  if (typeof window === 'undefined') {
    if (!memoryDb) memoryDb = createInitialMockDb();
    return memoryDb;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      memoryDb = JSON.parse(raw);
      return memoryDb;
    }
  } catch {
    // Fallback ke memoryDb
  }

  memoryDb = createInitialMockDb();
  saveMockDb(memoryDb);
  return memoryDb;
}

export function saveMockDb(db) {
  memoryDb = db;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Abaikan error storage
    }
  }
}

export function resetMockDb() {
  const fresh = createInitialMockDb();
  saveMockDb(fresh);
  return fresh;
}

export function nextId(items, key) {
  return items.reduce((max, item) => Math.max(max, Number(item[key] || 0)), 0) + 1;
}

export function mockDelay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
