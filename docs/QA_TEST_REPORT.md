# Laporan Pengujian QA — Banjarmasin Green Market

Ringkasan hasil uji Bab V laporan UAS MPTI (24–27 Desember 2026). Rencana uji dan log pengerjaan ada di [QA_TEST_PLAN.md](./QA_TEST_PLAN.md).

## 5.1 Rencana Pengujian

Pengujian bertujuan memastikan bahwa seluruh kebutuhan fungsional FR-01 hingga FR-13 serta kebutuhan nonfungsional NFR-01, NFR-02, NFR-04, dan NFR-06 telah diimplementasikan sesuai rancangan, sekaligus mencatat defect yang ditemukan agar dapat ditindaklanjuti oleh tim pengembang. Pengujian dipimpin oleh anggota yang berperan sebagai QA, yaitu Ahmad Alif Pratama Putra, dengan berpedoman pada dokumen rencana pengujian QA_TEST_PLAN.md pada repositori proyek.

Metode yang digunakan adalah pengujian fungsional manual dengan pendekatan black-box testing berbasis skenario uji (test case) TC-01 hingga TC-14, ditambah pengujian kinerja dan responsivitas tampilan. Setiap skenario dijalankan sesuai langkah yang telah ditetapkan, kemudian hasil aktual dibandingkan dengan hasil yang diharapkan dan dibuktikan melalui tangkapan layar.

Pengujian dilaksanakan pada 24 hingga 27 Desember 2026 terhadap versi terbaru pada cabang utama repositori. Pengujian antarmuka dilakukan pada aplikasi Next.js dengan data mock menggunakan peramban Google Chrome pada tampilan desktop dan seluler, dengan bukti berupa tangkapan layar.

Selain itu, integrasi backend diuji dengan menjalankan API Bun dan Hono yang terhubung ke basis data PostgreSQL 16 berisi data dummy, lalu menjalankan alur TC-01 hingga TC-14 melalui permintaan API. Pengujian ini dilakukan pada lingkungan server, bukan pada laptop anggota tim, dan tidak melalui klik langsung pada halaman web.

Data uji yang digunakan seluruhnya merupakan data dummy yang tersedia pada berkas mock-store.js dan seed_dummy.sql, sehingga tidak ada data pribadi nyata yang tampil pada bukti pengujian. Akun uji untuk setiap peran disajikan pada Tabel 5.1.

**Tabel 5.1 Akun Uji Berdasarkan Peran**

| Peran | Email Uji | Kata Sandi | Keterangan |
| --- | --- | --- | --- |
| Pembeli 1 | pembeli1@demo.bgm.id | password | Budi Santoso (Banjarmasin Timur) |
| Pembeli 2 | pembeli2@demo.bgm.id | password | Dewi Lestari (Banjarmasin Tengah) |
| Penjual Terverifikasi 1 | bahagia@demo.bgm.id | password | Bank Sampah IKM Bahagia Teluk Tiram |
| Penjual Terverifikasi 2 | sungaiandai@demo.bgm.id | password | KSM Hijau Sungai Andai |
| Penjual Menunggu | basirih@demo.bgm.id | password | UMKM Maggot Berkah Basirih (belum terverifikasi) |
| Admin | admin@demo.bgm.id | password | Pengelola Platform BGM |

Seluruh akun pada Tabel 5.1 hanya digunakan untuk keperluan pengujian dan tidak berlaku pada lingkungan produksi.

## 5.2 Pengujian Fungsional dan Integrasi

Pengujian fungsional mencakup 14 skenario yang ditelusuri ke kebutuhan fungsional pada matriks keterlacakan. Skenario, langkah atau input, serta hasil yang diharapkan untuk setiap skenario disajikan pada Tabel 5.2.

**Tabel 5.2 Skenario Pengujian Fungsional**

| ID | Fitur (FR) | Langkah atau Input Uji | Hasil yang Diharapkan |
| --- | --- | --- | --- |
| TC-01 | Registrasi (FR-01) | Mendaftar dengan email baru, lalu mengulang dengan email pembeli1@demo.bgm.id | Pendaftaran pertama berhasil dan masuk sebagai pembeli; email ganda ditolak dengan pesan berbahasa Indonesia |
| TC-02 | Login dan hak akses (FR-01, NFR-04) | Masuk sebagai pembeli lalu membuka /admin/moderasi; keluar dari akun admin | Pembeli ditolak di /admin/moderasi; logout admin kembali ke beranda tanpa pengalihan yang salah |
| TC-03 | Katalog (FR-04) | Mencari "kompos" dengan filter Kecamatan Banjarmasin Barat | Hanya produk tayang yang sesuai ditampilkan; pesan empty state tampil bila hasil kosong |
| TC-04 | Detail produk (FR-04) | Membuka /produk/1, lalu menekan Ajukan Pesanan sebagai tamu | Galeri, peta OSM, dan tombol bagikan tampil; tamu diarahkan ke halaman masuk dengan kartu konteks produk |
| TC-05 | Verifikasi penjual (FR-02) | Mengajukan verifikasi, admin menolak dengan alasan, penjual mengajukan ulang, admin menyetujui | Status berubah dari menunggu, ditolak, menunggu, hingga terverifikasi; dasbor penjual terbuka |
| TC-06 | Kelola produk (FR-03) | Menambah produk, admin meminta perbaikan, penjual mengedit, admin menayangkan, penjual menonaktifkan | Produk tayang setelah disetujui admin; catatan perbaikan tampil; produk nonaktif hilang dari katalog tanpa terhapus |
| TC-07 | Hak akses penjual (FR-02, FR-03) | Masuk dengan akun penjual berstatus menunggu, lalu membuka /penjual/produk/tambah | Akses ditolak dengan pesan yang jelas dan tombol menuju halaman verifikasi |
| TC-08 | Chat (FR-05) | Memulai chat dari detail produk, mengirim pesan, lalu penjual membalas | Kartu konteks produk tampil di atas obrolan; penanda belum dibaca hilang; notifikasi pesan baru muncul |
| TC-09 | Pemesanan (FR-06) | Mengajukan pesanan, menambah produk lain dari penjual yang sama, dan mengisi jumlah melebihi stok | Jumlah melebihi stok ditolak; pesanan tersimpan berstatus diajukan dengan kode BGM |
| TC-10 | Proses pesanan penjual (FR-06) | Menyepakati pesanan, mengisi titik temu dan jadwal, lalu menandai diambil atau dikirim | Status berubah dari diajukan, disepakati, hingga diambil atau dikirim; titik temu tampil bagi pembeli |
| TC-11 | Pembayaran sandbox (FR-07) | Simulasi pembayaran QRIS gagal, lalu mencoba Virtual Account hingga berhasil | Kedua percobaan tercatat; status menjadi pembayaran berhasil; penjual melihat penanda Lunas |
| TC-12 | Penyelesaian dan ulasan (FR-06, FR-08) | Mengonfirmasi penerimaan, lalu memberi ulasan bintang 5 dan komentar | Status menjadi selesai; ulasan tampil di halaman produk; ulasan ganda ditolak |
| TC-13 | Pelaporan dan moderasi (FR-10, FR-12) | Pembeli melaporkan produk, admin menindaklanjuti dan menyelesaikan laporan | Status laporan berubah hingga selesai; catatan admin tampil bagi pembeli; notifikasi terkirim |
| TC-14 | Dasbor, notifikasi, dan panduan (FR-09, FR-11, FR-13) | Memeriksa rekap dasbor penjual, membuka notifikasi, dan membuka panduan | Rekap menghitung pesanan selesai; notifikasi yang dibuka tertandai dibaca; panduan dapat diakses |

Hasil aktual pada Tabel 5.3 merangkum bukti tangkapan layar pada lampiran laporan dan hasil pengujian API pada basis data PostgreSQL. Gambar L.x pada kolom Bukti merujuk ke Lampiran A laporan UAS (tidak disertakan di berkas ini).

**Tabel 5.3 Hasil Pengujian Fungsional**

| ID | Hasil Aktual | Status | Bukti |
| --- | --- | --- | --- |
| TC-01 | Akun baru berhasil dibuat sebagai pembeli; email ganda ditolak dengan pesan "Email sudah terdaftar. Silakan masuk dengan akun Anda." | Lulus | Gambar L.1, L.2 |
| TC-02 | Pembeli ditolak di halaman dan API admin; logout mencabut sesi sehingga akun tidak dapat dipakai lagi. | Lulus | Gambar L.3 |
| TC-03 | Pencarian "kompos" di Banjarmasin Barat menampilkan 3 produk; kata kunci tanpa hasil menampilkan pesan "Produk tidak ditemukan". | Lulus | Gambar L.4 |
| TC-04 | Galeri foto, tombol bagikan, dan pengalihan tamu ke halaman masuk dengan kartu konteks produk berjalan sesuai harapan. | Lulus | Gambar L.5, L.6 |
| TC-05 | Pengajuan pertama ditolak dengan alasan "Alamat tidak jelas", pengajuan ulang disetujui, dan dasbor penjual terbuka. | Lulus | Gambar L.7 s.d. L.9 |
| TC-06 | Produk tanpa foto ditolak; catatan perbaikan admin tampil; produk tayang setelah disetujui; produk nonaktif hilang dari katalog tanpa terhapus. | Lulus | Gambar L.10 s.d. L.13 |
| TC-07 | Muncul pesan "Verifikasi penjual diperlukan" dengan tombol "Lihat status verifikasi". | Lulus | Gambar L.14 |
| TC-08 | Kartu konteks produk tampil di atas obrolan; penanda belum dibaca hilang setelah percakapan dibuka. | Lulus | Gambar L.15 |
| TC-09 | Jumlah melebihi stok ditolak; pesanan tersimpan dengan kode BGM dan status Diajukan; stok berkurang. | Lulus | Gambar L.16, L.17 |
| TC-10 | Pesanan disepakati dengan titik temu dan jadwal, lalu ditandai diambil atau dikirim. | Lulus | Gambar L.18 |
| TC-11 | Riwayat mencatat QRIS gagal dan Virtual Account berhasil; penjual melihat status Lunas. | Lulus | Gambar L.19, L.18 |
| TC-12 | Status menjadi Selesai, ulasan tampil di halaman produk, dan ulasan ganda ditolak. | Lulus | Gambar L.20 s.d. L.22 |
| TC-13 | Laporan diproses hingga Selesai dan catatan admin tampil bagi pembeli. | Lulus | Gambar L.23 s.d. L.25 |
| TC-14 | Rekap dasbor, notifikasi, dan panduan berfungsi. Ditemukan pesanan Selesai yang belum dibayar (DEF-04). | Lulus dengan catatan | Gambar L.26 s.d. L.29 |

Berdasarkan Tabel 5.3, seluruh 14 skenario lulus. TC-14 diberi catatan karena menemukan DEF-04 yang dibahas pada Bagian 5.4.

Pengujian hak akses dilakukan melalui TC-02 dan TC-07. Pada TC-02, akun pembeli yang membuka halaman moderasi admin langsung ditolak, sehingga fungsi administrator tidak dapat diakses oleh peran lain. Pada TC-07, penjual yang belum terverifikasi tidak dapat menambah produk maupun membuka dasbor penjual sebelum disetujui admin. Kedua hasil tersebut menunjukkan bahwa pembatasan akses berdasarkan peran telah berjalan baik pada antarmuka maupun pada API, yang menolak akses tanpa masuk dengan kode 401 dan akses peran yang tidak sesuai dengan kode 403.

Dari sisi privasi, seluruh pengujian menggunakan akun dan data dummy, sehingga tidak ada data pribadi nyata yang tercantum pada tangkapan layar. Pembayaran hanya disimulasikan melalui mode sandbox tanpa menyimpan data kartu, sesuai batasan proyek pada Bab I.

## 5.3 Pengujian Kinerja dan Responsivitas

Pengujian kinerja mengacu pada NFR-02, yaitu halaman termuat paling lama 3 detik pada jaringan 4G. Pengukuran dilakukan pada tiga halaman, yaitu beranda, detail produk, dan dasbor penjual, masing-masing sebanyak tiga kali percobaan. Aplikasi dijalankan dalam bentuk build produksi dari salinan repositori proyek pada mode simulasi frontend.

Pengukuran dilakukan pada lingkungan server, bukan pada laptop anggota tim. Kondisi jaringan disimulasikan menggunakan profil Fast 4G pada Google Chrome dengan kecepatan unduh 4 Mbps, unggah 3 Mbps, dan latensi 20 ms, serta ukuran layar seluler 390 x 844 piksel. Waktu muat dihitung sejak halaman diminta hingga halaman selesai dimuat. Hasil pengukuran disajikan pada Tabel 5.4.

**Tabel 5.4 Hasil Pengujian Kinerja Halaman**

| Halaman | Percobaan 1 | Percobaan 2 | Percobaan 3 | Rata-rata | Status |
| --- | --- | --- | --- | --- | --- |
| Beranda | 0,51 detik | 0,47 detik | 0,47 detik | 0,48 detik | Memenuhi |
| Detail produk | 0,50 detik | 0,53 detik | 0,48 detik | 0,50 detik | Memenuhi |
| Dasbor penjual | 0,52 detik | 0,49 detik | 0,48 detik | 0,50 detik | Memenuhi |

Berdasarkan Tabel 5.4, ketiga halaman termuat rata-rata sekitar 0,5 detik, jauh di bawah target 3 detik. Pengukuran ini menggunakan data mock, sehingga belum mencakup waktu respons API dan basis data, dan hasilnya dapat berbeda pada perangkat dan jaringan 4G yang sebenarnya.

Pengujian responsivitas mengacu pada NFR-06, yaitu seluruh halaman nyaman digunakan pada lebar layar 360 hingga 430 piksel tanpa pergeseran horizontal. Pemeriksaan dilakukan pada ukuran layar iPhone 16 untuk halaman beranda, detail produk, dan dasbor penjual.

Ketiga halaman tersusun dalam satu kolom, seluruh teks dan tombol berada di dalam layar, dan tidak ditemukan pergeseran horizontal. Dengan demikian, tampilan seluler dinyatakan memenuhi NFR-06 untuk ukuran layar yang diuji.

## 5.4 Pencatatan Defect dan Pengujian Ulang

Selama pengembangan dan pengujian, tercatat lima defect. DEF-01 hingga DEF-03 ditemukan pada pengujian mandiri tim dan telah diperbaiki, sedangkan DEF-04 dan DEF-05 merupakan temuan baru. Rincian setiap defect disajikan pada Tabel 5.5.

> Catatan penomoran: berkas ini mengikuti penomoran laporan UAS. DEF-05 (foto produk) di sini dicatat sebagai DEF-04 pada [QA_TEST_PLAN.md](./QA_TEST_PLAN.md).

**Tabel 5.5 Daftar Defect**

| ID | Tanggal | Modul | Deskripsi Masalah | Prioritas |
| --- | --- | --- | --- | --- |
| DEF-01 | 18-12-2026 | Logout admin | Setelah keluar dari halaman admin, login berikutnya sebagai pembeli langsung diarahkan ke halaman admin yang terlarang. | Tinggi |
| DEF-02 | 18-12-2026 | Tombol antarmuka | Ikon pada tombol menumpuk di atas teks sehingga tombol pada detail produk dan chat terlihat terlalu tinggi. | Sedang |
| DEF-03 | 18-12-2026 | Pesanan masuk penjual | Penjual tidak dapat melihat status pembayaran pembeli, dan notifikasi pembayaran mengarah ke halaman yang salah. | Tinggi |
| DEF-04 | 27-12-2026 | Pesanan penjual | Pesanan yang belum dibayar dapat ditandai diambil atau dikirim lalu diselesaikan. Ditemukan pada TC-14 dan terulang pada pengujian API. | Tinggi |
| DEF-05 | 27-12-2026 | Foto produk | Foto produk bawaan data awal tidak tampil karena berkas gambar pengganti yang dirujuk tidak tersedia. | Rendah |

Tindak lanjut dan hasil uji ulang untuk setiap defect disajikan pada Tabel 5.6.

**Tabel 5.6 Perbaikan dan Pengujian Ulang Defect**

| ID | Penanggung Jawab | Perbaikan | Status |
| --- | --- | --- | --- |
| DEF-01 | Muhammad Ibnu Sina | Menambahkan penanda proses logout, validasi pengalihan sesuai peran, dan pembersihan data sesi saat berganti akun (commit 7b6d480). | Ditutup, lulus uji ulang |
| DEF-02 | Muhammad Ibnu Sina | Menghapus pembungkus berlebih pada komponen tombol dan merapikan tombol detail produk menjadi dua kolom (commit 79a27ca). | Ditutup, lulus uji ulang |
| DEF-03 | Muhammad Ibnu Sina | Menampilkan penanda dan detail pembayaran pada halaman pesanan masuk serta memperbaiki tujuan notifikasi (commit 3b3ab6c). | Ditutup, lulus uji ulang |
| DEF-04 | Tim pengembang | Usulan: mewajibkan status Lunas sebelum pesanan dapat ditandai diambil, dikirim, atau selesai. | Terbuka |
| DEF-05 | Tim pengembang | Data awal (`database/seed_dummy.sql`) kini merujuk ke gambar per kategori di `frontend/public/images/products/`. | Ditutup, lulus uji ulang |

DEF-01 hingga DEF-03 dan DEF-05 telah lulus uji ulang. DEF-04 masih terbuka dan perlu diprioritaskan karena berkaitan langsung dengan keabsahan transaksi pada FR-06 dan FR-07.

## 5.5 Simulasi User Acceptance Testing (UAT) Internal

User Acceptance Testing (UAT) internal dilaksanakan pada 27 Desember 2026 dengan tiga responden, masing-masing mewakili satu peran, yaitu pembeli, penjual, dan administrator. Setiap responden menjalankan tugas sesuai perannya, kemudian mengisi Google Form yang berisi status keberhasilan setiap tugas, enam pernyataan kepuasan dengan skala 1 sampai 5, serta kolom kendala dan saran. Rekap keberhasilan tugas disajikan pada Tabel 5.7.

**Tabel 5.7 Keberhasilan Tugas UAT per Peran**

| Peran | Tugas yang Diuji | Berhasil | Persentase |
| --- | --- | --- | --- |
| Pembeli | Mencari dan memfilter produk, melihat detail produk dan lokasi penjual, chat dengan penjual, mengajukan pesanan, membayar (sandbox), konfirmasi penerimaan dan memberi ulasan, melaporkan produk | 7 dari 7 | 100% |
| Penjual | Mengajukan verifikasi penjual, menambah dan mengubah produk, membalas chat pembeli, menyepakati pesanan dan mengatur titik temu, menandai pesanan diambil/dikirim, melihat dasbor dan notifikasi | 6 dari 6 | 100% |
| Administrator | Menyetujui atau menolak verifikasi penjual, memeriksa dan menayangkan produk, meminta perbaikan produk, menindaklanjuti laporan pembeli | 4 dari 4 | 100% |
| Total |  | 17 dari 17 | 100% |

Seluruh 17 tugas dinyatakan berhasil tanpa ada yang ditandai "Berhasil dengan kendala" maupun "Gagal".

Tingkat kepuasan dihitung dari rata-rata skor setiap pernyataan dibagi skor maksimal 5, lalu dikalikan 100%. Hasilnya disajikan pada Tabel 5.8.

**Tabel 5.8 Tingkat Kepuasan Responden UAT**

| Pernyataan | Pembeli | Penjual | Admin | Rata-rata | Kepuasan |
| --- | --- | --- | --- | --- | --- |
| Web mudah digunakan | 5 | 5 | 4 | 4,67 | 93,3% |
| Menu dan tombol mudah ditemukan | 5 | 4 | 4 | 4,33 | 86,7% |
| Bahasa dan pesan error mudah dipahami | 5 | 4 | 5 | 4,67 | 93,3% |
| Tampilan nyaman dilihat | 5 | 5 | 4 | 4,67 | 93,3% |
| Fitur sesuai dengan kebutuhan peran | 5 | 4 | 4 | 4,33 | 86,7% |
| Secara keseluruhan saya puas | 5 | 5 | 5 | 5,00 | 100% |
| Rata-rata keseluruhan | 5,00 | 4,50 | 4,33 | 4,61 | 92,2% |

Tingkat kepuasan keseluruhan mencapai 92,2%, sehingga melampaui target kepuasan 80%. Skor terendah terdapat pada pernyataan kemudahan menemukan menu dan tombol serta kesesuaian fitur dengan kebutuhan peran, yaitu 86,7%. Pada kolom kendala dan saran, tidak ada responden yang melaporkan kendala; satu responden menuliskan "aman" dan dua responden tidak mengisi. Oleh karena itu, tindak lanjut tetap difokuskan pada perbaikan DEF-04 pada Bagian 5.4.

## 5.6 Keterbatasan Pengujian

Hasil pengujian pada bab ini perlu dibaca dengan mempertimbangkan beberapa keterbatasan berikut.

1. Integrasi backend diuji melalui API pada lingkungan server, bukan melalui klik langsung pada halaman web. Pada mode terintegrasi, simulasi pembayaran juga hanya dapat diselesaikan melalui webhook.

2. Pengujian tampilan seluler hanya mencakup satu ukuran layar, yaitu iPhone 16.

3. Pengukuran kinerja menggunakan simulasi jaringan Fast 4G dengan data mock, sehingga belum mencerminkan kondisi nyata pengguna.

4. Data uji berupa data dummy sehingga belum menggambarkan jumlah dan variasi data pada penggunaan nyata.

5. Pengujian dinilai oleh anggota tim sendiri, sehingga hasilnya berpotensi bias.
