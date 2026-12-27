-- =============================================================================
-- BANJARMASIN GREEN MARKET — DATA DUMMY DEMO & UAT (KOTA BANJARMASIN)
-- =============================================================================
-- Sesuai aturan UAS MPTI: seluruh akun, nomor telepon, dan dokumen di bawah ini
-- adalah DATA UJI/DUMMY FIKTIF, bukan data pribadi asli.
--
-- Hash kata sandi dummy menggunakan hash standar pengujian lokal (bcrypt untuk "password").
-- JANGAN gunakan hash/akun ini di server produksi publik.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. KATEGORI PRODUK (4 Kategori Awal)
-- -----------------------------------------------------------------------------
INSERT INTO kategori_produk (nama_kategori, deskripsi) VALUES
    ('Kompos', 'Pupuk kompos padat hasil pengomposan sampah organik rumah tangga dan pasar.'),
    ('Pupuk Cair', 'Pupuk organik cair (POC) dan eco-enzyme hasil fermentasi limbah organik.'),
    ('Pakan Maggot', 'Maggot BSF (Black Soldier Fly) segar maupun kering untuk pakan ikan dan unggas.'),
    ('Media Tanam', 'Campuran kompos matang, sekam, dan bahan organik siap pakai untuk tanaman hias dan urban farming.');

-- -----------------------------------------------------------------------------
-- 2. PENGGUNA DUMMY (1 Admin, 3 Penjual, 2 Pembeli)
-- -----------------------------------------------------------------------------
INSERT INTO pengguna (nama, email, no_telepon, kecamatan, kata_sandi_hash, peran, status_akun) VALUES
    ('Admin Pengelola BGM', 'admin@demo.bgm.id', '081100000001', 'Banjarmasin Tengah', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'aktif'),
    ('Siti Aminah (Demo)', 'bahagia@demo.bgm.id', '081100000002', 'Banjarmasin Barat', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'penjual', 'aktif'),
    ('Rahmat Hidayat (Demo)', 'sungaiandai@demo.bgm.id', '081100000003', 'Banjarmasin Utara', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'penjual', 'aktif'),
    ('Norhayati (Demo)', 'basirih@demo.bgm.id', '081100000004', 'Banjarmasin Selatan', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'penjual', 'aktif'),
    ('Budi Santoso (Demo)', 'pembeli1@demo.bgm.id', '081100000005', 'Banjarmasin Timur', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'pembeli', 'aktif'),
    ('Dewi Lestari (Demo)', 'pembeli2@demo.bgm.id', '081100000006', 'Banjarmasin Tengah', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'pembeli', 'aktif');

-- -----------------------------------------------------------------------------
-- 3. PROFIL PENJUAL (2 Terverifikasi, 1 Menunggu Verifikasi)
-- -----------------------------------------------------------------------------
INSERT INTO profil_penjual (id_pengguna, nama_usaha, jenis_usaha, deskripsi_usaha, alamat, kecamatan, latitude, longitude, status_verifikasi) VALUES
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'bahagia@demo.bgm.id'),
        'Bank Sampah IKM Bahagia Teluk Tiram',
        'bank_sampah',
        'Pengolah sampah organik kelurahan menjadi pupuk kompos matang dan media tanam siap pakai.',
        'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Kel. Teluk Tiram',
        'Banjarmasin Barat',
        -3.3267000,
        114.5784000,
        'terverifikasi'
    ),
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'sungaiandai@demo.bgm.id'),
        'KSM Hijau Sungai Andai',
        'ksm',
        'Kelompok Swadaya Masyarakat penghasil pupuk organik cair, eco-enzyme, dan pakan maggot BSF.',
        'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Kel. Sungai Andai',
        'Banjarmasin Utara',
        -3.2856000,
        114.6112000,
        'terverifikasi'
    ),
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'basirih@demo.bgm.id'),
        'UMKM Maggot Berkah Basirih',
        'umkm',
        'Budidaya maggot BSF skala rumahan dari sampah organik pasar tradisional.',
        'Jl. Gubernur Soebardjo Gg. Lestari No. 8, Kel. Basirih Selatan',
        'Banjarmasin Selatan',
        -3.3562000,
        114.5855000,
        'menunggu'
    );

-- -----------------------------------------------------------------------------
-- 4. VERIFIKASI PENJUAL
-- -----------------------------------------------------------------------------
INSERT INTO verifikasi_penjual (id_penjual, id_admin, dokumen_identitas, status, catatan, diajukan_pada, diputuskan_pada) VALUES
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_pengguna FROM pengguna WHERE email = 'admin@demo.bgm.id'),
        'verifications/dummy-sk-bank-sampah-bahagia.pdf',
        'disetujui',
        'Identitas pengurus dan surat keterangan bank sampah valid.',
        NOW() - INTERVAL '14 days',
        NOW() - INTERVAL '13 days'
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
        (SELECT id_pengguna FROM pengguna WHERE email = 'admin@demo.bgm.id'),
        'verifications/dummy-sk-ksm-sungai-andai.pdf',
        'disetujui',
        'Dokumen KSM lengkap dan alamat terkonfirmasi.',
        NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '9 days'
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'UMKM Maggot Berkah Basirih'),
        NULL,
        'verifications/dummy-identitas-umkm-basirih.pdf',
        'menunggu',
        NULL,
        NOW() - INTERVAL '1 day',
        NULL
    );

-- -----------------------------------------------------------------------------
-- 5. PRODUK (6 Tayang, 1 Menunggu Verifikasi, 1 Perlu Perbaikan)
-- -----------------------------------------------------------------------------
INSERT INTO produk (
    id_penjual, id_kategori, nama_produk, deskripsi, harga, satuan, stok,
    kondisi, mutu_produk, nomor_pendaftaran, kecamatan, alamat_pengambilan,
    status_tayang, catatan_verifikasi
) VALUES
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Kompos'),
        'Pupuk Kompos Organik Matang 10 kg',
        'Kompos hasil fermentasi daun kering dan sisa sayuran, sudah diayak halus.',
        25000.00, 'karung', 35.00,
        'Kering remah, siap tabur',
        'Warna cokelat kehitaman, tidak berbau busuk, bebas plastik, matang fermentasi 45 hari.',
        NULL,
        'Banjarmasin Barat',
        'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Kompos'),
        'Kompos Curah Halus untuk Kebun 5 kg',
        'Cocok untuk tanaman hias pot, cabai pekarangan, dan sayur hidroponik organik.',
        14000.00, 'karung', 50.00,
        'Halus dan bersih',
        'Tekstur gembur, kadar air terjaga ~30%, lolos ayakan 5 mm.',
        NULL,
        'Banjarmasin Barat',
        'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Media Tanam'),
        'Media Tanam Organik Siap Pakai 7 kg',
        'Campuran kompos matang, sekam bakar, dan cocopeat seimbang untuk pot.',
        20000.00, 'karung', 28.00,
        'Siap pakai',
        'Porositas baik, pH netral kisaran 6.5–7.0, bebas gulma.',
        NULL,
        'Banjarmasin Barat',
        'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Pupuk Cair'),
        'Pupuk Organik Cair (POC) Sayuran 1 Liter',
        'POC hasil fermentasi limbah buah dan sayuran dengan bioaktivator alami.',
        18000.00, 'botol', 40.00,
        'Cair tersegel rapi',
        'Aroma fermentasi segar (tape), encerkan 1:10 dengan air sebelum siram.',
        'DEMO-POC-KSM-001',
        'Banjarmasin Utara',
        'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Pakan Maggot'),
        'Maggot BSF Segar Pakan Ikan & Unggas',
        'Dipanen harian dari biopond organik, tinggi protein untuk lele, patin, dan ayam.',
        12000.00, 'kg', 25.00,
        'Segar hidup, panen pagi',
        'Ukuran seragam usia 14–16 hari, bersih dari sisa media.',
        NULL,
        'Banjarmasin Utara',
        'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Pakan Maggot'),
        'Maggot Kering Oven (Dried BSF) 500 gr',
        'Maggot kering higienis tahan simpan hingga 6 bulan untuk ikan hias dan burung.',
        35000.00, 'paket', 18.00,
        'Kering renyah kemasan klip',
        'Kadar air rendah, tidak berminyak berlebih, bebas pengawet.',
        NULL,
        'Banjarmasin Utara',
        'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        'tayang', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Pupuk Cair'),
        'Eco-Enzyme Serbaguna 1 Liter',
        'Hasil fermentasi kulit buah 90 hari untuk pupuk cair dan pembersih alami.',
        22000.00, 'botol', 15.00,
        'Cair matang fermentasi',
        'Warna cokelat kekuningan jernih, aroma jeruk fermentasi.',
        NULL,
        'Banjarmasin Utara',
        'Jl. Padat Karya Komp. Perdana Mandiri Blok B No. 4, Banjarmasin Utara',
        'menunggu_verifikasi', NULL
    ),
    (
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_kategori FROM kategori_produk WHERE nama_kategori = 'Kompos'),
        'Kompos Kasar Mulsa Kebun 15 kg',
        'Kompos semi-kasar untuk penutup permukaan tanah kebun buah.',
        28000.00, 'karung', 10.00,
        'Kasar lembap',
        'Belum diayak.',
        NULL,
        'Banjarmasin Barat',
        'Jl. Teluk Tiram Darat Gg. Bahagia No. 12, Banjarmasin Barat',
        'perlu_perbaikan',
        'Mohon tambahkan detail lama fermentasi dan unggah foto close-up tekstur kompos yang lebih terang.'
    );

-- -----------------------------------------------------------------------------
-- 6. FOTO PRODUK (Minimal 1 Foto Utama per Produk)
-- -----------------------------------------------------------------------------
INSERT INTO foto_produk (id_produk, url_foto, foto_utama, urutan)
SELECT
    p.id_produk,
    CASE k.nama_kategori
        WHEN 'Kompos' THEN '/images/products/kompos-matang.jpg'
        WHEN 'Pupuk Cair' THEN '/images/products/pupuk-cair.jpg'
        WHEN 'Pakan Maggot' THEN '/images/products/pakan-maggot.jpg'
        WHEN 'Media Tanam' THEN '/images/products/media-tanam.jpg'
        ELSE '/images/placeholder-product.svg'
    END,
    TRUE,
    1
FROM produk p
JOIN kategori_produk k ON p.id_kategori = k.id_kategori;

-- -----------------------------------------------------------------------------
-- 7. PERCAKAPAN & PESAN (Chat Terkait Produk & Chat Umum)
-- -----------------------------------------------------------------------------
INSERT INTO percakapan (id_pembeli, id_penjual, id_produk, dibuat_pada) VALUES
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'pembeli1@demo.bgm.id'),
        (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
        (SELECT id_produk FROM produk WHERE nama_produk = 'Pupuk Kompos Organik Matang 10 kg'),
        NOW() - INTERVAL '2 days'
    );

INSERT INTO pesan (id_percakapan, id_pengirim, isi_pesan, dikirim_pada, dibaca_pada) VALUES
    (
        (SELECT id_percakapan FROM percakapan LIMIT 1),
        (SELECT id_pengguna FROM pengguna WHERE email = 'pembeli1@demo.bgm.id'),
        'Halo Bu, apakah stok kompos 10 kg masih tersedia 5 karung untuk diambil besok pagi?',
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '2 days' + INTERVAL '10 minutes'
    ),
    (
        (SELECT id_percakapan FROM percakapan LIMIT 1),
        (SELECT id_pengguna FROM pengguna WHERE email = 'bahagia@demo.bgm.id'),
        'Halo Pak Budi, stok masih aman 35 karung. Besok bisa diambil di Bank Sampah Bahagia mulai jam 08.30 WITA.',
        NOW() - INTERVAL '2 days' + INTERVAL '15 minutes',
        NOW() - INTERVAL '2 days' + INTERVAL '20 minutes'
    );

-- -----------------------------------------------------------------------------
-- 8. PESANAN, ITEM PESANAN, PEMBAYARAN & ULASAN
-- -----------------------------------------------------------------------------

-- Pesanan 1: SELESAI (untuk demo ulasan)
INSERT INTO pesanan (
    kode_pesanan, id_pembeli, id_penjual, status_pesanan,
    metode_serah, titik_temu, jadwal_pengambilan, catatan, total_harga,
    dibuat_pada, diperbarui_pada
) VALUES (
    'BGM-20261210-0001',
    (SELECT id_pengguna FROM pengguna WHERE email = 'pembeli1@demo.bgm.id'),
    (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'Bank Sampah IKM Bahagia Teluk Tiram'),
    'selesai',
    'ambil_sendiri',
    'Bank Sampah IKM Bahagia, Jl. Teluk Tiram Darat Gg. Bahagia No. 12',
    NOW() - INTERVAL '5 days',
    'Diambil menggunakan pick-up kecil.',
    75000.00,
    NOW() - INTERVAL '7 days',
    NOW() - INTERVAL '5 days'
);

INSERT INTO item_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal) VALUES (
    (SELECT id_pesanan FROM pesanan WHERE kode_pesanan = 'BGM-20261210-0001'),
    (SELECT id_produk FROM produk WHERE nama_produk = 'Pupuk Kompos Organik Matang 10 kg'),
    3.00, 25000.00, 75000.00
);

INSERT INTO pembayaran (id_pesanan, metode_pembayaran, jumlah_bayar, status_pembayaran, id_transaksi_gateway, dibayar_pada, dibuat_pada) VALUES (
    (SELECT id_pesanan FROM pesanan WHERE kode_pesanan = 'BGM-20261210-0001'),
    'qris',
    75000.00,
    'berhasil',
    'SANDBOX-TRX-20261210-0001',
    NOW() - INTERVAL '6 days',
    NOW() - INTERVAL '6 days'
);

INSERT INTO ulasan (id_item, rating, komentar, dibuat_pada) VALUES (
    (SELECT ip.id_item FROM item_pesanan ip
     JOIN pesanan p ON p.id_pesanan = ip.id_pesanan
     WHERE p.kode_pesanan = 'BGM-20261210-0001' LIMIT 1),
    5,
    'Komposnya benar-benar halus, tidak bau, dan tanaman cabai saya cepat subur. Pengambilan juga mudah.',
    NOW() - INTERVAL '4 days'
);

-- Pesanan 2: DIAJUKAN (untuk demo penjual menyepakati pesanan)
INSERT INTO pesanan (
    kode_pesanan, id_pembeli, id_penjual, status_pesanan,
    catatan, total_harga, dibuat_pada, diperbarui_pada
) VALUES (
    'BGM-20261217-0002',
    (SELECT id_pengguna FROM pengguna WHERE email = 'pembeli2@demo.bgm.id'),
    (SELECT id_penjual FROM profil_penjual WHERE nama_usaha = 'KSM Hijau Sungai Andai'),
    'diajukan',
    'Mohon info apakah bisa ambil sore jam 16.00 WITA.',
    60000.00,
    NOW() - INTERVAL '3 hours',
    NOW() - INTERVAL '3 hours'
);

INSERT INTO item_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal) VALUES
    (
        (SELECT id_pesanan FROM pesanan WHERE kode_pesanan = 'BGM-20261217-0002'),
        (SELECT id_produk FROM produk WHERE nama_produk = 'Pupuk Organik Cair (POC) Sayuran 1 Liter'),
        2.00, 18000.00, 36000.00
    ),
    (
        (SELECT id_pesanan FROM pesanan WHERE kode_pesanan = 'BGM-20261217-0002'),
        (SELECT id_produk FROM produk WHERE nama_produk = 'Maggot BSF Segar Pakan Ikan & Unggas'),
        2.00, 12000.00, 24000.00
    );

-- -----------------------------------------------------------------------------
-- 9. LAPORAN KETIDAKSESUAIAN & NOTIFIKASI DUMMY
-- -----------------------------------------------------------------------------
INSERT INTO laporan_ketidaksesuaian (
    id_pelapor, id_produk, id_pesanan, jenis_masalah, deskripsi, status_laporan, dibuat_pada
) VALUES (
    (SELECT id_pengguna FROM pengguna WHERE email = 'pembeli2@demo.bgm.id'),
    (SELECT id_produk FROM produk WHERE nama_produk = 'Maggot BSF Segar Pakan Ikan & Unggas'),
    NULL,
    'info_menyesatkan',
    'Contoh laporan dummy untuk demo antrean moderasi admin: mohon lengkapi jam panen harian pada deskripsi.',
    'baru',
    NOW() - INTERVAL '5 hours'
);

INSERT INTO notifikasi (id_pengguna, jenis_notifikasi, judul, isi, id_referensi, dibuat_pada) VALUES
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'sungaiandai@demo.bgm.id'),
        'status_pesanan',
        'Pesanan baru perlu direspons',
        'Dewi Lestari mengajukan pesanan BGM-20261217-0002 senilai Rp 60.000.',
        (SELECT id_pesanan FROM pesanan WHERE kode_pesanan = 'BGM-20261217-0002'),
        NOW() - INTERVAL '3 hours'
    ),
    (
        (SELECT id_pengguna FROM pengguna WHERE email = 'bahagia@demo.bgm.id'),
        'hasil_produk',
        'Produk perlu perbaikan',
        'Admin meminta perbaikan pada produk "Kompos Kasar Mulsa Kebun 15 kg".',
        (SELECT id_produk FROM produk WHERE nama_produk = 'Kompos Kasar Mulsa Kebun 15 kg'),
        NOW() - INTERVAL '1 day'
    );

COMMIT;
