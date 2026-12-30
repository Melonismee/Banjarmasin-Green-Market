# Product Requirements Document (PRD) — Banjarmasin Green Market

| Atribut | Keterangan |
| --- | --- |
| **Nama Produk** | Banjarmasin Green Market (Pasar Digital Limbah Organik & Produk Daur Ulang Banjarmasin) |
| **Versi Dokumen** | `1.0.0` (Baseline UTS & Desain Sistem → Implementasi UAS) |
| **Pemilik Dokumen** | Kelompok 5 — S1 Teknologi Informasi, Universitas Lambung Mangkurat |
| **Disusun Untuk** | Penyelarasan Frontend (`Muhammad Ibnu Sina`), Backend (`Achmad Reihan Alfaiz`), Database (`Nadya Ramadhani`), System Analyst/QA (`Ahmad Alif Pratama Putra`), dan PM (`Amanda Arva Safaraya`) |
| **Dokumen Referensi** | `Proposal UTS Kelompok 5_Banjarmasin_Green_Market.pdf`, `Makalah Kelompok 5_Analisis dan Desain Banjarmasin Green Market.pdf`, `UAS MPT.pdf` |

---

## 1. Ringkasan Eksekutif & Latar Belakang Masalah

Penutupan **TPAS Basirih** sejak 1 Februari 2025 menempatkan Kota Banjarmasin dalam status **tanggap darurat sampah**. Dari total timbulan sekitar **600–650 ton/hari** (dengan komposisi sampah organik >50% di Banjarmasin dan 47,2% di Kalimantan Selatan), armada kota hanya diizinkan membuang sekitar **105 ton/hari (~18%)** ke TPA Regional Banjarbakula.

Pemerintah kota mendorong pengaktifan **435 bank sampah terdaftar**, namun kurang dari **200 unit** yang aktif. Studi kasus pada **Bank Sampah IKM Bahagia (Kelurahan Teluk Tiram)** menunjukkan potensi bahan organik sebesar **768 kg/hari**, tetapi produksi kompos baru mencapai **4–8 kg/hari** karena pemasaran masih dari mulut ke mulut di lingkungan sekitar, mutu belum terstandar, dan modal terbatas (Rp1–3 juta). Ketika kelompok tersebut dibekali pemasaran digital, pendapatan anggota meningkat hingga **7 kali lipat**.

### Akar Masalah yang Diselesaikan
1. **Pemasaran terbatas**: Penjualan masih mulut ke mulut tanpa kanal digital lintas kelurahan/kecamatan.
2. **Kepercayaan & mutu tidak seragam**: Pembeli di luar lingkungan tidak dapat menilai mutu, stok, foto asli, maupun keandalan penjual.
3. **Literasi digital & administrasi terbatas**: Mayoritas pengelola bank sampah memiliki pendidikan dasar–menengah (50% SD, 30% SMP, 20% SMA) dan pencatatan usaha sederhana.
4. **Kelembagaan terfragmentasi**: Pengolah limbah berjalan sendiri-sendiri tanpa data agregat untuk pembinaan DLH & Dinas Koperasi/UMKM.

### Solusi Produk
**Banjarmasin Green Market** adalah marketplace berbasis web (*multi-vendor*, responsif, tanpa instalasi aplikasi) yang menyediakan:
- Katalog produk olahan limbah organik dengan **format informasi wajib & foto asli** yang diverifikasi admin sebelum tayang.
- **Verifikasi identitas penjual** (Bank Sampah, KSM, UMKM) lengkap dengan lencana terverifikasi.
- **Chat negosiasi** terintegrasi, **pemesanan per penjual** dengan pelacakan status, **peta titik temu pengambilan** (Leaflet + OpenStreetMap), serta dukungan **konfirmasi pembayaran** (*payment gateway* mode *sandbox*).
- **Ulasan & rating per barang**, **pelaporan ketidaksesuaian**, **dashboard penjual**, dan **dashboard admin/moderasi**.

---

## 2. Tujuan Proyek (SMART) & Kriteria Keberhasilan

### 2.1 Tujuan SMART
1. **Specific**: Membangun platform web marketplace *multi-vendor* khusus produk olahan limbah organik Kota Banjarmasin (kompos, pupuk, pakan maggot) mencakup FR-01 hingga FR-13.
2. **Measurable**: 100% kebutuhan prioritas **Must** lulus UAT; minimal 5 mitra bank sampah/UMKM terverifikasi, 15 produk terverifikasi, dan 10 transaksi selesai pada masa uji coba; CSAT ≥ 80%; uptime ≥ 99%/bulan; muat halaman utama ≤ 3 detik pada jaringan 4G; 8 dari 10 peserta pelatihan mampu memasang produk mandiri ≤ 10 menit.
3. **Achievable**: Menggunakan stack terbuka tanpa lisensi berbayar (Next.js, Bun + Hono, PostgreSQL, Leaflet + OSM, Let's Encrypt) dengan jalur kritis CPM 100 hari kerja dari kapasitas 130 hari kerja. *(Backend dialihkan dari baseline UTS Laravel ke Bun via `CR-05`.)*
4. **Relevant**: Mendukung pengurangan sampah organik dari sumber dan penguatan ekonomi sirkular bank sampah (Permen LHK No. 14 Tahun 2021).
5. **Time-bound**: Diselesaikan dalam 6 bulan (6 milestone M1–M6) dengan anggaran maksimal Rp200.035.000 (untuk UAS: prototipe fungsional dapat didemonstrasikan pada lingkungan lokal/staging/hosting).

### 2.2 Target KPI & Kriteria Keberhasilan (Success Criteria)

| Dimensi | Target Baseline UTS | Metode Verifikasi |
| --- | --- | --- |
| **Deliverable** | 100% fitur prioritas **Must** selesai & dapat didemonstrasikan | System Integration Testing, demo alur utama |
| **Kualitas Teknis** | Page load ≤ 3 detik (4G), uptime ≥ 99%/bulan, 0 *critical bug*, 0 kebocoran data | Lighthouse/4G test, QA Test Report (min. 10 test case untuk UAS) |
| **Usability & Adopsi** | ≥ 8/10 penjual baru pasang 1 produk mandiri ≤ 10 menit; CSAT ≥ 80% | Uji pasang produk, survei CSAT, Berita Acara UAT |
| **Adopsi Pilot** | ≥ 5 mitra aktif, ≥ 15 produk lolos kurasi, ≥ 10 transaksi selesai | Data statistik Dashboard Admin |
| **Jadwal & Biaya** | ≤ 130 hari kerja (CPM 100 hari), biaya ≤ Rp200.035.000 | Gantt Chart, Cost Baseline, Change Log |

---

## 3. Ruang Lingkup Produk (Scope)

### 3.1 Termasuk dalam Ruang Lingkup (*In-Scope*)
- Registrasi, login, dan pengelolaan profil akun (`pembeli`, `penjual`, `admin`).
- Pengajuan dan verifikasi identitas penjual (Bank Sampah, KSM, UMKM) beserta penanda **Penjual Terverifikasi**.
- Pendaftaran, edit, penonaktifan, dan kurasi produk olahan limbah organik (**kompos, pupuk cair/padat, pakan maggot**) dengan format wajib (jenis, stok/volume, harga, satuan, kondisi, info mutu, foto asli min. 1, kecamatan, alamat, nomor pendaftaran opsional).
- Katalog publik dengan pencarian kata kunci, filter kategori/jenis, rentang harga, dan **kecamatan Kota Banjarmasin**, plus tautan produk yang mudah dibagikan ke WhatsApp/media sosial.
- Chat negosiasi langsung antara pembeli dan penjual (bisa dimulai dari halaman produk dengan *product card* konteks, atau langsung ke penjual).
- Pemesanan *single-seller per order* (jika membeli dari penjual berbeda, dipisah menjadi pesanan berbeda) dengan pelacakan status: `diajukan` → `disepakati` → `diambil_dikirim` → `selesai` (atau `dibatalkan`).
- Tampilan peta titik temu pengambilan berbasis **Leaflet + OpenStreetMap**.
- Konfirmasi pembayaran terintegrasi **Payment Gateway (mode sandbox)** beserta webhook pembaruan status dan riwayat percobaan pembayaran.
- Rating (1–5) dan ulasan per item pesanan yang telah berstatus `selesai`.
- Pelaporan ketidaksesuaian produk oleh pembeli (terkait pesanan atau produk umum) beserta foto bukti dan tindak lanjut admin.
- Dashboard Penjual (pesanan perlu direspons, stok produk, rekap penjualan sederhana) dan Dashboard Admin (antrean verifikasi penjual, pemeriksaan produk, moderasi laporan, statistik platform).
- Notifikasi dalam aplikasi (*in-app*) + email transaksional (Brevo).
- Halaman Panduan Penggunaan & *onboarding* untuk pengguna baru.

### 3.2 Di Luar Ruang Lingkup (*Out-of-Scope*)
- Penyediaan armada truk/kurir logistik fisik mandiri (pengambilan/pengiriman disepakati langsung penjual–pembeli).
- Penanganan **limbah B3** (bahan berbahaya dan beracun) serta **limbah mentah industri** (termasuk serbuk kayu mentah — dicadangkan untuk pengembangan lanjutan).
- Transaksi dan pengiriman di luar wilayah **Kota Banjarmasin**.
- Akun login khusus untuk instansi pembina (DLH & Dinas Koperasi/UMKM menerima laporan melalui admin/ekspor statistik; peran `pembina` disiapkan sebagai ekstensi masa depan).
- Aplikasi mobile *native* (Android/iOS terpisah).
- **Ekspor laporan penjualan ke Excel (CR-01)**: Dicatat sebagai simulasi *Change Request* yang **ditunda** ke fase pengembangan berikutnya kecuali disetujui melalui *Change Log* formal.

---

## 4. Pengguna & Persona Utama

| Peran (`peran`) | Contoh Pengguna | Tujuan Utama | Kebutuhan Khusus |
| --- | --- | --- | --- |
| **Guest (Pengunjung)** | Warga, calon pembeli | Melihat katalog, mencari & memfilter produk, membaca detail produk & panduan | Bisa melihat katalog tanpa login; diarahkan login saat klik *Ajukan Pesanan*, *Chat*, atau *Laporkan* |
| **Pembeli** (`pembeli`) | Petani perkotaan, penghobi tanaman hias, peternak, UMKM, warga | Mencari produk terpercaya, negosiasi via chat, memesan, membayar, mengulas, melapor jika tidak sesuai | Transparansi mutu, verifikasi penjual, titik temu jelas di peta |
| **Penjual** (`penjual`) | Bank Sampah (mis. IKM Bahagia Teluk Tiram), KSM, UMKM pengolah | Mengajukan verifikasi mitra, mengunggah produk, merespons chat & pesanan, memantau stok & rekap | Bahasa Indonesia sederhana, langkah linear, minim istilah teknis, mudah dipakai dari HP |
| **Admin** (`admin`) | Pengelola platform (Tim/Mitra) | Memverifikasi identitas penjual, mengkurasi produk sebelum tayang, menangani laporan, memantau statistik untuk DLH & Diskop UMKM | Antrean terurut (FIFO/terlama dulu), kolom catatan penolakan/perbaikan yang jelas |

---

## 5. Kebutuhan Fungsional (Functional Requirements)

> Acuan prioritas MoSCoW dan pemetaan peran menggunakan Tabel 2.2 `Makalah Analisis & Desain` (yang telah mengoreksi pergeseran kolom peran pada Proposal UTS).

| ID | Kebutuhan Fungsional | Aktor | Prioritas | Modul Terkait | Kriteria Penerimaan (*Acceptance Criteria*) |
| --- | --- | --- | --- | --- | --- |
| **FR-01** | Registrasi, login, dan pengelolaan profil pengguna | Pembeli, Penjual, Admin | **Must** | Modul Autentikasi | - Email unik, validasi format email & panjang sandi min. 8 karakter.<br>- Sandi di-hash (bcrypt/Argon2id via `Bun.password`), autentikasi *opaque bearer token* (`personal_access_tokens`).<br>- Pengguna dapat memperbarui nama & nomor telepon pada *Profil Saya*. |
| **FR-02** | Verifikasi identitas penjual oleh admin & penanda penjual terverifikasi | Penjual, Admin | **Must** | Modul Verifikasi | - Calon penjual mengisi identitas mitra (nama usaha, jenis mitra, kecamatan, alamat, koordinat peta, dokumen identitas).<br>- Status awal `menunggu`; admin dapat menyetujui (`terverifikasi`) atau menolak (`ditolak`) dengan alasan wajib.<br>- Penjual yang ditolak dapat memperbaiki data & mengajukan ulang (riwayat tersimpan).<br>- Lencana **Penjual Terverifikasi** tampil di katalog, detail produk, dan chat. |
| **FR-03** | Pendaftaran, edit, & penonaktifan produk dengan format wajib | Penjual | **Must** | Modul Produk | - Hanya penjual berstatus `terverifikasi` yang dapat menambah produk.<br>- Field wajib: nama produk, kategori, harga (≥ 0), satuan, stok (≥ 0), kondisi, info mutu, kecamatan, alamat pengambilan, minimal **1 foto asli** (dikompres otomatis).<br>- Field opsional: `nomor_pendaftaran` (Permentan 01/2019).<br>- Produk baru masuk status `menunggu_verifikasi` sebelum tayang.<br>- Produk yang pernah dipesan **tidak dihapus permanen**, melainkan diubah ke `nonaktif`. |
| **FR-04** | Katalog, pencarian, dan filter produk | Pembeli, Guest | **Must** | Modul Katalog | - Hanya menampilkan produk dengan `status_tayang = 'tayang'`.<br>- Pencarian kata kunci pada nama/deskripsi/jenis produk.<br>- Filter berdasarkan kategori, rentang harga (min–maks), dan kecamatan (5 kecamatan Kota Banjarmasin).<br>- Urutkan (paling relevan, terbaru, harga terendah/tertinggi) & paginasi.<br>- Halaman detail produk menampilkan galeri foto, info mutu, rating/ulasan, status verifikasi penjual, dan tombol *Ajukan Pesanan*, *Chat Penjual*, *Laporkan Produk*, serta tombol bagikan tautan. |
| **FR-05** | Chat antara pembeli dan penjual untuk negosiasi | Pembeli, Penjual | **Must** | Modul Komunikasi | - Pembeli bisa memulai chat dari halaman detail produk (menampilkan *product card* konteks) atau langsung memilih penjual.<br>- Daftar percakapan menampilkan nama mitra, cuplikan pesan terakhir, waktu, dan indikator belum dibaca.<br>- Pesan mencatat `dikirim_pada` dan `dibaca_pada`. |
| **FR-06** | Pemesanan dan pencatatan transaksi dengan pelacakan status | Pembeli, Penjual | **Must** | Modul Pesanan | - Satu pesanan terikat pada **satu penjual**; pembeli dapat menambah produk lain dari penjual yang sama dalam satu pengajuan.<br>- Validasi jumlah ≤ stok tersedia; sistem mengunci `harga_satuan`, `subtotal`, dan `total_harga` saat pesanan dibuat (*price snapshot*).<br>- Status transaksi: `diajukan` → `disepakati` → `diambil_dikirim` → `selesai` (atau `dibatalkan`).<br>- Saat menyepakati, penjual melengkapi titik temu & jadwal pengambilan (tampil di peta Leaflet + OSM).<br>- Pembeli mengonfirmasi penerimaan agar status menjadi `selesai`. |
| **FR-07** | Konfirmasi pembayaran melalui *payment gateway* | Pembeli, Penjual | **Should** | Modul Pembayaran | - Tersedia untuk pesanan berstatus `disepakati`.<br>- Menginisiasi pembayaran ke *Payment Gateway* (mode *sandbox*) dan menyimpan `id_transaksi_gateway`.<br>- Mendukung percobaan ulang jika pembayaran sebelumnya `gagal` atau `kedaluwarsa` tanpa menghapus riwayat.<br>- Pembaruan status otomatis melalui endpoint *webhook* (signature terverifikasi). |
| **FR-08** | Rating dan ulasan pembeli per barang | Pembeli | **Must** | Modul Ulasan | - Hanya dapat diberikan oleh pembeli pemilik pesanan ketika `status_pesanan = 'selesai'`.<br>- Maksimal **1 ulasan per `item_pesanan`** (rating 1–5 + komentar opsional).<br>- Setelah dikirim, tombol berubah dari *Beri Ulasan* menjadi *Lihat Ulasan*, dan rata-rata rating produk/penjual terbarui. |
| **FR-09** | Dashboard penjual (stok, pesanan, rekap penjualan) | Penjual | **Should** | Modul Dashboard Penjual | - Menampilkan tabel pesanan masuk yang perlu direspons (*Diajukan*), ringkasan persediaan produk & stok, serta rekap penjualan sederhana (total penjualan selesai, jumlah pesanan selesai, jumlah produk tayang). |
| **FR-10** | Dashboard admin (verifikasi akun & produk, moderasi, statistik) | Admin | **Must** | Modul Moderasi | - Menampilkan ringkasan antrean yang perlu ditindaklanjuti (verifikasi penjual, pemeriksaan produk, laporan pembeli) dengan penanda pengajuan terlama.<br>- Tab verifikasi Penjual, Produk, dan Laporan.<br>- Statistik platform per periode (mitra terverifikasi, produk tayang, transaksi selesai) untuk pelaporan ke DLH & Dinas Koperasi/UMKM. |
| **FR-11** | Notifikasi perubahan status pesanan, pesan, verifikasi, & laporan | Pembeli, Penjual | **Should** | Modul Notifikasi | - Menampilkan daftar notifikasi dengan filter *Semua* dan *Belum Dibaca* serta aksi *Tandai Semua Dibaca*.<br>- Klik notifikasi menavigasi langsung ke objek terkait (pesanan, chat, produk, status verifikasi, atau laporan) dan menandainya terbaca.<br>- Memicu pengiriman email transaksional via Brevo (opsional/pelengkap; notifikasi *in-app* tetap berjalan mandiri). |
| **FR-12** | Pelaporan ketidaksesuaian produk oleh pembeli | Pembeli, Admin | **Should** | Modul Moderasi | - Dapat dimulai dari *Detail Pesanan* (otomatis mengaitkan pesanan) atau *Detail Produk* (opsional pilih pesanan atau Tanpa Pesanan).<br>- Input: jenis masalah, uraian wajib, foto bukti opsional.<br>- Admin dapat mengubah status: `baru` → `diproses` → `selesai` / `ditolak` beserta `catatan_admin`. |
| **FR-13** | Panduan penggunaan & onboarding pengguna baru | Semua | **Could** | Modul Bantuan | - Halaman **Landing Page (`/`)** mengenalkan platform, 4 kategori, cakupan 5 kecamatan, dan alur cara kerja Pembeli/Penjual sebelum masuk ke `/katalog`.<br>- Halaman panduan (`/panduan`) terstruktur dalam **7 topik peran** (*Mulai sebagai pembeli*, *Chat negosiasi & pesan*, *Pembayaran & pengambilan*, *Melaporkan ketidaksesuaian*, *Mulai menjual & verifikasi*, *Kelola produk & pesanan*, dan *Moderasi & kurasi Admin*) lengkap dengan **Tur Highlight Interaktif (*Spotlight Tour*)** pada 12 halaman inti (otomatis 1× pertama kali di Katalog & Dasbor Penjual, serta dapat diputar ulang kapan saja). |

---

## 6. Kebutuhan Nonfungsional (Non-Functional Requirements)

| ID | Karakteristik (ISO 25010) | Spesifikasi & Target Terukur | Implementasi Teknis Kunci |
| --- | --- | --- | --- |
| **NFR-01** | Usability | Antarmuka berbahasa Indonesia penuh, alur sederhana untuk pengguna berpendidikan dasar–menengah; ≥ 8/10 penjual baru pasang 1 produk ≤ 10 menit tanpa bantuan | Label formulir eksplisit, contoh isian (*placeholder*), validasi pesan error manusiawi dalam Bahasa Indonesia, CTA jelas, navigasi datar |
| **NFR-02** | Performance Efficiency | Halaman utama termuat ≤ 3 detik pada jaringan 4G; foto produk dikompres otomatis | Next.js SSR/ISR untuk katalog, `next/image` + WebP/AVIF, kompresi gambar sisi backend (max width/quality), paginasi API, lazy-load Leaflet map |
| **NFR-03** | Reliability | Ketersediaan ≥ 99%/bulan, pencadangan data harian | Cron job harian (`pg_dump` + rsync media) ke Cloud Storage 200 GB + salinan berkala ke HDD eksternal 1 TB |
| **NFR-04** | Security | HTTPS (TLS), hashing kata sandi, RBAC ketat, tidak menyimpan data kartu pembayaran | Nginx + Let's Encrypt TLS, *opaque bearer token* (`personal_access_tokens`), middleware RBAC Hono (`pembeli`, `penjual`, `admin`), validasi webhook signature, pembayaran via hosted/sandbox gateway |
| **NFR-05** | Kepatuhan Hukum | Mematuhi UU No. 27/2022 (PDP), PP No. 80/2019 (PMSE), Permentan No. 01/2019 (Pupuk Organik) | Minimasi pengumpulan data pribadi, persetujuan/kebijakan privasi, transparansi identitas penjual, field `nomor_pendaftaran` opsional pada produk pupuk |
| **NFR-06** | Compatibility | Berjalan lancar di browser modern (Chrome, Safari, Firefox) pada Android, iOS, dan desktop | Desain *mobile-first responsive*, tanpa ketergantungan instalasi aplikasi native |
| **NFR-07** | Maintainability | Kode modular, dokumentasi API OpenAPI, version control Git | Frontend feature-based + Backend Bun + Hono *Layered Modular Monolith* (12 modul), dokumentasi OpenAPI 3.0 (`@hono/zod-openapi` + Scalar/Swagger UI), GitHub repo |
| **NFR-08** | Kualitas Data | Informasi produk lengkap, foto asli wajib, verifikasi admin sebelum tayang | Validasi ketat di Frontend & Backend menggunakan skema **Zod**, kurasi admin (`status_tayang = 'menunggu_verifikasi'` → `'tayang'`) |

---

## 7. Ringkasan 15 Alur Pengguna (User Flows)

Mengacu pada Bab 2.8.1 `Makalah Analisis & Desain`:

1. **UF-01 — Pembeli mencari produk & mengajukan pesanan**: Katalog → Cari/Filter → Detail Produk → Ajukan Pesanan (login jika belum) → Opsional tambah produk lain dari penjual yang sama → Isi jumlah (validasi stok) → Kirim Pengajuan → Detail Pesanan (`diajukan`).
2. **UF-02 — Pembeli berkomunikasi dengan penjual**: Dari Detail Produk (*Chat Penjual*, tampil kartu produk) atau menu *Chat → Mulai Chat* → Login jika belum → Tukar pesan negosiasi.
3. **UF-03 — Pembeli membayar & menyelesaikan pesanan**: Pesanan Saya → Pilih pesanan `disepakati` → Bayar Pesanan → Pilih metode → Gateway sandbox → Cek status (bisa coba ulang jika gagal/kedaluwarsa) → Pantau pengambilan/pengiriman → Konfirmasi Penerimaan → `selesai`.
4. **UF-04 — Pembeli memberi rating & ulasan per barang**: Detail Pesanan (`selesai`) → Pilih barang → *Beri Ulasan* (1–5 bintang + komentar) → Simpan → Aksi berubah menjadi *Lihat Ulasan*.
5. **UF-05 — Pembeli melaporkan ketidaksesuaian produk**: Dari Detail Pesanan (*Laporkan Ketidaksesuaian*) atau Detail Produk (*Laporkan Produk*, opsional kaitkan pesanan) → Pilih jenis masalah, uraian, foto bukti opsional → Kirim → Pantau via *Laporan Saya* / notifikasi.
6. **UF-06 — Calon penjual mengajukan verifikasi identitas**: Login/Daftar → Pendaftaran & Verifikasi Penjual → Isi identitas mitra + unggah dokumen → Ajukan (`menunggu`) → Jika ditolak, baca alasan & ajukan ulang → Jika disetujui (`terverifikasi`), akses Dashboard Penjual.
7. **UF-07 — Penjual menambahkan produk**: Dashboard Penjual / Produk Saya → Tambah Produk → Isi atribut wajib + min. 1 foto asli (+ nomor pendaftaran opsional) → Ajukan (`menunggu_verifikasi`) → Jika `perlu_perbaikan`, baca catatan admin, edit & ajukan ulang → Disetujui (`tayang`).
8. **UF-08 — Penjual memproses pesanan pembeli**: Pesanan Masuk → Pilih pesanan `diajukan` → Cek stok & total → Diskusi chat → *Sepakati Pesanan* (`disepakati`) → Lengkapi titik temu & jadwal pengambilan → Setelah serah terima, *Tandai Diambil / Dikirim* (`diambil_dikirim`) → Tunggu konfirmasi pembeli (`selesai`).
9. **UF-09 — Admin memverifikasi penjual**: Dashboard Admin → Periksa Penjual (tab Penjual) → Cek identitas & dokumen → *Setujui Penjual* (`terverifikasi`) atau *Tolak Pengajuan* (+ alasan) → Sistem kirim notifikasi.
10. **UF-10 — Admin memeriksa produk**: Dashboard Admin → Periksa Produk (tab Produk) → Cek kelengkapan data & foto asli → *Setujui dan Tayangkan* (`tayang`) atau *Minta Perbaikan* (+ catatan) → Sistem kirim notifikasi.
11. **UF-11 — Admin menindaklanjuti laporan**: Dashboard Admin → Tinjau Laporan (tab Laporan) → Cek pelapor, produk, uraian, bukti, pesanan terkait → *Tandai Ditindaklanjuti* (`diproses`) → Catat penanganan → *Selesaikan Laporan* (`selesai`) atau *Tolak* (`ditolak`) → Sistem kirim notifikasi.
12. **UF-12 — Pengguna mengelola akun & profil**: Masuk/Daftar → Login → Profil Saya → Edit Profil → Validasi & simpan.
13. **UF-13 — Penjual memantau stok & mengelola produk**: Dashboard Penjual → Produk Saya → Edit data/stok (*Simpan dan Ajukan*) atau *Nonaktifkan Produk* (dengan dialog konfirmasi; status `nonaktif`, riwayat pesanan tetap aman).
14. **UF-14 — Pengguna membuka notifikasi**: Login → Notifikasi → Filter *Semua* / *Belum Dibaca* → Klik item → Buka halaman terkait & tandai sudah dibaca.
15. **UF-15 — Pengguna mengakses panduan**: Menu Panduan → Pilih topik di sidebar kiri → Baca langkah → Klik tombol pintasan menuju halaman aksi terkait.

---

## 8. Pemetaan 16 Wireframe ke Halaman Aplikasi

Mengacu pada Gambar 2.21 – 2.36 `Makalah Analisis & Desain` (wireframe Figma Kelompok 5):

| No | Wireframe (Makalah) | Rute Next.js | Aktor | FR Terkait |
| --- | --- | --- | --- | --- |
| 0 | Landing Page Pengenalan & Alur Cara Kerja *(CR-07)* | `/` | Semua | FR-04, FR-13 |
| 1 | Gambar 2.21 — Halaman Katalog | `/katalog` | Semua | FR-04, FR-13 |
| 2 | Gambar 2.22 — Halaman Detail Produk | `/produk/[id]` | Semua | FR-04, FR-08, FR-12 |
| 3 | Gambar 2.23 — Halaman Daftar / Masuk Akun | `/masuk` & `/daftar` | Guest | FR-01 |
| 4 | Gambar 2.24 — Halaman Chat Pembeli & Penjual | `/chat` & `/chat/[id]` | Pembeli, Penjual | FR-05 |
| 5 | Gambar 2.25 — Halaman Ajukan Pesanan | `/pesanan/ajukan` | Pembeli | FR-06 |
| 6 | Gambar 2.26 — Halaman Pesanan Saya (Pembeli) | `/pesanan` | Pembeli | FR-06 |
| 7 | Gambar 2.27 — Halaman Detail Pesanan | `/pesanan/[id]` | Pembeli, Penjual | FR-06, FR-07, FR-08, FR-12 |
| 8 | Gambar 2.28 — Pendaftaran & Verifikasi Penjual | `/penjual/verifikasi` | Pembeli / Calon Penjual | FR-02 |
| 9 | Gambar 2.29 — Halaman Dashboard Penjual | `/penjual/dasbor` | Penjual (Terverifikasi) | FR-09 |
| 10 | Gambar 2.30 — Halaman Produk Saya (Penjual) | `/penjual/produk` | Penjual (Terverifikasi) | FR-03 |
| 11 | Gambar 2.31 — Halaman Tambah / Edit Produk | `/penjual/produk/tambah`, `/penjual/produk/[id]/edit` | Penjual (Terverifikasi) | FR-03 |
| 12 | Gambar 2.32 — Halaman Pesanan Masuk (Penjual) | `/penjual/pesanan` | Penjual (Terverifikasi) | FR-06 |
| 13 | Gambar 2.33 — Halaman Dashboard Admin | `/admin` | Admin | FR-10 |
| 14 | Gambar 2.34 — Halaman Verifikasi & Moderasi Admin | `/admin/moderasi` (Tab: Penjual, Produk, Laporan) | Admin | FR-02, FR-10, FR-12 |
| 15 | Gambar 2.35 — Halaman Notifikasi | `/notifikasi` | Pembeli, Penjual | FR-11 |
| 16 | Gambar 2.36 — Halaman Panduan Penggunaan | `/panduan` | Semua | FR-13 |
| + | Halaman Profil Saya & Laporan Saya *(pendukung UF-05 & UF-12)* | `/akun` & `/laporan` | Pembeli, Penjual, Admin | FR-01, FR-12 |

---

## 9. Matriks Keterlacakan (Traceability) untuk Kebutuhan UAS MPTI

Dokumen UAS MPTI mensyaratkan tabel keterlacakan: **Kebutuhan UTS → Fitur/Deliverable → Bukti Implementasi → Hasil Pengujian (min. 10 Test Case)**.

| Kode FR | Prioritas | Deliverable FE (Next.js) | Deliverable BE (Bun + Hono API) | Target Test Case QA |
| --- | --- | --- | --- | --- |
| FR-01 | Must | `/masuk`, `/daftar`, `/akun` | `/api/v1/auth/*`, `/api/v1/profile` | TC-01 (Registrasi & Login), TC-02 (RBAC Guard) |
| FR-02 | Must | `/penjual/verifikasi`, `/admin/moderasi?tab=penjual` | `/api/v1/seller/verification`, `/api/v1/admin/verifications/*` | TC-03 (Ajukan & Verifikasi Penjual) |
| FR-03 | Must | `/penjual/produk`, `/penjual/produk/tambah` | `/api/v1/seller/products/*` | TC-04 (Tambah Produk & Upload Foto + Kurasi) |
| FR-04 | Must | `/`, `/produk/[id]` | `/api/v1/products`, `/api/v1/products/{id}` | TC-05 (Cari & Filter Katalog per Kecamatan/Harga) |
| FR-05 | Must | `/chat` | `/api/v1/conversations/*` | TC-06 (Kirim & Balas Pesan Chat) |
| FR-06 | Must | `/pesanan/ajukan`, `/pesanan`, `/pesanan/[id]`, `/penjual/pesanan` | `/api/v1/orders/*`, `/api/v1/seller/orders/*` | TC-07 (Alur End-to-End Pesanan + Peta Leaflet) |
| FR-07 | Should | Panel Pembayaran di `/pesanan/[id]` | `/api/v1/orders/{id}/payments`, `/api/v1/webhooks/payment` | TC-08 (Simulasi Pembayaran Sandbox & Webhook) |
| FR-08 | Must | Modal/Form Ulasan di `/pesanan/[id]` & list di `/produk/[id]` | `/api/v1/order-items/{id}/review` | TC-09 (Beri Rating & Cegah Duplikasi Ulasan) |
| FR-09 | Should | `/penjual/dasbor` | `/api/v1/seller/dashboard` | TC-10 (Rekap Stok & Penjualan Penjual) |
| FR-10 | Must | `/admin`, `/admin/moderasi` | `/api/v1/admin/dashboard`, `/api/v1/admin/products/*` | TC-11 (Dashboard Admin & Statistik Platform) |
| FR-11 | Should | `/notifikasi` | `/api/v1/notifications/*` | TC-12 (Notifikasi Perubahan Status & Tandai Dibaca) |
| FR-12 | Should | Modal/Form Laporan & `/laporan` & `/admin/moderasi?tab=laporan` | `/api/v1/reports`, `/api/v1/admin/reports/*` | TC-13 (Pelaporan Ketidaksesuaian & Tindak Lanjut) |
| FR-13 | Could | `/panduan` | Konten statis/JSON Frontend | TC-14 (Navigasi Panduan & Pintasan Aksi) |

---

## 10. Pengendalian Perubahan (Change Control) & Prioritas Scope Implementasi UAS

### 10.1 Prioritas Pengerjaan untuk Demo UAS MPTI
Mengacu pada `UAS MPT.pdf` (Bab B & C.3: *"minimal satu alur proses utama harus berfungsi"*, *"tampilkan status tiap deliverable: selesai / sebagian selesai / belum selesai / dibatalkan"*, *"tidak harus dipasang pada server produksi publik"*), implementasi dibagi ke dalam 3 tier agar realistis diselesaikan tim:

| Tier | Cakupan Fitur | Status Target UAS | Keterangan |
| --- | --- | --- | --- |
| **Tier 1 (Wajib Penuh / MVP Demo)** | **8 fitur `Must`** (`FR-01`, `FR-02`, `FR-03`, `FR-04`, `FR-05`, `FR-06`, `FR-08`, `FR-10`) + **`FR-13`** (Panduan statis) | **Selesai (100% End-to-End)** | Menutup seluruh alur bisnis utama: Registrasi → Verifikasi Penjual → Tambah & Kurasi Produk → Katalog/Filter → Chat → Ajukan & Proses Pesanan (+ Peta Leaflet) → Konfirmasi Terima → Ulasan. |
| **Tier 2 (Pelengkap Kuat)** | **`FR-09`** (Dashboard Penjual), **`FR-11`** (Notifikasi *in-app*), **`FR-12`** (Laporan Ketidaksesuaian), **`FR-07`** (Pembayaran *sandbox* / simulasi) | **Selesai / Sebagian Selesai** | `FR-09`, `FR-11` (in-app), & `FR-12` relatif cepat dibangun di atas tabel yang sama. Email Brevo (`FR-11`) & integrasi penuh gateway (`FR-07`) boleh memakai mode simulasi/log bila waktu mepet, dengan catatan transparan di laporan UAS. |
| **Tier 3 (Ditunda / Di Luar Demo UAS)** | Deploy VPS produksi + domain `.id` + Meta Ads, WebSocket chat (pakai REST polling), `CR-01` Ekspor Excel, pilot 6 bulan penuh | **Ditunda / Disesuaikan via Change Log** | Didemonstrasikan pada lingkungan lokal/staging dengan data dummy (diperbolehkan secara eksplisit oleh `UAS MPT.pdf`). |

### 10.2 Catatan Pengendalian Perubahan
- **Baseline aktif**: Proposal UTS (`Rp200.035.000`, 130 hari kerja, 13 FR, 8 NFR).
- **CR-01 (Ekspor Laporan Penjualan ke Excel)**: Berstatus **Ditunda** ke fase berikutnya sesuai rekomendasi PM pada Proposal UTS agar jadwal & ruang lingkup rilis awal terjaga.
- Setiap penyesuaian teknis selama implementasi UAS (misalnya penggunaan *short polling* sebagai pengganti *WebSocket* pada fitur chat, demo pada lingkungan lokal/staging, atau penyederhanaan email/payment gateway) **wajib dicatat dalam Change Log** (alasan, analisis dampak, keputusan, baseline baru) untuk Bab III & Bab VI Laporan Akhir UAS tanpa menghapus baseline UTS.
