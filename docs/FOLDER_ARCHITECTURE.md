# Folder Architecture — Banjarmasin Green Market

Dokumen ini menetapkan struktur direktori untuk **Repositori Monorepo**, **Frontend (Next.js App Router)**, dan **Backend (Laravel *Layered Modular Monolith*)** agar pemisahan tanggung jawab antara Frontend Developer, Backend Developer, dan Database Engineer rapi, bebas konflik Git, dan langsung sesuai dengan **16 Wireframe** serta **12 Modul Utama** pada *Makalah Analisis & Desain*.

---

## 1. Struktur Root Repositori (Rekomendasi Monorepo)

Menggunakan **1 repositori GitHub** dengan pemisahan folder terisolasi memudahkan penilaian UAS MPTI (cukup 1 tautan repo) sekaligus menjaga keterpisahan *build* Frontend dan Backend.

```text
banjarmasin-green-market/
├── README.md                     # Gambaran proyek & panduan menjalankan lokal
├── .gitignore                    # Mengabaikan .env, node_modules, vendor, storage uploads
├── docs/                         # Seluruh dokumentasi produk, desain, DB, API, & QA
│   ├── PRD.md
│   ├── DESIGN_SYSTEM.md
│   ├── TECH_STACK.md
│   ├── FOLDER_ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_CONTRACT.md
│   ├── RULES.md
│   └── postman/                  # Ekspor Postman Collection & Environment (tanpa secret)
├── database/                     # Artefak Database Engineer (Nadya Ramadhani)
│   ├── schema.sql                # Skrip DDL PostgreSQL lengkap (14 tabel + indeks)
│   ├── seed_dummy.sql            # Data uji/dummy (5 kecamatan, kategori, mitra contoh)
│   └── backup/                   # Skrip cron backup harian (pg_dump + rsync)
├── frontend/                     # Aplikasi Next.js (Muhammad Ibnu Sina)
│   ├── .env.example
│   ├── package.json
│   └── src/
└── backend/                      # Aplikasi Laravel REST API (Achmad Reihan Alfaiz)
    ├── .env.example
    ├── composer.json
    └── app/
```

### Kepemilikan Folder per Peran (Anti Merge Conflict)
- **`frontend/`**: Penuh dikelola oleh **Frontend Developer**.
- **`backend/`**: Penuh dikelola oleh **Backend Developer** (migrasi disinkronkan dengan DB Engineer).
- **`database/`**: Dikelola oleh **Database Engineer** sebagai sumber kebenaran DDL & skrip backup.
- **`docs/`**: Diperbarui bersama; setiap perubahan kontrak API (`API_CONTRACT.md`) atau skema DB (`DATABASE.md`) wajib diinfokan melalui PR/grup tim.

---

## 2. Arsitektur Folder Frontend (`frontend/`)

Menggunakan **Next.js (React, App Router) + JavaScript (`.js`/`.jsx`)** dengan pemisahan *Route Groups* sesuai peran pengguna serta pendekatan *feature-based* untuk komponen dan *service layer* yang terpisah dari UI.

```text
frontend/
├── public/
│   ├── images/
│   │   ├── placeholder-product.webp
│   │   └── logo-bgm.svg
│   └── icons/
├── src/
│   ├── app/                              # Next.js App Router (Pemetaan 16+ Wireframe)
│   │   ├── layout.jsx                    # Root layout (Font Plus Jakarta Sans, Providers)
│   │   ├── globals.css                   # Token Design System Tailwind v4
│   │   ├── not-found.jsx
│   │   │
│   │   ├── (public)/                     # Dapat diakses Guest & Login
│   │   │   ├── layout.jsx                # Layout Navbar kontekstual + Footer
│   │   │   ├── page.jsx                  # [WF 2.21] Katalog Produk (Landing utama)
│   │   │   ├── produk/
│   │   │   │   └── [id]/page.jsx         # [WF 2.22] Detail Produk + Peta + Ulasan
│   │   │   └── panduan/
│   │   │       └── page.jsx              # [WF 2.36] Panduan Penggunaan & Onboarding
│   │   │
│   │   ├── (auth)/                       # Khusus Guest (redirect jika sudah login)
│   │   │   ├── layout.jsx                # Layout terpusat (Centered Auth Card)
│   │   │   ├── masuk/page.jsx            # [WF 2.23] Tab Masuk
│   │   │   └── daftar/page.jsx           # [WF 2.23] Tab Daftar Akun
│   │   │
│   │   ├── (member)/                     # Membutuhkan login (Pembeli & Penjual)
│   │   │   ├── layout.jsx                # Auth Guard + Navbar Member
│   │   │   ├── akun/page.jsx             # [UF-12] Profil Saya & Edit Profil
│   │   │   ├── chat/
│   │   │   │   ├── page.jsx              # [WF 2.24] Daftar & Ruang Chat
│   │   │   │   └── [id]/page.jsx         # [WF 2.24] Percakapan aktif (mobile-friendly)
│   │   │   ├── notifikasi/page.jsx       # [WF 2.35] Notifikasi (Semua / Belum Dibaca)
│   │   │   ├── laporan/page.jsx          # [UF-05] Riwayat Laporan Saya
│   │   │   └── pesanan/
│   │   │       ├── page.jsx              # [WF 2.26] Pesanan Saya (Pembeli)
│   │   │       ├── ajukan/page.jsx       # [WF 2.25] Ajukan Pesanan (per penjual)
│   │   │       └── [id]/page.jsx         # [WF 2.27] Detail Pesanan + Pembayaran + Ulasan + Peta
│   │   │
│   │   ├── (seller)/                     # Alur Calon Penjual & Penjual Terverifikasi
│   │   │   └── penjual/
│   │   │       ├── layout.jsx            # Guard Role Penjual + Navbar Penjual
│   │   │       ├── verifikasi/page.jsx   # [WF 2.28] Pendaftaran & Verifikasi Penjual
│   │   │       ├── dasbor/page.jsx       # [WF 2.29] Dasbor Penjual (khusus terverifikasi)
│   │   │       ├── produk/
│   │   │       │   ├── page.jsx          # [WF 2.30] Produk Saya (Tabel & Filter Status)
│   │   │       │   ├── tambah/page.jsx   # [WF 2.31] Tambah Produk (Format Wajib)
│   │   │       │   └── [id]/edit/page.jsx# [UF-07/13] Edit & Ajukan Ulang Produk
│   │   │       └── pesanan/page.jsx      # [WF 2.32] Pesanan Masuk (Split Pane Penjual)
│   │   │
│   │   └── (admin)/                      # Khusus Role Admin
│   │       └── admin/
│   │           ├── layout.jsx            # Guard Role Admin + Navbar Admin
│   │           ├── page.jsx              # [WF 2.33] Dasbor Admin & Statistik Platform
│   │           └── moderasi/page.jsx     # [WF 2.34] Verifikasi & Moderasi (Tab: Penjual, Produk, Laporan)
│   │
│   ├── components/
│   │   ├── ui/                           # Primitif Design System (Button, Input, Select, Badge, Modal, Card, Skeleton, EmptyState, Pagination, Tabs, ConfirmDialog)
│   │   ├── layout/                       # Navbar (4 varian peran), MobileDrawer, Footer, Breadcrumb, AuthGuard
│   │   ├── map/                          # LeafletMapView.jsx & LeafletMapPicker.jsx (di-import via next/dynamic ssr:false)
│   │   └── features/                     # Komponen khusus domain (ringkas & terisolasi)
│   │       ├── catalog/                  # ProductCard, CatalogFilterSidebar, ProductGallery, ShareProductButton
│   │       ├── auth/                     # AuthTabs, LoginForm, RegisterForm
│   │       ├── chat/                     # ConversationList, ChatThread, ProductContextCard, MessageInput
│   │       ├── orders/                   # OrderStepper, OrderItemRow, PaymentSummaryCard, ReviewModal, ReportModal, PickupScheduleForm
│   │       ├── seller/                   # SellerVerificationForm, SellerStatusBanner, ProductForm, PhotoUploader
│   │       ├── admin/                    # AdminQueueCards, SellerReviewPanel, ProductReviewPanel, ReportModerationPanel
│   │       ├── notifications/            # NotificationItem, NotificationBellBadge
│   │       └── guide/                    # GuideSidebar, GuideStepCard
│   │
│   ├── services/                         # Abstraksi API per domain (Switchable Mock ↔ Laravel API)
│   │   ├── auth.service.js
│   │   ├── catalog.service.js
│   │   ├── seller.service.js
│   │   ├── product.service.js
│   │   ├── chat.service.js
│   │   ├── order.service.js
│   │   ├── payment.service.js
│   │   ├── review.service.js
│   │   ├── report.service.js
│   │   ├── notification.service.js
│   │   └── admin.service.js
│   │
│   ├── lib/
│   │   ├── api-client.js                 # HTTP wrapper (inject Bearer token, handle 401/422, parse ApiResponse)
│   │   ├── auth-storage.js               # Penyimpanan token & sesi pengguna yang aman
│   │   ├── format.js                     # formatRupiah, formatTanggalWITA, label status
│   │   ├── constants.js                  # Daftar 5 Kecamatan Banjarmasin, enum status, kategori default
│   │   └── validators/                   # Skema Zod (auth.schema.js, product.schema.js, order.schema.js, dll.)
│   │
│   ├── hooks/                            # Custom hooks (useAuth, useDebounce, useUnreadCount, useChatPolling)
│   └── mocks/                            # Data dummy & mock handler saat NEXT_PUBLIC_USE_MOCK_API=true
│       ├── data.js
│       └── mock-store.js
├── next.config.mjs
├── jsconfig.json                         # Path alias @/* -> ./src/*
└── package.json
```

### Aturan Kunci Frontend
1. **Dilarang `fetch()` langsung di dalam komponen UI**: Semua panggilan wajib melewati `src/services/*.service.js` agar perubahan endpoint atau peralihan dari Mock ke Laravel cukup dilakukan di satu tempat.
2. **Dilarang meng-import `leaflet` di Server Component**: Selalu bungkus komponen peta di `src/components/map/` dengan `'use client'` dan muat via `dynamic(() => import(...), { ssr: false })`.
3. **Satu Sumber Status Label**: Semua teks & warna badge untuk `status_verifikasi`, `status_tayang`, `status_pesanan`, `status_pembayaran`, dan `status_laporan` wajib didefinisikan di `src/lib/constants.js`.

---

## 3. Arsitektur Folder Backend (`backend/`)

Sesuai **Makalah Analisis & Desain Subbab 2.7 (Gambar 2.5 & Tabel 2.19)**, backend dibangun dengan pola **Layered Modular Monolith** pada Laravel yang memisahkan alur permintaan ke dalam **5 lapisan internal**:

```text
Request (HTTPS JSON)
  └── 1. Route (routes/api.php)
        └── 2. Middleware (Sanctum Auth + RBAC Role + VerifiedSeller)
              └── 3. Controller + FormRequest (Validasi input & transformasi Resource)
                    └── 4. Service (Logika bisnis, DB::transaction, trigger Notifikasi)
                          └── 5. Model (Eloquent ORM ↔ PostgreSQL 14 tabel)
```

### Struktur Direktori Laravel (`backend/`)

```text
backend/
├── app/
│   ├── Http/
│   │   ├── Middleware/
│   │   │   ├── EnsureUserHasRole.php         # Cek kolom pengguna.peran (pembeli/penjual/admin)
│   │   │   ├── EnsureAccountIsActive.php     # Tolak pengguna dengan status_akun = ditangguhkan
│   │   │   └── EnsureSellerIsVerified.php    # Khusus fitur FR-03/FR-09 (status_verifikasi = terverifikasi)
│   │   ├── Controllers/Api/V1/               # Tipis: hanya terima FormRequest, panggil Service, kembalikan Resource
│   │   │   ├── AuthController.php            # [Modul 1] Autentikasi & Profil
│   │   │   ├── SellerVerificationController.php # [Modul 2] Pengajuan Verifikasi Penjual
│   │   │   ├── SellerProductController.php   # [Modul 3] Kelola Produk Penjual
│   │   │   ├── CatalogController.php         # [Modul 4] Katalog Publik & Kategori
│   │   │   ├── ChatController.php            # [Modul 5] Percakapan & Pesan
│   │   │   ├── OrderController.php           # [Modul 6] Pesanan Pembeli & Penjual
│   │   │   ├── PaymentController.php         # [Modul 7] Inisiasi Pembayaran & Webhook
│   │   │   ├── ReviewController.php          # [Modul 8] Rating & Ulasan
│   │   │   ├── SellerDashboardController.php # [Modul 9] Dashboard Penjual
│   │   │   ├── ReportController.php          # [Modul 10] Pelaporan Ketidaksesuaian (Pembeli)
│   │   │   ├── AdminController.php           # [Modul 10] Dashboard Admin, Verifikasi, Kurasi, Moderasi
│   │   │   └── NotificationController.php    # [Modul 11] Notifikasi In-App
│   │   ├── Requests/                         # Laravel FormRequest validasi ketat per aksi
│   │   │   ├── Auth/
│   │   │   ├── Seller/
│   │   │   ├── Product/
│   │   │   ├── Chat/
│   │   │   ├── Order/
│   │   │   ├── Payment/
│   │   │   ├── Review/
│   │   │   └── Report/
│   │   └── Resources/                        # API JSON Resource (menjamin format konsisten dengan API_CONTRACT.md)
│   │       ├── UserResource.php
│   │       ├── SellerProfileResource.php
│   │       ├── ProductResource.php
│   │       ├── ProductDetailResource.php
│   │       ├── ConversationResource.php
│   │       ├── MessageResource.php
│   │       ├── OrderResource.php
│   │       ├── PaymentResource.php
│   │       ├── ReviewResource.php
│   │       ├── ReportResource.php
│   │       └── NotificationResource.php
│   │
│   ├── Services/                             # Lapisan 4: Seluruh aturan bisnis & DB::transaction
│   │   ├── AuthService.php                   # [Modul 1]
│   │   ├── SellerVerificationService.php     # [Modul 2] Sinkronisasi verifikasi_penjual ↔ profil_penjual
│   │   ├── ProductService.php                # [Modul 3] Validasi min. 1 foto + kompresi + soft nonaktif
│   │   ├── ImageOptimizationService.php      # Kompresi foto WebP/JPEG via Intervention Image (NFR-02)
│   │   ├── CatalogService.php                # [Modul 4] Query filter jenis/harga/kecamatan + agregasi rating
│   │   ├── ChatService.php                   # [Modul 5] Create/get percakapan, kirim pesan, mark read
│   │   ├── OrderService.php                  # [Modul 6] Lock harga_satuan, cek stok, validasi transisi status
│   │   ├── PaymentService.php                # [Modul 7] Midtrans/Xendit sandbox + verifikasi webhook signature
│   │   ├── ReviewService.php                 # [Modul 8] Validasi order selesai & 1 ulasan/item
│   │   ├── SellerDashboardService.php        # [Modul 9] Rekap stok, pesanan perlu direspons, penjualan selesai
│   │   ├── ModerationService.php             # [Modul 10] Kurasi produk, tindak lanjut laporan, statistik admin
│   │   └── NotificationService.php           # [Modul 11] Simpan tabel notifikasi + dispatch email Brevo
│   │
│   ├── Models/                               # Lapisan 5: 14 Model Eloquent sesuai 14 entitas ERD
│   │   ├── Pengguna.php                      # table: pengguna (Authenticatable + HasApiTokens)
│   │   ├── ProfilPenjual.php                 # table: profil_penjual
│   │   ├── VerifikasiPenjual.php             # table: verifikasi_penjual
│   │   ├── KategoriProduk.php                # table: kategori_produk
│   │   ├── Produk.php                        # table: produk
│   │   ├── FotoProduk.php                    # table: foto_produk
│   │   ├── Percakapan.php                    # table: percakapan
│   │   ├── Pesan.php                         # table: pesan
│   │   ├── Pesanan.php                       # table: pesanan
│   │   ├── ItemPesanan.php                   # table: item_pesanan
│   │   ├── Pembayaran.php                    # table: pembayaran
│   │   ├── Ulasan.php                        # table: ulasan
│   │   ├── LaporanKetidaksesuaian.php        # table: laporan_ketidaksesuaian
│   │   └── Notifikasi.php                    # table: notifikasi
│   │
│   ├── Enums/                                # PHP 8.2 Backed Enums (cegah typo status)
│   │   ├── UserRole.php
│   │   ├── AccountStatus.php
│   │   ├── VerificationStatus.php
│   │   ├── ProductPublishStatus.php
│   │   ├── OrderStatus.php
│   │   ├── PaymentStatus.php
│   │   └── ReportStatus.php
│   │
│   ├── Mail/                                 # Template email transaksional Brevo
│   └── Support/
│       └── ApiResponse.php                   # Helper standar envelope { success, message, data, meta, errors }
│
├── database/
│   ├── migrations/                           # Urutan migrasi mengikuti ketergantungan FK 14 tabel
│   └── seeders/
│       ├── KategoriProdukSeeder.php          # Kompos, Pupuk Cair, Pakan Maggot, dll.
│       ├── AdminSeeder.php                   # Akun admin demo
│       └── DummyMarketplaceSeeder.php        # Mitra, produk, pesanan dummy untuk demo & UAT
├── routes/
│   └── api.php                               # Semua endpoint berada di bawah prefix /api/v1
├── storage/app/public/
│   ├── products/                             # Foto produk terkompresi
│   ├── verifications/                        # Dokumen identitas penjual (akses terbatas / signed URL)
│   └── reports/                              # Foto bukti laporan ketidaksesuaian
└── tests/
    └── Feature/                              # Pengujian otomatis PHPUnit/Pest (mendukung bukti QA UAS)
```

---

## 4. Pemetaan 12 Modul Perangkat Lunak (Tabel 2.19)

| No | Modul (Makalah) | Lokasi Frontend | Lokasi Backend |
| --- | --- | --- | --- |
| 1 | Modul Autentikasi | `(auth)/*`, `(member)/akun`, `auth.service.js` | `AuthController`, `AuthService`, `Pengguna` |
| 2 | Modul Verifikasi | `(seller)/penjual/verifikasi`, `seller.service.js` | `SellerVerificationController`, `SellerVerificationService` |
| 3 | Modul Produk | `(seller)/penjual/produk/*`, `product.service.js` | `SellerProductController`, `ProductService`, `ImageOptimizationService` |
| 4 | Modul Katalog | `(public)/page.jsx`, `(public)/produk/[id]`, `catalog.service.js` | `CatalogController`, `CatalogService` |
| 5 | Modul Komunikasi | `(member)/chat/*`, `chat.service.js` | `ChatController`, `ChatService` |
| 6 | Modul Pesanan | `(member)/pesanan/*`, `(seller)/penjual/pesanan`, `order.service.js` | `OrderController`, `OrderService` |
| 7 | Modul Pembayaran | Panel bayar di `/pesanan/[id]`, `payment.service.js` | `PaymentController`, `PaymentService` |
| 8 | Modul Ulasan | `ReviewModal` di `/pesanan/[id]` & ulasan di `/produk/[id]`, `review.service.js` | `ReviewController`, `ReviewService` |
| 9 | Modul Dashboard Penjual | `(seller)/penjual/dasbor`, `seller.service.js` | `SellerDashboardController`, `SellerDashboardService` |
| 10 | Modul Moderasi & Admin | `(admin)/admin/*`, `(member)/laporan`, `admin.service.js`, `report.service.js` | `AdminController`, `ReportController`, `ModerationService` |
| 11 | Modul Notifikasi | `(member)/notifikasi`, `NotificationBellBadge`, `notification.service.js` | `NotificationController`, `NotificationService` |
| 12 | Modul Bantuan | `(public)/panduan` (konten statis terstruktur di FE) | Tidak membutuhkan tabel DB (`-` di Tabel 2.19) |
