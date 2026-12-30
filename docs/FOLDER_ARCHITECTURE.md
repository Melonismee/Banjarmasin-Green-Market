# Folder Architecture — Banjarmasin Green Market

Dokumen ini menetapkan struktur direktori untuk **Repositori Monorepo**, **Frontend (Next.js App Router)**, dan **Backend (Bun + Hono *Layered Modular Monolith*)** agar pemisahan tanggung jawab antara Frontend Developer, Backend Developer, dan Database Engineer rapi, bebas konflik Git, dan langsung sesuai dengan **16 Wireframe** serta **12 Modul Utama** pada *Makalah Analisis & Desain*.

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
└── backend/                      # Aplikasi Bun + Hono REST API (Achmad Reihan Alfaiz)
    ├── .env.example
    ├── package.json
    ├── tsconfig.json
    └── src/
```

### Kepemilikan Folder per Peran (Anti Merge Conflict)
- **`frontend/`**: Penuh dikelola oleh **Frontend Developer**.
- **`backend/`**: Penuh dikelola oleh **Backend Developer** (skema Drizzle disinkronkan dengan `database/schema.sql` dari DB Engineer).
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
│   │   │   ├── page.jsx                  # [CR-07] Landing Page pengenalan, 4 kategori, alur cara kerja & cuplikan produk
│   │   │   ├── katalog/page.jsx          # [WF 2.21] Katalog Produk, Filter 5 Kecamatan & Tur Highlight Pembeli
│   │   │   ├── produk/
│   │   │   │   └── [id]/page.jsx         # [WF 2.22] Detail Produk + Peta + Ulasan
│   │   │   └── panduan/
│   │   │       └── page.jsx              # [WF 2.36] Panduan Penggunaan & Pemicu Tur Highlight 7 Topik (12 Halaman)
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
│   │   ├── ui/                           # Primitif Design System (Button, Input, Select, Badge, Modal, Card, Skeleton, EmptyState, Pagination, Tabs, ConfirmDialog, SpotlightTour)
│   │   ├── layout/                       # Navbar (4 varian peran), MobileDrawer, Footer, Breadcrumb, AuthGuard
│   │   ├── map/                          # LeafletMapView.jsx & LeafletMapPicker.jsx (di-import via next/dynamic ssr:false)
│   │   └── features/                     # Komponen khusus domain (ringkas & terisolasi)
│   │       ├── landing/                  # LandingView (Hero split, 4 kategori, 5 kecamatan, alur cara kerja, cuplikan produk)
│   │       ├── catalog/                  # ProductCard, CatalogFilterSidebar, ProductGallery, ShareProductButton
│   │       ├── auth/                     # AuthTabs, LoginForm, RegisterForm
│   │       ├── chat/                     # ConversationList, ChatThread, ProductContextCard, MessageInput
│   │       ├── orders/                   # OrderStepper, OrderItemRow, PaymentSummaryCard, ReviewModal, ReportModal, PickupScheduleForm
│   │       ├── seller/                   # SellerVerificationForm, SellerStatusBanner, ProductForm, PhotoUploader
│   │       ├── admin/                    # AdminQueueCards, SellerReviewPanel, ProductReviewPanel, ReportModerationPanel
│   │       ├── notifications/            # NotificationItem, NotificationBellBadge
│   │       └── guide/                    # GuideSidebar, GuideStepCard
│   │
│   ├── services/                         # Abstraksi API per domain (Switchable Mock ↔ Bun API)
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
│   │   ├── tour-steps.js                 # Definisi langkah Spotlight Highlight Tour untuk 7 topik panduan (12 halaman) + status 1x onboarding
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
1. **Dilarang `fetch()` langsung di dalam komponen UI**: Semua panggilan wajib melewati `src/services/*.service.js` agar perubahan endpoint atau peralihan dari Mock ke Bun API cukup dilakukan di satu tempat.
2. **Dilarang meng-import `leaflet` di Server Component**: Selalu bungkus komponen peta di `src/components/map/` dengan `'use client'` dan muat via `dynamic(() => import(...), { ssr: false })`.
3. **Satu Sumber Status Label**: Semua teks & warna badge untuk `status_verifikasi`, `status_tayang`, `status_pesanan`, `status_pembayaran`, dan `status_laporan` wajib didefinisikan di `src/lib/constants.js`.

---

## 3. Arsitektur Folder Backend (`backend/`)

Sesuai **Makalah Analisis & Desain Subbab 2.7 (Gambar 2.5 & Tabel 2.19)** *(diimplementasikan dengan runtime **Bun + TypeScript + Hono + Zod + Drizzle ORM** sesuai `CR-05`)*, backend dibangun dengan pola **Layered Modular Monolith** yang memisahkan alur permintaan ke dalam **5 lapisan internal**:

```text
Request (HTTPS JSON)
  └── 1. Route (src/routes/*.routes.ts — prefix /api/v1)
        └── 2. Middleware (Auth Bearer Token + Active Account + RBAC Role + VerifiedSeller)
              └── 3. Handler/Controller + Zod Validator (Validasi input & format ApiResponse)
                    └── 4. Service (Logika bisnis, db.transaction, trigger Notifikasi)
                          └── 5. Schema / Data Layer (Drizzle ORM + postgres.js ↔ PostgreSQL 14 tabel)
```

### Struktur Direktori Bun + Hono (`backend/`)

```text
backend/
├── .env.example
├── package.json
├── tsconfig.json
├── drizzle.config.ts
├── src/
│   ├── index.ts                              # Entry point Bun.serve / export Hono app + static /storage/*
│   ├── app.ts                                # Registrasi middleware global (CORS, logger, error handler), mount /api/v1 & OpenAPI UI
│   ├── config/
│   │   └── env.ts                            # Validasi environment variable dengan Zod (DATABASE_URL, PORT, dll.)
│   │
│   ├── db/
│   │   ├── client.ts                         # Koneksi postgres.js + instance Drizzle ORM
│   │   ├── schema/                           # Definisi 14 tabel domain + personal_access_tokens (sinkron dengan database/schema.sql)
│   │   │   ├── index.ts
│   │   │   ├── pengguna.ts                   # pengguna, profil_penjual, verifikasi_penjual, personal_access_tokens
│   │   │   ├── katalog.ts                    # kategori_produk, produk, foto_produk
│   │   │   ├── chat.ts                       # percakapan, pesan
│   │   │   ├── transaksi.ts                  # pesanan, item_pesanan, pembayaran, ulasan
│   │   │   └── moderasi.ts                   # laporan_ketidaksesuaian, notifikasi
│   │   └── seed.ts                           # Opsional: runner TS untuk seed_dummy.sql / data uji
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts                # Verifikasi Bearer token (hash SHA-256) di tabel personal_access_tokens
│   │   ├── role.middleware.ts                # Cek kolom pengguna.peran (pembeli/penjual/admin)
│   │   ├── active-account.middleware.ts      # Tolak pengguna dengan status_akun = ditangguhkan (403)
│   │   └── verified-seller.middleware.ts     # Khusus fitur FR-03/FR-09 (status_verifikasi = terverifikasi)
│   │
│   ├── routes/                               # Definisi route Hono / @hono/zod-openapi (prefix /api/v1)
│   │   ├── index.ts
│   │   ├── auth.routes.ts                    # [Modul 1] Autentikasi & Profil
│   │   ├── seller-verification.routes.ts     # [Modul 2] Pengajuan Verifikasi Penjual
│   │   ├── seller-product.routes.ts          # [Modul 3] Kelola Produk Penjual
│   │   ├── catalog.routes.ts                 # [Modul 4] Katalog Publik & Kategori
│   │   ├── chat.routes.ts                    # [Modul 5] Percakapan & Pesan
│   │   ├── order.routes.ts                   # [Modul 6] Pesanan Pembeli & Penjual
│   │   ├── payment.routes.ts                 # [Modul 7] Inisiasi Pembayaran & Webhook
│   │   ├── review.routes.ts                  # [Modul 8] Rating & Ulasan
│   │   ├── seller-dashboard.routes.ts        # [Modul 9] Dashboard Penjual
│   │   ├── report.routes.ts                  # [Modul 10] Pelaporan Ketidaksesuaian (Pembeli)
│   │   ├── admin.routes.ts                   # [Modul 10] Dashboard Admin, Verifikasi, Kurasi, Moderasi
│   │   └── notification.routes.ts            # [Modul 11] Notifikasi In-App
│   │
│   ├── validators/                           # Skema Zod request body/query (pesan error Bahasa Indonesia)
│   │   ├── auth.schema.ts
│   │   ├── seller.schema.ts
│   │   ├── product.schema.ts
│   │   ├── chat.schema.ts
│   │   ├── order.schema.ts
│   │   ├── payment.schema.ts
│   │   ├── review.schema.ts
│   │   └── report.schema.ts
│   │
│   ├── services/                             # Lapisan 4: Seluruh aturan bisnis & db.transaction()
│   │   ├── auth.service.ts                   # [Modul 1] Bun.password + opaque token personal_access_tokens
│   │   ├── seller-verification.service.ts    # [Modul 2] Sinkronisasi verifikasi_penjual ↔ profil_penjual
│   │   ├── product.service.ts                # [Modul 3] Validasi min. 1 foto + kompresi + soft nonaktif
│   │   ├── image-optimization.service.ts     # Kompresi foto WebP/JPEG via sharp (NFR-02)
│   │   ├── catalog.service.ts                # [Modul 4] Query filter jenis/harga/kecamatan + agregasi rating
│   │   ├── chat.service.ts                   # [Modul 5] Create/get percakapan, kirim pesan, mark read
│   │   ├── order.service.ts                  # [Modul 6] Lock harga_satuan, SELECT FOR UPDATE stok, transisi status
│   │   ├── payment.service.ts                # [Modul 7] Midtrans/Xendit sandbox + verifikasi webhook signature
│   │   ├── review.service.ts                 # [Modul 8] Validasi order selesai & 1 ulasan/item
│   │   ├── seller-dashboard.service.ts       # [Modul 9] Rekap stok, pesanan perlu direspons, penjualan selesai
│   │   ├── moderation.service.ts             # [Modul 10] Kurasi produk, tindak lanjut laporan, statistik admin
│   │   └── notification.service.ts           # [Modul 11] Simpan tabel notifikasi + dispatch email Brevo
│   │
│   ├── lib/
│   │   ├── api-response.ts                   # Helper standar envelope { success, message, data, meta, errors }
│   │   ├── app-error.ts                      # Custom error class (401, 403, 404, 409, 422)
│   │   ├── enums.ts                          # Konstanta/tipe status (cegah typo status)
│   │   ├── storage.ts                        # Simpan & baca file lokal (public/ vs private/)
│   │   └── token.ts                          # Generator opaque token + hash SHA-256 (Web Crypto / node:crypto)
│   │
│   └── types/                                # Tipe konteks Hono (user aktif, profil penjual, dll.)
│       └── hono.d.ts
│
├── storage/
│   ├── public/
│   │   └── products/                         # Foto produk terkompresi (diakses via /storage/products/...)
│   └── private/
│       ├── verifications/                    # Dokumen identitas penjual (akses terbatas: pemilik & admin)
│       └── reports/                          # Foto bukti laporan ketidaksesuaian (pelapor & admin)
└── tests/                                    # Pengujian otomatis `bun test` (mendukung bukti QA UAS)
    ├── auth.test.ts
    ├── catalog.test.ts
    ├── order.test.ts
    └── rbac.test.ts
```

---

## 4. Pemetaan 12 Modul Perangkat Lunak (Tabel 2.19)

| No | Modul (Makalah) | Lokasi Frontend | Lokasi Backend (`backend/src/`) |
| --- | --- | --- | --- |
| 1 | Modul Autentikasi | `(auth)/*`, `(member)/akun`, `auth.service.js` | `auth.routes.ts`, `auth.service.ts`, `schema/pengguna.ts` |
| 2 | Modul Verifikasi | `(seller)/penjual/verifikasi`, `seller.service.js` | `seller-verification.routes.ts`, `seller-verification.service.ts` |
| 3 | Modul Produk | `(seller)/penjual/produk/*`, `product.service.js` | `seller-product.routes.ts`, `product.service.ts`, `image-optimization.service.ts` |
| 4 | Modul Katalog | `(public)/page.jsx`, `(public)/produk/[id]`, `catalog.service.js` | `catalog.routes.ts`, `catalog.service.ts` |
| 5 | Modul Komunikasi | `(member)/chat/*`, `chat.service.js` | `chat.routes.ts`, `chat.service.ts` |
| 6 | Modul Pesanan | `(member)/pesanan/*`, `(seller)/penjual/pesanan`, `order.service.js` | `order.routes.ts`, `order.service.ts` |
| 7 | Modul Pembayaran | Panel bayar di `/pesanan/[id]`, `payment.service.js` | `payment.routes.ts`, `payment.service.ts` |
| 8 | Modul Ulasan | `ReviewModal` di `/pesanan/[id]` & ulasan di `/produk/[id]`, `review.service.js` | `review.routes.ts`, `review.service.ts` |
| 9 | Modul Dashboard Penjual | `(seller)/penjual/dasbor`, `seller.service.js` | `seller-dashboard.routes.ts`, `seller-dashboard.service.ts` |
| 10 | Modul Moderasi & Admin | `(admin)/admin/*`, `(member)/laporan`, `admin.service.js`, `report.service.js` | `admin.routes.ts`, `report.routes.ts`, `moderation.service.ts` |
| 11 | Modul Notifikasi | `(member)/notifikasi`, `NotificationBellBadge`, `notification.service.js` | `notification.routes.ts`, `notification.service.ts` |
| 12 | Modul Bantuan | `(public)/panduan` (konten statis terstruktur di FE) | Tidak membutuhkan tabel DB (`-` di Tabel 2.19) |
