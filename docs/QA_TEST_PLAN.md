# Rencana Pengujian QA, Test Case (`TC-01`–`TC-14`) & Defect Log — Banjarmasin Green Market

Dokumen ini disiapkan sebagai panduan kerja **QA & Testing (`Ahmad Alif Pratama Putra`)** serta bahan langsung **Bab IV & V Laporan Akhir UAS MPTI** (memenuhi syarat minimal 10 *test case* terdokumentasi, *defect log*, uji UAT/nonfungsional, dan matriks keterlacakan UTS → UAS).

> **Catatan Data Uji**: Seluruh pengujian wajib memakai **data dummy** dari `frontend/src/mocks/mock-store.js` (mode mock) atau `database/seed_dummy.sql` (mode integrasi API Bun + Hono). Jangan mencantumkan data pribadi nyata pada tangkapan layar laporan.

---

## 1. Akun Uji Standar (Mode Mock & Seeder PostgreSQL)

| Peran | Email Uji | Kata Sandi | Keterangan |
| --- | --- | --- | --- |
| **Pembeli 1** | `pembeli1@demo.bgm.id` | `password` | Budi Santoso (Banjarmasin Timur) |
| **Pembeli 2** | `pembeli2@demo.bgm.id` | `password` | Dewi Lestari (Banjarmasin Tengah) |
| **Penjual Terverifikasi 1** | `bahagia@demo.bgm.id` | `password` | Bank Sampah IKM Bahagia Teluk Tiram |
| **Penjual Terverifikasi 2** | `sungaiandai@demo.bgm.id` | `password` | KSM Hijau Sungai Andai |
| **Penjual Menunggu** | `basirih@demo.bgm.id` | `password` | UMKM Maggot Berkah Basirih (belum terverifikasi) |
| **Admin** | `admin@demo.bgm.id` | `password` | Pengelola Platform BGM |

---

## 2. Daftar Test Case Fungsional (`TC-01` s.d. `TC-14`)

*Isi kolom **Hasil Aktual**, **Status (`Lulus`/`Gagal`)**, dan **Bukti** saat pengujian pada mode integrasi Backend Bun + Hono selesai dijalankan.*

| ID | Modul / FR | Skenario Uji | Prasyarat & Input Uji | Hasil yang Diharapkan (*Expected*) | Hasil Aktual (*Actual*) | Status (Mock FE) | Status (Integrasi BE) |
| --- | --- | --- | --- | --- | --- | :---: | :---: |
| **TC-01** | Auth (`FR-01`) | Registrasi akun baru & validasi duplikasi email | Buka `/daftar`, daftar dengan email baru; ulangi dengan `pembeli1@demo.bgm.id` | Pendaftaran pertama berhasil & masuk sebagai `pembeli`; email duplikat ditolak dengan pesan Bahasa Indonesia jelas (`422`) | Live API: register `201`, duplikat `422` ("Alamat email ini sudah digunakan.") | Siap Uji | Lulus (API Live) |
| **TC-02** | Auth & RBAC (`FR-01`, `NFR-04`) | Login tiap peran & pembatasan akses halaman | Login sebagai Pembeli lalu akses `/admin/moderasi`; logout dari `/admin/moderasi` lalu login Pembeli | Pembeli ditolak di `/admin/moderasi`; logout dari admin mengarah bersih ke `/` tanpa redirect nyangkut | Live API: 5 akun seed `200`, `/auth/me` `200`, `PUT /profile` `200`, akses `/admin/dashboard` pembeli `403`, logout mencabut token (`401`) | Lulus | Lulus (API Live) |
| **TC-03** | Katalog (`FR-04`) | Pencarian, filter 5 kecamatan, kategori, rentang harga, & urutkan | Buka `/` tanpa login; ketik `kompos`, pilih `Banjarmasin Barat`, klik Terapkan | Hanya produk `tayang` yang cocok tampil; empty state ramah tampil bila hasil 0 | Live API: `4` kategori, `6` produk tayang, filter `q=kompos&kecamatan=Banjarmasin Barat` mengembalikan `3` produk; foto katalog `200` | Siap Uji | Lulus (API Live) |
| **TC-04** | Detail Produk (`FR-04`) | Detail produk, galeri foto, peta OSM, & tombol bagikan | Klik 1 produk dari `/`; cek foto, info mutu, peta Leaflet + atribusi OSM, klik *Ajukan Pesanan* saat guest | Guest diarahkan ke `/masuk?redirect=...&produk=...` dengan kartu **Konteks produk asal** | Live API: `/products/1` `200` (rating `5`, `1` ulasan); rute FE `/produk/1` `200` | Siap Uji | Lulus (API Live) |
| **TC-05** | Verifikasi Penjual (`FR-02`) | Pengajuan verifikasi mitra + pilih pin peta + tolak & ajukan ulang | Login Pembeli → `/penjual/verifikasi` → isi form + unggah dokumen; Admin tolak wajib alasan; Penjual ajukan ulang; Admin setujui | Status berubah `menunggu` → `ditolak` (alasan tampil) → `menunggu` → `terverifikasi`; akses Dasbor Penjual terbuka | Live API: submit PDF privat `201`, akses dokumen pemilik `200` / user lain `403`, tolak tanpa catatan `422`, setujui `200`, `/seller/dashboard` terbuka (`200`) | Siap Uji | Lulus (API Live) |
| **TC-06** | Kelola Produk (`FR-03`) | Tambah produk wajib foto asli, kurasi `perlu_perbaikan`, & penonaktifan | Penjual Terverifikasi buka `/penjual/produk/tambah`, unggah ≥ 1 foto; Admin minta perbaikan; Penjual edit; Admin tayangkan; Penjual nonaktifkan | Produk tidak tayang sebelum disetujui admin; catatan perbaikan tampil di `/penjual/produk`; nonaktifkan menyembunyikan dari katalog tanpa menghapus riwayat | Live API: tambah PNG→WebP `sharp` `201`, `/storage/products/*.webp` `200`, kurasi tayang `200`, detail publik `200`, nonaktif lunak `200` | Siap Uji | Lulus (API Live) |
| **TC-07** | RBAC Penjual (`FR-02`, `FR-03`) | Penjual belum terverifikasi dilarang menambah produk | Login `basirih@demo.bgm.id` (status `menunggu`), akses `/penjual/produk/tambah` & `/penjual/dasbor` | Ditolak dengan pesan ramah & tombol ke `/penjual/verifikasi` (API `403`) | Live API: `/seller/dashboard` `403`, `/seller/products` `403` | Siap Uji | Lulus (API Live) |
| **TC-08** | Chat (`FR-05`) | Chat dari detail produk & tombol *Mulai Chat* umum | Login Pembeli → klik *Chat Penjual* di `/produk/1` → kirim pesan; login Penjual → balas di `/chat` | *Product context card* tampil di atas obrolan; badge belum dibaca hilang saat dibuka; notifikasi pesan baru muncul | Live API: buat/ambil percakapan idempotent, kirim 2 pesan `201`, polling `?after_id=` mengembalikan `1` pesan baru, mark read `200` | Lulus | Lulus (API Live) |
| **TC-09** | Pemesanan (`FR-06`) | Ajukan pesanan 1 penjual + tambah produk lain + validasi stok | Login Pembeli → `/pesanan/ajukan` → klik *Tambah Produk dari Penjual Ini* → coba isi jumlah > stok → perbaiki & kirim | Validasi stok menolak jumlah berlebih; pesanan tersimpan dengan status `diajukan`, stok berkurang, kode `BGM-...` terbentuk | Live API: `POST /orders` `201` (abaikan harga palsu, total server `50000`), stok atomik `35→33` (`FOR UPDATE`) | Lulus | Lulus (API Live) |
| **TC-10** | Proses Penjual (`FR-06`) | Sepakati pesanan, isi titik temu & jadwal, lalu tandai diambil/dikirim | Login Penjual → `/penjual/pesanan` → isi metode serah, titik temu, jadwal → *Sepakati Pesanan* → *Tandai Diambil / Dikirim* | Status berubah `diajukan` → `disepakati` → `diambil_dikirim`; titik temu & peta tampil di detail pesanan pembeli | Live API: `/seller/orders/{id}/agree` `200` (`disepakati`) & `/dispatch` `200` (`diambil_dikirim`) | Lulus | Lulus (API Live) |
| **TC-11** | Pembayaran Sandbox (`FR-07`) | Simulasi pembayaran gagal → coba baru → berhasil + tampil di Penjual | Pembeli buka `/pesanan/[id]` (`disepakati`) → pilih QRIS → simulasi `Gagal` → klik *Coba Pembayaran Baru* (VA) → simulasi `Berhasil`; cek `/penjual/pesanan` | Riwayat mencatat kedua percobaan; status jadi `Pembayaran berhasil`; Penjual melihat badge **Lunas** & detail transaksi di `/penjual/pesanan` | Live API: inisiasi `201`, webhook signature salah `401`, webhook `gagal` `200`, retry `201`, webhook `berhasil` `200` | Lulus | Lulus (API Live) |
| **TC-12** | Selesai & Ulasan (`FR-06`, `FR-08`) | Konfirmasi penerimaan & beri ulasan 1 kali per item | Pembeli buka `/pesanan/[id]` (`diambil_dikirim`) → *Konfirmasi Penerimaan* → klik *Beri Ulasan* (bintang 5 + komentar) | Status jadi `selesai`; ulasan tampil di `/produk/[id]`; tombol berubah menjadi *Lihat Ulasan* (ulasan ganda ditolak `409`) | Live API: `confirm-received` `200`, ulasan pertama `201`, ulasan duplikat `409` | Siap Uji | Lulus (API Live) |
| **TC-13** | Pelaporan & Moderasi (`FR-10`, `FR-12`) | Pembeli kirim laporan ketidaksesuaian & Admin selesaikan | Pembeli klik *Laporkan Produk* → isi jenis masalah & uraian → kirim; Admin buka `/admin/moderasi?tab=laporan` → tandai ditindaklanjuti → selesaikan dengan catatan | Status laporan berubah `baru` → `diproses` → `selesai`; catatan admin tampil di `/laporan` pembeli & notifikasi terkirim | Live API: upload bukti WebP privat `201`, akses pelapor `200` / user lain `403`, admin selesaikan `200` | Siap Uji | Lulus (API Live) |
| **TC-14** | Dasbor, Notifikasi & Panduan (`FR-09`, `FR-11`, `FR-13`) | Cek rekap penjual, klik notifikasi, & akses panduan | Login Penjual → buka `/penjual/dasbor` (cek rekap & stok menipis); buka `/notifikasi` → klik item; buka `/panduan` | Rekap menghitung pesanan `selesai`; klik notifikasi menandai dibaca & menavigasi ke halaman terkait; badge navbar berkurang | Live API: `/seller/dashboard` `200`, `/admin/dashboard` `200`, `/notifications` `200`, `read-all` unread `4→0`; `/panduan` `200` | Siap Uji | Lulus (API Live) |

---

## 3. Checklist Pengujian Nonfungsional (UAT & Kualitas UAS)

| Target | Kriteria (dari `docs/PRD.md`) | Cara Pengujian | Hasil |
| --- | --- | --- | --- |
| **NFR-01 (Usability)** | Penjual pemula dapat mengisi form tambah produk ≤ 10 menit tanpa bantuan; seluruh pesan error Bahasa Indonesia | Uji langsung pada minimal 3–5 pengguna (atau simulasi skenario penjual baru) di `/penjual/produk/tambah` | Belum diuji UAT |
| **NFR-02 (Performance)** | Halaman utama `/` termuat ≤ 3 detik pada profil jaringan **Fast 4G** | Chrome DevTools → Network throttling *Fast 4G* & Lighthouse Mobile | Localhost dev: API `/products` `149/13/11 ms`, FE `/` `1.351/193/178 ms` *(uji throttling Fast 4G masih perlu)* |
| **NFR-03 (Backup & Restore)** | Pencadangan harian `pg_dump` dan uji pemulihan database | `pg_dump` → restore ke database uji sementara + verifikasi jumlah tabel/baris | **Lulus** (`47.709 bytes`, dump `749 ms`, restore `735 ms`: `15` tabel, `6` pengguna, `8` produk, `2` pesanan) |
| **NFR-04 (Security)** | Password di-hash, RBAC ketat (`401`/`403`), tidak menyimpan data kartu, dokumen identitas di disk privat | Uji akses silang peran lewat *live smoke test* & Postman Collection + inspeksi respons JSON | **Lulus (API Live)** — `bcrypt` `$2y$10$`, SHA-256 token, RBAC `401`/`403`, dokumen privat & webhook signature terverifikasi |
| **NFR-06 (Responsive)** | Seluruh rute nyaman dipakai pada lebar layar `360px`–`430px` (Android/iOS) tanpa *horizontal overflow* | Chrome DevTools Device Toolbar (`390×844` & `360×800`) | Lulus audit FE |

---

## 4. Defect / Bug Log

Catatan cacat yang ditemukan selama pengujian mandiri dan pengujian QA beserta status perbaikannya:

| ID | Tanggal | Modul / Rute | Deskripsi Masalah | Prioritas | Penanggung Jawab | Perbaikan & Commit | Status |
| --- | --- | --- | --- | :---: | --- | --- | :---: |
| **DEF-01** | 2026-12-18 | Auth / Logout (`/admin/moderasi`) | Logout dari halaman Admin memicu `AuthGuard` mengarahkan ke `/masuk?redirect=/admin/moderasi`, sehingga login berikutnya sebagai Pembeli langsung terlempar ke halaman terlarang | Tinggi | Muhammad Ibnu Sina (FE) | Tambahkan `isLoggingOut` di `AppProviders`, validasi redirect sesuai peran `resolvePostAuthRedirect()`, dan `queryClient.clear()` saat ganti akun (`7b6d480`) | **Ditutup (Lulus Re-test)** |
| **DEF-02** | 2026-12-18 | UI Button (`/produk/[id]`, `/chat`) | Ikon di dalam komponen `Button` menumpuk di atas teks akibat pembungkus `<span>` ekstra dan aturan `svg { display: block }` Tailwind v4; tombol CTA terlihat terlalu tinggi | Sedang | Muhammad Ibnu Sina (FE) | Hapus wrapper `<span>` berlebih di `Button.jsx`, tambah varian `danger-outline`, dan rapikan CTA detail produk menjadi 2 kolom sejajar (`79a27ca`) | **Ditutup (Lulus Re-test)** |
| **DEF-03** | 2026-12-18 | Pesanan Masuk (`/penjual/pesanan`) & Notifikasi | Penjual tidak melihat status pembayaran pembeli (`Lunas`/`Belum bayar`) di halaman Pesanan Masuk, dan klik notifikasi pembayaran mengarah ke `/pesanan/[id]` | Tinggi | Muhammad Ibnu Sina (FE) | Tampilkan badge & kotak detail pembayaran pembeli di `SellerOrdersView.jsx`, arahkan notifikasi pesanan penjual ke `/penjual/pesanan?id=...`, tambah banner penjelas di `OrderDetailView.jsx` (`3b3ab6c`) | **Ditutup (Lulus Re-test)** |
| **DEF-04** | 2026-12-27 | Seeder DB (`database/seed_dummy.sql`) & `backup_daily.sh` | `foto_produk` hasil `seed_dummy.sql` menunjuk ke `/images/placeholder-product.webp` (tidak ada di `frontend/public/images/`) sehingga gambar katalog berpotensi `404`; `MEDIA_DIR` pada `backup_daily.sh` masih menunjuk jalur lama Laravel | Sedang | Tim Pengembang (DB/BE) | Pemetaan otomatis `url_foto` per kategori ke `/images/products/*.jpg` (fallback `.svg`) pada `seed_dummy.sql`, reset & re-seed DB live, serta pembaruan `MEDIA_DIR` menjadi `/var/www/bgm/backend/storage` | **Ditutup (Lulus Re-test)** |

---

## 5. Matriks Keterlacakan (UTS → UAS)

| Kebutuhan UTS | Fitur / Deliverable | Bukti Implementasi | Test Case Terkait |
| --- | --- | --- | --- |
| `FR-01` Autentikasi & Profil | `/masuk`, `/daftar`, `/akun` | `frontend/src/components/features/auth/*` | `TC-01`, `TC-02` |
| `FR-02` Verifikasi Penjual | `/penjual/verifikasi`, `/admin/moderasi` | `SellerVerificationView.jsx`, `AdminModerationView.jsx` | `TC-05`, `TC-07` |
| `FR-03` Kelola Produk | `/penjual/produk`, `/tambah`, `/[id]/edit` | `SellerProductsView.jsx`, `ProductForm.jsx` | `TC-06`, `TC-07` |
| `FR-04` Katalog & Detail + Peta | `/`, `/produk/[id]` | `CatalogView.jsx`, `ProductDetailView.jsx`, `LeafletMapViewClient.jsx` | `TC-03`, `TC-04` |
| `FR-05` Chat Negosiasi | `/chat`, `/chat/[id]` | `ChatWorkspace.jsx`, `useChatPolling.js` | `TC-08` |
| `FR-06` Pemesanan & Serah Terima | `/pesanan/ajukan`, `/pesanan`, `/pesanan/[id]`, `/penjual/pesanan` | `OrderRequestView.jsx`, `OrderDetailView.jsx`, `SellerOrdersView.jsx` | `TC-09`, `TC-10`, `TC-12` |
| `FR-07` Pembayaran Sandbox | Panel Pembayaran di `/pesanan/[id]` & status di `/penjual/pesanan` | `SandboxPaymentPanel.jsx`, `payment.service.js` | `TC-11` |
| `FR-08` Rating & Ulasan | Modal Ulasan di `/pesanan/[id]` & daftar di `/produk/[id]` | `ReviewModal.jsx`, `review.service.js` | `TC-12` |
| `FR-09` Dashboard Penjual | `/penjual/dasbor` | `SellerDashboardView.jsx` | `TC-14` |
| `FR-10` Dashboard & Moderasi Admin | `/admin`, `/admin/moderasi` | `AdminDashboardView.jsx`, `AdminModerationView.jsx` | `TC-05`, `TC-06`, `TC-13` |
| `FR-11` Notifikasi | `/notifikasi` + live badge `Navbar` | `NotificationsView.jsx`, `Navbar.jsx` | `TC-14` |
| `FR-12` Pelaporan Ketidaksesuaian | `/laporan` + Modal Lapor | `ReportsView.jsx`, `report.service.js` | `TC-13` |
| `FR-13` Panduan Penggunaan | `/panduan` | `GuideView.jsx` | `TC-14` |
