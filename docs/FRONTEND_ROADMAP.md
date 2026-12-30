# Roadmap Tahapan Pengerjaan Frontend — Banjarmasin Green Market

Dokumen ini adalah panduan kerja **step-by-step** untuk **Frontend Developer (`Muhammad Ibnu Sina`)** agar pengerjaan antarmuka Next.js terarah dari awal sampai siap demo UAS, sinkron dengan **32 frame Figma**, dan **mudah dilanjutkan atau disambungkan oleh tim Backend setelah `git pull`**.

> **Aturan Wajib Progres & GitHub Push (`https://github.com/Melonismee/Banjarmasin-Green-Market.git`)**:
> 1. Setiap kali 1 item/halaman/fase selesai dikerjakan dan lolos verifikasi lokal (`npm run lint` & `npm run build`), **WAJIB langsung centang (`- [ ]` → `- [x]`)** pada checklist fase di bawah dan perbarui status di **Tabel Pelacakan Status** (Bagian 1).
> 2. **Setelah dicentang, WAJIB langsung `git commit` dan `git push` ke GitHub** pada commit yang sama agar rekan tim (terutama Backend) langsung melihat progres terbaru setiap kali menjalankan `git pull`.

---

## 1. Tabel Pelacakan Status (Update Rutin Setelah Push)

Keterangan status: `Belum` · `UI + Mock` · `Tersambung API` · `Lulus QA`

| Modul / Halaman | Rute Next.js | FR | Tier UAS | Figma Node | Status FE | Tersambung BE? |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| Landing Page & Alur Cara Kerja | `/` | FR-04, FR-13 | Tier 1 | `CR-07` | UI + Live API | Ya (API Live) |
| Katalog Produk, Filter & Tur Highlight | `/katalog` | FR-04, FR-13 | Tier 1 | `1:2` | UI + Live API | Ya (API Live) |
| Detail Produk + Peta + Ulasan | `/produk/[id]` | FR-04, FR-08 | Tier 1 | `6:2` | UI + Live API | Ya (API Live) |
| Masuk & Daftar Akun | `/masuk`, `/daftar` | FR-01 | Tier 1 | `11:2`, `11:27` | UI + Live API | Ya (API Live) |
| Profil Saya | `/akun` | FR-01 | Tier 1 | `14:2` | UI + Live API | Ya (API Live) |
| Panduan Penggunaan & Tur 7 Topik | `/panduan` | FR-13 | Tier 1 | `63:1396`, `63:1490` | UI Selesai | Statis FE |
| Pendaftaran & Verifikasi Penjual | `/penjual/verifikasi` | FR-02 | Tier 1 | `25:5033`, `49:578` | UI + Live API | Ya (API Live) |
| Produk Saya & Penonaktifan | `/penjual/produk` | FR-03 | Tier 1 | `25:5119`, `82:1878` | UI + Live API | Ya (API Live) |
| Tambah / Edit Produk | `/penjual/produk/tambah`, `[id]/edit` | FR-03 | Tier 1 | `25:5181`, `55:842` | UI + Live API | Ya (API Live) |
| Dasbor Admin | `/admin` | FR-10 | Tier 1 | `25:5298` | UI + Live API | Ya (API Live) |
| Verifikasi & Moderasi Admin | `/admin/moderasi` | FR-02, FR-10, FR-12 | Tier 1 | `25:5344`, `61:1208` | UI + Live API | Ya (API Live) |
| Chat Pembeli–Penjual | `/chat`, `/chat/[id]` | FR-05 | Tier 1 | `14:31`, `82:1610`, `82:1685` | UI + Live API | Ya (API Live) |
| Ajukan Pesanan (1 Penjual) | `/pesanan/ajukan` | FR-06 | Tier 1 | `25:4955`, `81:1675` | UI + Live API | Ya (API Live) |
| Pesanan Saya (Pembeli) | `/pesanan` | FR-06 | Tier 1 | `25:4977` | UI + Live API | Ya (API Live) |
| Detail Pesanan + Ulasan + Peta | `/pesanan/[id]` | FR-06, FR-07, FR-08 | Tier 1 | `25:4993`, `62:1309`, `62:1509` | UI + Live API | Ya (API Live) |
| Pesanan Masuk (Penjual) | `/penjual/pesanan` | FR-06 | Tier 1 | `25:5238`, `62:1726` | UI + Live API | Ya (API Live) |
| Dasbor Penjual | `/penjual/dasbor` | FR-09 | Tier 2 | `25:5066` | UI + Live API | Ya (API Live) |
| Notifikasi | `/notifikasi` | FR-11 | Tier 2 | `63:1312` | UI + Live API | Ya (API Live) |
| Laporan Saya & Form Lapor | `/laporan` + Modal | FR-12 | Tier 2 | `62:1509` | UI + Live API | Ya (API Live) |
| Panel Pembayaran Midtrans Sandbox | Di `/pesanan/[id]` | FR-07 | Tier 2 | `62:1612` | UI + Live API | Ya (Midtrans Sandbox) |
| Pola Responsif Seluler | Semua rute | NFR-06 | Tier 2 | `66:1506` | UI Selesai | N/A |

---

## 2. Tahapan Kerja Detail (Fase 0 s.d. Fase 5)

### Fase 0 — Fondasi Proyek, Design System & Lapisan Mock/API *(Selesai)*
**Tujuan**: Menyiapkan proyek **Next.js (React) + JavaScript** yang rapi, konsisten dengan palet limbah & lingkungan, dan siap beralih mulus dari Mock ke Bun + Hono API.
- [x] Inisialisasi **Next.js (React, App Router) + JavaScript + Tailwind CSS v4** di folder `frontend/` (dengan `jsconfig.json` path alias `@/*`).
- [x] Pasang dependensi inti: `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `@tanstack/react-query`, `leaflet`, `react-leaflet`, `@fontsource/plus-jakarta-sans`.
- [x] Buat `frontend/.env.example` sesuai [TECH_STACK.md](./TECH_STACK.md) (default `NEXT_PUBLIC_USE_MOCK_API="true"`).
- [x] Terapkan palet warna **Limbah Organik & Lingkungan** + style *Clean Organic Utility Marketplace* & font `Plus Jakarta Sans` lokal di `src/app/globals.css` dan `src/app/layout.jsx` ([DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)).
- [x] Buat `src/lib/constants.js` (5 kecamatan Banjarmasin, peta label & warna badge untuk 5 siklus status) dan `src/lib/format.js` (`formatRupiah`, `formatTanggalWITA`).
- [x] Buat `src/lib/api-client.js` (injeksi Bearer token, penanganan error `401`/`403`/`422`/`409`) dan `src/mocks/mock-store.js` (data dummy realistis Banjarmasin persis sesuai [API_CONTRACT.md](./API_CONTRACT.md) & `database/seed_dummy.sql`).
- [x] Bangun komponen primitif di `src/components/ui/`: `Button`, `Input`, `Textarea`, `Select`, `Badge`, `Card`, `Modal`, `ConfirmDialog`, `Tabs`, `Pagination`, `Skeleton`, `EmptyState`, `Alert`.
- [x] Bangun `src/components/layout/Navbar.jsx` (4 varian: Guest, Pembeli, Penjual, Admin + *mobile drawer*) dan `AuthGuard.jsx`.
- [x] Bangun wrapper peta dinamis `src/components/map/LeafletMapView.jsx` & `LeafletMapPicker.jsx` (`ssr: false`, atribusi OSM).

**Definition of Done (Fase 0)**: `npm run dev` dan `npm run build` lolos tanpa error; semua komponen UI dasar tampil bersih; mode mock bisa dipanggil dari `services/`.

---

### Fase 1 — Tier 1: Katalog Publik, Autentikasi, Profil & Panduan (`FR-04`, `FR-01`, `FR-13`) *(Selesai — UI + Mock)*
**Tujuan**: Pengunjung bisa menjelajah katalog produk, login/daftar, mengelola profil, dan membaca panduan.
- [x] **Halaman Katalog (`/`)** — Figma `1:2` & `66:1505` (empty state):
  - Search bar kata kunci, sidebar filter (Jenis produk, 5 Kecamatan Banjarmasin, Rentang harga min–maks, tombol Reset & Terapkan), sort, grid produk 3 kolom + paginasi, plus modal filter mobile.
  - Kartu produk menampilkan foto `4:3` terkompresi, nama, `Rp harga / satuan`, kecamatan, nama penjual + lencana **Terverifikasi**.
- [x] **Halaman Detail Produk (`/produk/[id]`)** — Figma `6:2`:
  - Galeri foto utama + thumbnail, info harga/stok/penjual terverifikasi, tombol *Ajukan Pesanan*, *Chat Penjual*, *Laporkan Produk*, tombol bagikan tautan WhatsApp & salin tautan.
  - Bagian bawah: *Informasi produk* (jenis, kondisi, mutu, deskripsi, nomor pendaftaran opsional), peta lokasi pengambilan Leaflet + OSM, dan daftar *Ulasan pembeli* + rata-rata rating.
- [x] **Halaman Masuk (`/masuk`) & Daftar (`/daftar`)** — Figma `11:2`, `11:27`:
  - Tab toggle *Masuk* / *Daftar*; tampilkan kartu **Konteks produk asal** saat diarahkan login dari halaman produk (`?redirect=...&produk=...`).
  - Validasi Zod Bahasa Indonesia + simpan sesi/token + redirect otomatis sesuai peran (Admin → `/admin`, Penjual → `/penjual/dasbor`, Pembeli → `/`).
  - *(Mode demo mock)*: Tersedia tombol akun uji cepat (Pembeli, Penjual Terverifikasi, Penjual Menunggu, Admin) saat `NEXT_PUBLIC_USE_MOCK_API=true`.
- [x] **Halaman Profil Saya (`/akun`)** — Figma `14:2`:
  - Form edit data akun (`nama`, `no_telepon`, `kecamatan`) & tombol pintasan **Ajukan Verifikasi Penjual** bagi pembeli yang ingin menjadi mitra.
- [x] **Halaman Panduan Penggunaan (`/panduan`)** — Figma `63:1396`, `63:1490`:
  - Sidebar 7 topik panduan berbasis peran (*Mulai sebagai pembeli*, *Chat negosiasi & pesan*, *Pembayaran & pengambilan*, *Melaporkan ketidaksesuaian*, *Mulai menjual & verifikasi*, *Kelola produk & pesanan*, *Moderasi & kurasi Admin*) + langkah bernomor + tombol pemicu **Tur Highlight Interaktif** ke 12 halaman inti.

**Definition of Done (Fase 1)**: Guest bisa filter katalog, lihat detail + peta, login/register, edit profil, dan buka panduan dengan validasi lengkap.

---

### Fase 2 — Tier 1: Alur Penjual & Moderasi Admin (`FR-02`, `FR-03`, `FR-10`) *(Selesai — UI + Mock)*
**Tujuan**: Menuntaskan alur suplai & kepercayaan (*trust*) — daftar mitra, verifikasi admin, upload produk, kurasi admin.
- [x] **Pendaftaran & Verifikasi Penjual (`/penjual/verifikasi`)** — Figma `25:5033`, `49:578`:
  - Form identitas mitra (nama usaha, jenis mitra, kecamatan, alamat, *LeafletMapPicker* koordinat, upload dokumen identitas).
  - Panel kanan status verifikasi untuk semua state: `belum_diajukan`, `menunggu`, `ditolak` (tampilkan alasan + tombol ajukan ulang), dan `terverifikasi` (tampilkan tombol ke Dasbor Penjual).
- [x] **Produk Saya (`/penjual/produk`)** — Figma `25:5119`, `82:1878`:
  - Search + filter status (`tayang`, `menunggu_verifikasi`, `perlu_perbaikan`, `ditolak`, `nonaktif`), tabel produk, banner *Catatan admin* untuk produk `perlu_perbaikan`, serta dialog konfirmasi **Nonaktifkan Produk** (menjelaskan riwayat pesanan tetap aman).
- [x] **Tambah & Edit Produk (`/penjual/produk/tambah`, `/penjual/produk/[id]/edit`)** — Figma `25:5181`, `55:842`:
  - Formulir sederhana 3 kelompok sesuai wireframe (Identitas & Foto Asli min. 1, Harga & Stok, Kondisi/Mutu/Lokasi + Nomor pendaftaran opsional).
  - Preview multi-foto + pilih *Foto Utama* + validasi pesan error ramah pemula (target NFR-01: bisa diisi ≤ 10 menit tanpa bantuan).
- [x] **Dasbor Admin (`/admin`)** — Figma `25:5298`:
  - 3 kartu antrean (*Verifikasi penjual*, *Pemeriksaan produk*, *Laporan pembeli*) lengkap dengan jumlah dan item terlama + tombol aksi langsung ke tab terkait.
  - Ringkasan statistik platform per periode (mitra terverifikasi, produk tayang, transaksi selesai).
- [x] **Verifikasi & Moderasi Admin (`/admin/moderasi`)** — Figma `25:5344`, `61:1208`:
  - 3 tab: **Penjual**, **Produk**, **Laporan** dengan layout *master-detail split pane*.
  - Aksi: *Setujui / Tolak* penjual (wajib alasan saat tolak), *Setujui & Tayangkan / Minta Perbaikan* produk (wajib catatan), dan *Tandai Ditindaklanjuti / Selesaikan* laporan.

**Definition of Done (Fase 2)**: Alur daftar mitra → verifikasi admin → tambah produk → kurasi admin → produk muncul di katalog bekerja penuh di mode mock.

---

### Fase 3 — Tier 1: Chat, Pemesanan, Peta Titik Temu & Ulasan (`FR-05`, `FR-06`, `FR-08`) *(Selesai — UI + Mock)*
**Tujuan**: Menuntaskan alur transaksi utama dari negosiasi sampai ulasan pembeli.
- [x] **Halaman Chat (`/chat`, `/chat/[id]`)** — Figma `14:31`, `82:1610`, `82:1685`:
  - Daftar percakapan kiri (cari, tombol *Mulai Chat* umum, cuplikan & badge belum dibaca) + ruang pesan kanan.
  - *Product context card* muncul jika chat dimulai dari Detail Produk; dukung *polling* ringan (hook `useChatPolling`) saat terhubung API.
- [x] **Halaman Ajukan Pesanan (`/pesanan/ajukan`)** — Figma `25:4955`, `81:1675`:
  - Terikat 1 penjual + modal *Tambah Produk dari Penjual Ini* (hanya produk tayang milik penjual yang sama).
  - Input jumlah dengan validasi stok real-time, kalkulasi subtotal & total, tombol *Kirim Pengajuan*.
- [x] **Pesanan Saya (`/pesanan`)** — Figma `25:4977`:
  - Search + tab filter status (`Semua`, `Diajukan`, `Disepakati`, `Diambil / Dikirim`, `Selesai`) + paginasi.
- [x] **Detail Pesanan (`/pesanan/[id]`)** — Figma `25:4993`, `62:1309`, `62:1509`:
  - Stepper 4 tahap transaksi, daftar item + harga terkunci, panel **Titik temu & jadwal pengambilan** dengan peta Leaflet + OSM, tombol *Chat Penjual* & *Laporkan Ketidaksesuaian*.
  - Dialog **Konfirmasi Penerimaan** saat status `diambil_dikirim` → berubah `selesai`.
  - Modal **Beri Ulasan** (bintang 1–5 + komentar) per item pesanan setelah `selesai`, dan berubah jadi **Lihat Ulasan** setelah dikirim.
- [x] **Pesanan Masuk Penjual (`/penjual/pesanan`)** — Figma `25:5238`, `62:1726`:
  - Split pane daftar pesanan kiri + panel detail & aksi per status kanan:
    - `diajukan`: Form isi `metode_serah`, `titik_temu`, `jadwal_pengambilan` + tombol *Sepakati Pesanan*.
    - `disepakati`: Tombol *Tandai Diambil / Dikirim*.
    - `diambil_dikirim` / `selesai`: Info status & ringkasan.

**Definition of Done (Fase 3)**: Seluruh alur end-to-end Tier 1 (8 `Must` + `FR-13`) dapat didemonstrasikan mulus dari awal sampai akhir!

---

### Fase 4 — Tier 2: Pelengkap (`Should`) & Polish Responsif Mobile *(Selesai — UI + Mock)*
**Tujuan**: Melengkapi nilai tambah prototipe sesuai seluruh wireframe Figma.
- [x] **Dasbor Penjual (`/penjual/dasbor`)** — Figma `25:5066` (`FR-09`): Tabel *Pesanan perlu direspons*, *Persediaan produk*, dan kartu *Rekap penjualan*.
- [x] **Notifikasi (`/notifikasi`)** — Figma `63:1312` (`FR-11`): Tab *Semua* / *Belum Dibaca*, *Tandai Semua Dibaca*, klik item langsung navigasi ke objek terkait, plus badge angka di Navbar.
- [x] **Pelaporan Ketidaksesuaian (`/laporan` & Modal Lapor)** — Figma `62:1509` (`FR-12`): Form lapor dari Detail Pesanan / Detail Produk (pilih jenis masalah, uraian, upload bukti) + daftar status laporan pembeli.
- [x] **Panel Pembayaran Sandbox (di `/pesanan/[id]`)** — Figma `62:1612` (`FR-07`): Pilih metode bayar, status `menunggu` / `berhasil` / `gagal` / `kedaluwarsa`, riwayat percobaan, dan tombol *Coba Pembayaran Baru*.
- [x] **Audit Responsif Mobile (`360px`–`430px`)** — Figma `66:1506` (NFR-06): Drawer filter katalog, galeri mobile, chat split jadi navigasi 2 halaman, tabel responsif/card di HP, target klik ≥ `44×44 px`.

---

### Fase 5 — Integrasi Backend Bun + Hono, Uji Performa & Handoff UAS
**Tujuan**: Menghubungkan Frontend ke Bun + Hono API milik Backend, memastikan performa 4G, dan mendukung pengujian QA/UAT.
- [ ] Matikan mode mock (`NEXT_PUBLIC_USE_MOCK_API=false`) secara bertahap seiring endpoint Backend selesai (mulai dari Gelombang 1: Auth → Verifikasi → Produk → Katalog → Chat → Pesanan → Ulasan → Admin).
- [ ] Verifikasi error handling `401` (session expired → redirect `/masuk`), `403`, `409`, dan `422` (tampil inline Bahasa Indonesia).
- [ ] Uji kecepatan muat halaman utama (Lighthouse / Chrome DevTools throttling **Fast 4G**) agar memenuhi **NFR-02 (≤ 3 detik)**.
- [ ] Dukung QA (`Ahmad Alif Pratama Putra`) menjalankan minimal **10–14 test case** (TC-01 s.d. TC-14) dan ambil tangkapan layar bukti untuk Bab IV & V Laporan Akhir UAS.
- [ ] Pastikan tidak ada kredensial sensitif di repo & dokumentasikan penyesuaian di [CHANGE_LOG.md](./CHANGE_LOG.md).
