# Banjarmasin Green Market

**Banjarmasin Green Market** adalah platform marketplace berbasis web (*multi-vendor*) yang mempertemukan **Bank Sampah, Kelompok Swadaya Masyarakat (KSM), dan UMKM pengolah limbah organik** di Kota Banjarmasin dengan pembeli lokal—mulai dari petani perkotaan, penghobi tanaman hias, peternak/pembudidaya ikan dan unggas, UMKM, hingga warga umum.

Proyek ini dikembangkan oleh **Kelompok 5 — Program Studi S1 Teknologi Informasi, Fakultas Teknik, Universitas Lambung Mangkurat (ULM)** sebagai realisasi terpadu dari Proposal UTS hingga prototipe penuh (*full-stack*) dan Laporan Akhir UAS Mata Kuliah **Manajemen Proyek Teknologi Informasi (MPTI)**.

---

## Tentang Web Ini

Di Kota Banjarmasin, banyak Bank Sampah, KSM, dan UMKM pengolah limbah organik yang sudah menghasilkan produk bernilai guna seperti **kompos matang**, **pupuk organik cair (POC)**, **pakan maggot BSF**, dan **media tanam siap pakai**, tetapi pemasarannya masih tersebar lewat grup pesan singkat tanpa katalog terpusat, tanpa kejelasan stok/mutu, dan tanpa alur transaksi yang terdokumentasi.

**Banjarmasin Green Market** hadir untuk menjawab masalah tersebut dengan empat prinsip utama:

1. **Terverifikasi & Transparan**: Setiap mitra penjual melewati pemeriksaan identitas oleh Admin (berkas disimpan privat sesuai UU No. 27/2022 PDP), dan setiap produk dikurasi sebelum tayang lengkap dengan foto asli, keterangan mutu/fermentasi, harga per satuan, dan stok aktual.
2. **Dekat & Jelas di Peta Banjarmasin**: Katalog dapat disaring berdasarkan **4 kategori olahan organik**, **5 kecamatan di Kota Banjarmasin** (*Banjarmasin Barat, Selatan, Tengah, Timur, Utara*), dan rentang harga, serta menampilkan titik lokasi pengambilan langsung di peta **OpenStreetMap (Leaflet)**.
3. **Alur Transaksi Terstruktur & Aman**: Mendukung negosiasi langsung lewat **Chat Pembeli–Penjual**, pengajuan pesanan 1 penjual (harga satuan dikunci otomatis dan stok langsung berkurang secara atomik), kesepakatan titik temu & jadwal WITA, **Pembayaran Midtrans Snap Sandbox** beserta verifikasi status, konfirmasi penerimaan, ulasan pembeli, dan pelaporan ketidaksesuaian.
4. **Ramah Pengguna Pemula (`NFR-01`)**: Dilengkapi **Landing Page khusus (`/`)**, **Panduan Penggunaan 7 Topik berbasis peran (`/panduan`)**, dan **Tur Highlight Interaktif (*Spotlight Tour*) di 12 halaman inti** yang menyorot elemen aplikasi secara langsung (otomatis 1× saat pertama berkunjung dan dapat diputar ulang kapan saja).

---

## Pratinjau Antarmuka Terbaru (Semua Peran & Mobile)

Antarmuka mencakup **21 rute aplikasi** (seluruh fitur Tier 1 *Must* dan Tier 2 *Should*) yang tersambung langsung ke REST API Bun + Hono dan database PostgreSQL, dirancang dengan palet warna lingkungan serta tata letak responsif desktop dan seluler (`360px`–`430px`).

| Landing Page Khusus (`/`) — Pengenalan, 4 Kategori & Alur Kerja | Katalog Produk & Tur Highlight Interaktif (`/katalog`) |
| :---: | :---: |
| ![Landing Page Banjarmasin Green Market](./docs/screenshots/01-landing-page.png) | ![Katalog Produk dan Tur Highlight](./docs/screenshots/02-katalog-tur-highlight.png) |

| Publik — Detail Produk, Foto Asli, Mutu & Ulasan (`/produk/[id]`) | Panduan Penggunaan 7 Topik & Pemicu 12 Tur Highlight (`/panduan`) |
| :---: | :---: |
| ![Detail Produk](./docs/screenshots/03-detail-produk.png) | ![Panduan Interaktif 7 Topik](./docs/screenshots/04-panduan-interaktif.png) |

| Pembeli — Detail Pesanan, Stepper 4 Tahap & Pembayaran Sandbox (`/pesanan/[id]`) | Penjual Terverifikasi — Dasbor Rekap Omzet & Persediaan (`/penjual/dasbor`) |
| :---: | :---: |
| ![Detail Pesanan Pembeli](./docs/screenshots/05-pembeli-pesanan.png) | ![Dasbor Penjual Terverifikasi](./docs/screenshots/06-penjual-dasbor.png) |

| Admin — Verifikasi Mitra, Kurasi Produk & Moderasi Laporan (`/admin/moderasi`) | Tampilan Seluler Responsif (`390px`, `NFR-06`) |
| :---: | :---: |
| ![Verifikasi dan Moderasi Admin](./docs/screenshots/07-admin-moderasi.png) | <img src="./docs/screenshots/08-mobile-katalog.png" alt="Tampilan Katalog Seluler 390px" width="240" /> |

---

## Fitur Utama Berdasarkan Peran Pengguna

### 1. Pengunjung & Pembeli
- **Landing Page (`/`) & Katalog Produk (`/katalog`)**: Pencarian kata kunci, filter kategori, 5 kecamatan Kota Banjarmasin, rentang harga, pengurutan, dan paginasi.
- **Detail Produk (`/produk/[id]`)**: Galeri foto asli, lencana *Penjual Terverifikasi*, informasi kondisi/mutu/nomor pendaftaran opsional, peta lokasi pengambilan OpenStreetMap, ulasan terverifikasi, serta tombol bagikan ke WhatsApp dan salin tautan.
- **Chat Pembeli–Penjual (`/chat`)**: Percakapan dengan kartu konteks produk otomatis, tombol *Mulai Chat* umum ke mitra mana saja, pencarian percakapan, penanda pesan belum dibaca, dan *short polling*.
- **Pengajuan & Pelacakan Pesanan (`/pesanan/ajukan`, `/pesanan`, `/pesanan/[id]`)**: Pengajuan pesanan untuk 1 penjual (bisa menggabungkan beberapa produk dari mitra yang sama), pelacakan 4 tahap (*Diajukan → Disepakati → Diambil / Dikirim → Selesai*), peta titik temu, **Pembayaran Midtrans Snap Sandbox** (beserta tombol *Cek & Verifikasi Status* dan *Coba Pembayaran Baru* bila gagal/kedaluwarsa), konfirmasi terima, dan ulasan bintang 1–5 per item.
- **Notifikasi (`/notifikasi`) & Pelaporan Ketidaksesuaian (`/laporan`)**: Pembaruan otomatis setiap perubahan status transaksi/moderasi serta pelaporan produk atau pesanan dengan unggah bukti privat maksimal 5 MB.

### 2. Calon Mitra & Penjual Terverifikasi (Bank Sampah / KSM / UMKM)
- **Pendaftaran & Verifikasi Penjual (`/penjual/verifikasi`)**: Pengisian identitas usaha, pemilihan koordinat pada *LeafletMapPicker*, unggah dokumen identitas privat (JPG/PNG/PDF ≤ 5 MB), pantau status pemeriksaan, serta pengajuan ulang bila ditolak.
- **Dasbor Penjual (`/penjual/dasbor`)**: Rekap total penjualan selesai, jumlah pesanan selesai, jumlah produk tayang, daftar pesanan perlu direspons, dan daftar persediaan produk terurut dari stok paling menipis.
- **Kelola Produk (`/penjual/produk`, `/penjual/produk/tambah`, `/penjual/produk/[id]/edit`)**: Formulir 3 kelompok ramah pemula (target `NFR-01` ≤ 10 menit), unggah multi-foto + pilih *Foto Utama*, catatan perbaikan dari admin, dan fitur **Nonaktifkan Produk** tanpa menghapus riwayat transaksi.
- **Pesanan Masuk (`/penjual/pesanan`)**: Tampilan *split pane* untuk menetapkan metode serah terima, alamat titik temu, dan jadwal WITA, memeriksa penanda status pembayaran (*Lunas* / *Belum bayar*), serta menandai pesanan sudah diambil/dikirim.

### 3. Admin Pengelola (DLH / Pembina Platform)
- **Dasbor Admin (`/admin`)**: Ringkasan antrean verifikasi penjual, pemeriksaan produk, dan laporan pembeli lengkap dengan pengajuan terlama serta statistik mitra terverifikasi, produk tayang, dan omzet transaksi selesai.
- **Verifikasi & Moderasi (`/admin/moderasi`)**: 3 tab antrean terurut FIFO (*terlama dulu*) untuk menyetujui/menolak pengajuan mitra, menayangkan/meminta perbaikan produk, dan menindaklanjuti laporan pembeli dengan catatan pemeriksaan wajib.

---

## Arsitektur & Teknologi

| Lapisan | Teknologi | Peran Utama |
| --- | --- | --- |
| **Frontend (`frontend/`)** | Next.js 15 (App Router), React 19, JavaScript, Tailwind CSS v4, React Query, React Hook Form + Zod, Lucide Icons | 21 rute UI responsif, lapisan `services/*.service.js` (*switchable* Live API ↔ Mock), `SpotlightTour` 12 halaman |
| **Peta Lokasi** | Leaflet + `react-leaflet` (`next/dynamic`, `ssr: false`) + OpenStreetMap | Tampilan lokasi pengambilan produk/titik temu & pemilih pin koordinat mitra |
| **Backend (`backend/`)** | Bun, TypeScript, Hono, Zod, Drizzle ORM (`postgres.js`), Sharp | REST API `/api/v1` (11 modul), autentikasi *opaque Bearer Token* (SHA-256), RBAC, transaksi atomik + *row-level lock*, kompresi foto, penyimpanan berkas privat |
| **Pembayaran (`CR-06`)** | Midtrans Snap Sandbox + Core Status API + Verifikasi Webhook SHA-512 | Simulasi pembayaran aman dengan verifikasi status transaksi resmi & fallback sandbox lokal otomatis |
| **Database (`database/`)** | PostgreSQL (15 tabel relasional 3NF) | Skema lengkap [database/schema.sql](./database/schema.sql) & data uji realistis Banjarmasin [database/seed_dummy.sql](./database/seed_dummy.sql) |

---

## Cara Menjalankan di Lokal

> Panduan singkat kolaborasi & aturan Git tim juga tersedia di **[CONTRIBUTING.md](./CONTRIBUTING.md)**.

### 1. Siapkan Database PostgreSQL (`database/`)
```bash
createdb banjarmasin_green_market
psql -U postgres -d banjarmasin_green_market -f database/schema.sql
psql -U postgres -d banjarmasin_green_market -f database/seed_dummy.sql
```

### 2. Jalankan Backend API (`backend/`)
```bash
cd backend
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
# Sesuaikan DATABASE_URL di backend/.env (dan isi Midtrans Sandbox key bila ingin mode Snap langsung)
bun install
bun test                  # Verifikasi 32 unit & integration test
bun run dev               # Berjalan di http://localhost:8000/api/v1
```

### 3. Jalankan Frontend Next.js (`frontend/`)
```bash
cd frontend
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
# Pastikan NEXT_PUBLIC_USE_MOCK_API="false" agar tersambung ke Backend API (atau "true" untuk mode mock mandiri)
npm install
npm run dev                  # Berjalan di http://localhost:3000
```

### Akun Uji Demo UAS (`seed_dummy.sql`)
Seluruh akun demo berikut merupakan **data dummy uji coba UAS** (kata sandi seluruh akun: `password`) dan juga tersedia sebagai tombol pengisian cepat pada halaman `/masuk` di lingkungan pengembangan:

| Peran | Nama Akun Demo | Email | Arah Setelah Masuk |
| --- | --- | --- | --- |
| **Pembeli** | Budi Santoso (Demo) | `pembeli1@demo.bgm.id` | `/katalog` |
| **Penjual Terverifikasi** | Bank Sampah IKM Bahagia Teluk Tiram | `bahagia@demo.bgm.id` | `/penjual/dasbor` |
| **Penjual Menunggu** | UMKM Maggot Berkah Basirih | `basirih@demo.bgm.id` | `/katalog` (buka `/penjual/verifikasi`) |
| **Admin Pengelola** | Admin Pengelola Platform | `admin@demo.bgm.id` | `/admin` |

---

## Struktur Folder Repositori

```text
Banjarmasin-Green-Market/
├── README.md                 # Ringkasan proyek, penjelasan web & pratinjau antarmuka terbaru
├── AGENTS.md                 # Aturan pengembangan otomatis untuk tim & AI Agent
├── CONTRIBUTING.md           # Panduan setup lokal setelah git pull & alur Git sederhana
├── .gitignore                # Proteksi .env, kredensial, node_modules, & dump lokal
├── docs/                     # Spesifikasi produk, desain, DB, API, QA, change log & screenshot
│   ├── PRD.md
│   ├── DESIGN_SYSTEM.md
│   ├── TECH_STACK.md
│   ├── FOLDER_ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_CONTRACT.md
│   ├── RULES.md
│   ├── FRONTEND_ROADMAP.md
│   ├── BACKEND_HANDOFF.md
│   ├── QA_TEST_PLAN.md       # 14 Test Case QA (TC-01..TC-14), Defect Log & Traceability UAS
│   ├── QA_TEST_REPORT.md     # Hasil pengujian QA, UAT & daftar temuan defect
│   ├── CHANGE_LOG.md         # Catatan Change Request CR-01..CR-07 terhadap baseline UTS
│   ├── Laporan_Akhir.pdf     # Laporan akhir proyek Banjarmasin Green Market (UAS MPTI Kelompok 5)
│   ├── postman/              # Koleksi Postman siap impor untuk seluruh endpoint /api/v1
│   └── screenshots/          # 8 tangkapan layar antarmuka terbaru (semua peran + mobile)
├── frontend/                 # Aplikasi Next.js 15 App Router (Wilayah Frontend Developer)
├── backend/                  # Bun + TypeScript + Hono REST API (Wilayah Backend Developer)
├── database/                 # Skrip DDL PostgreSQL & seed dummy (Wilayah Database Engineer)
└── konteks/                  # Arsip referensi PDF UTS, Makalah Desain, & Ketentuan UAS (Read-Only)
```

---

## Indeks Lengkap Dokumentasi

| Dokumen | Fokus Utama | Target Utama Tim |
| --- | --- | --- |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Cara lanjut kerja setelah `git pull`, aturan branch, setup lokal, & serah terima | Seluruh Tim |
| [docs/PRD.md](./docs/PRD.md) | Konteks masalah, tujuan SMART, scope Tier 1–3 UAS, `FR-01`..`FR-13`, `NFR-01`..`NFR-08`, 15 user flow | Seluruh Tim |
| [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) | Token warna Eco-Green, tipografi ramah pemula, komponen UI, & inventaris 32 frame Figma | Frontend & QA |
| [docs/TECH_STACK.md](./docs/TECH_STACK.md) | Next.js, Bun + Hono, PostgreSQL, Leaflet+OSM, Midtrans Sandbox, Brevo, VPS, & `.env.example` | Frontend, Backend, DB |
| [docs/FOLDER_ARCHITECTURE.md](./docs/FOLDER_ARCHITECTURE.md) | Arsitektur folder Next.js App Router (21 rute) & Bun + Hono (*Layered Modular Monolith* 11 modul) | Frontend & Backend |
| [docs/DATABASE.md](./docs/DATABASE.md) | ERD & skema PostgreSQL (3NF), kamus data, indeks, relasi, & seed dummy | Database & Backend |
| [docs/API_CONTRACT.md](./docs/API_CONTRACT.md) | Kontrak REST API `/api/v1` (envelope JSON, kode error, pagination, Midtrans webhook) | Frontend & Backend |
| [docs/FRONTEND_ROADMAP.md](./docs/FRONTEND_ROADMAP.md) | Tahapan kerja Frontend (Fase 0–5), mapping 32 frame Figma, & status integrasi Live API | Frontend, Backend, PM |
| [docs/BACKEND_HANDOFF.md](./docs/BACKEND_HANDOFF.md) | Urutan migrasi PostgreSQL, gelombang endpoint Bun + Hono, & integrasi ke FE | Backend & Database |
| [docs/postman/](./docs/postman/README.md) | Postman Collection siap impor (`Banjarmasin_Green_Market.postman_collection.json`) | Backend & QA |
| [docs/QA_TEST_PLAN.md](./docs/QA_TEST_PLAN.md) | Rencana 14 Test Case QA (`TC-01`–`TC-14`), checklist UAT/NFR, & matriks keterlacakan UTS → UAS | QA & PM |
| [docs/QA_TEST_REPORT.md](./docs/QA_TEST_REPORT.md) | Laporan hasil eksekusi pengujian QA, skor UAT, & status defect | QA, PM & Seluruh Tim |
| [docs/RULES.md](./docs/RULES.md) | Matriks RBAC, 5 *state machine*, keamanan/PDP (UU 27/2022, PP 80/2019, Permentan 01/2019) | Seluruh Tim |
| [docs/CHANGE_LOG.md](./docs/CHANGE_LOG.md) | Catatan formal Change Request (`CR-01`–`CR-07`) terhadap baseline UTS | PM & Seluruh Tim |
| [docs/Laporan_Akhir.pdf](./docs/Laporan_Akhir.pdf) | Laporan akhir UAS MPTI Kelompok 5 tentang perencanaan, implementasi, pengujian, pengendalian, dan evaluasi proyek Banjarmasin Green Market | Seluruh Tim & Dosen Pengampu |

---

## Tim Pengembang (Kelompok 5 — TI ULM)

| Nama | NIM | Peran Proyek | Fokus Deliverable |
| --- | --- | --- | --- |
| **Amanda Arva Safaraya** | `2410817220022` | Project Manager | Project Charter, WBS dan daftar aktivitas, Gantt Chart aktual, RAB dan realisasi biaya, Cost Baseline, Risk Register, Issue Log, Change Log, dasbor KPI, koordinasi dengan mitra dan sponsor, Lessons Learned, serta dokumen serah terima |
| **Ahmad Alif Pratama Putra** | `2410817310013` | System Analyst & QA | SRS, alur bisnis, arsitektur, 14 test case, UAT, laporan pengujian QA |
| **Nadya Ramadhani** | `2410817120019` | Database Engineer | ERD, skema PostgreSQL (`database/`), seed dummy, backup & uji pemulihan |
| **Muhammad Ibnu Sina** | `2410817210024` | Frontend Developer | Wireframe Figma (32 frame), Next.js web app (`frontend/`), peta Leaflet, panduan & Tur Highlight |
| **Achmad Reihan Alfaiz** | `2410817210019` | Backend Developer | Bun + Hono REST API (`backend/`), Bearer Token & RBAC, transaksi/chat/notifikasi, Midtrans Sandbox |

---

## Baseline Proyek (Acuan UTS → UAS)

- **Durasi Baseline:** 6 bulan atau maksimal 130 hari kerja (jalur kritis CPM 100 hari kerja, cadangan jadwal 30 hari kerja).
- **Anggaran Baseline (RAB):** `Rp199.705.000` (termasuk *contingency* 10% sebesar `Rp18.155.000`).
- **Calon Sponsor & Pembina Lingkungan:** Dinas Lingkungan Hidup (DLH) Kota Banjarmasin.
- **Pembina Usaha:** Dinas Koperasi dan UMKM Kota Banjarmasin.
- **Cakupan Produk Awal:** Produk olahan sampah organik (kompos, pupuk organik cair dan padat, pakan maggot BSF, dan media tanam) di wilayah Kota Banjarmasin.
- **Pengendalian Perubahan:** Seluruh penyesuaian terhadap baseline UTS—termasuk pergantian backend ke Bun + Hono (`CR-05`), integrasi Midtrans Snap Sandbox (`CR-06`), serta penambahan Landing Page khusus & Tur Highlight 7 Topik (`CR-07`)—dicatat secara formal di [docs/CHANGE_LOG.md](./docs/CHANGE_LOG.md).
