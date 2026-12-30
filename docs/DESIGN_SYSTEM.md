# Design System — Banjarmasin Green Market

Dokumen ini menjadi pedoman visual, komponen UI, tata letak, dan perilaku antarmuka **Banjarmasin Green Market** yang diterjemahkan langsung dari **16 wireframe Figma** (Gambar 2.21–2.36 pada *Makalah Analisis & Desain*) serta kebutuhan nonfungsional **NFR-01 (Usability)**, **NFR-02 (Performance)**, dan **NFR-06 (Compatibility)**.

---

## 1. Arah Desain & Prinsip Utama (`unslop` + `design-taste-frontend`)

Sebelum memilih warna atau komponen, arah visual **Banjarmasin Green Market** diturunkan langsung dari dunia produknya — **bukan** dari template marketplace generik:

- **Produk**: Marketplace web *multi-vendor* yang mempertemukan bank sampah, KSM, dan UMKM pengolah limbah organik di Kota Banjarmasin dengan pembeli kompos, pupuk cair, dan pakan maggot.
- **Karakter**: Membumi, jujur, tenang.
- **Dunia Material (*World*)**: Tanah kompos matang, daun organik/mangrove Kalimantan, kertas daur ulang hangat, dan sungai Banjarmasin.
- **Momen Visual (*Moments*)**: Foto asli produk olahan (kompos gelap, botol POC, maggot) yang memimpin di kartu & detail produk, serta peta titik temu pengambilan di Kota Banjarmasin.
- **Detail Khas (*Signature*)**: Penanda **Penjual Terverifikasi** yang tenang bersama label kecamatan Kota Banjarmasin — konsisten, tanpa ikon dekoratif berlebihan atau emoji.

### Gaya Visual Web (*Style Identity*): **Clean Organic Utility Marketplace**
Gaya ini memadukan **kejelasan fungsional marketplace lokal** dengan **estetika kertas daur ulang & organik yang tenang** (selaras `design-taste-frontend` untuk situs produk/tempat nyata & 9-pass `unslop`):

| Aspek Gaya | Keputusan Style yang Diterapkan | Yang Dilarang (*Anti-Slop*) |
| --- | --- | --- |
| **Permukaan & Kedalaman** | **Flat + Quiet Hairline**: Kartu putih `#FFFFFF` di atas kanvas `#F6F7F4` dengan border tipis `1px solid #DDE3D8`; bayangan sangat halus hanya pada modal/dropdown | Glassmorphism, kartu mengambang dengan bayangan gelap tebal, gradasi warna latar, blob/glow abstrak |
| **Sudut (*Nested Radius*)** | Terukur & konsisten: input/tombol `8px`, kartu `12px`, modal/panel `16px`, badge `6px` (*soft square*, bukan semuanya pill) | Sudut terlalu bulat berlebihan pada semua elemen atau sudut tajam kaku tidak seragam |
| **Visual Produk** | **Photo-Led**: Foto asli kompos/POC/maggot mengisi penuh frame `4:3` bersih tanpa tempelan teks/stiker ramai di atas foto | Placeholder generik permanen, ilustrasi kartun/3D/shader, teks bertumpuk di atas foto |
| **Navigasi & Chrome** | Navbar putih tenang setinggi `72px` dengan 1 garis bawah tipis, tautan jelas *sentence case*, hanya **1 tombol hijau primer (`#22543D`)** per bagian | Floating pill navbar yang ramai, banyak tombol berwarna menyala bersaing di satu layar |
| **Ikonografi & Copy** | 100% **Lucide React** (`16–18px`, stroke `1.5`), warna mengikuti teks; Bahasa Indonesia langsung & ramah pemula | Emoji di label/tombol, tanda seru (`!`), label `ALL CAPS` dengan *wide tracking*, istilah marketing lebay |
| **Mikro-interaksi** | Halus & fungsional (`150–200ms`, `transition-colors` / `transition-[transform,opacity]`): kartu naik `2px` & foto zoom `1.02` saat hover, tombol sedikit tertekan saat klik | `transition-all`, `animate-pulse`/`bounce`, *3D card tilt*, animasi masuk heboh di setiap kartu |
| **Kepadatan & Ritme** | Grid `4px` ketat; form dibagi per blok topik dengan pemisah jelas; tabel berbaris lega (`52px`) agar mudah dipindai pengguna pemula | Spasi acak (`13px`/`11px`), tabel sempit padat teks, form panjang tanpa pengelompokan |

### Prinsip Eksekusi UI
1. **Ramah Pemula (*Low-Friction & Plain Indonesian*)**: Mayoritas pengelola bank sampah/UMKM berpendidikan SD–SMA (50% SD, 30% SMP, 20% SMA). Gunakan kalimat pendek Bahasa Indonesia apa adanya (*Ajukan Pesanan*, *Unggah Foto Asli*, *Sepakati Pesanan*, *Perlu perbaikan*), tanpa tanda seru, tanpa emoji, dan tanpa jargon Inggris.
2. **Kepercayaan sebagai Elemen Utama (*Trust-First UI*)**: Lencana **Penjual Terverifikasi**, foto asli produk, kondisi & mutu, rating, dan kecamatan/peta selalu terlihat jelas tanpa klik berlapis.
3. **Chrome Tenang, Konten yang Bersuara**: Latar, navbar, dan border tetap netral hangat (tidak penuh blok hijau mencolok) agar foto produk dan status transaksi langsung terbaca dengan kontras ≥ **WCAG AA (4.5:1)**. Tanpa gradasi warna-warni, tanpa glow, tanpa bayangan berwarna.
4. **Mobile-First & Ringan di 4G**: Target muat halaman utama ≤ 3 detik di jaringan 4G (NFR-02). Target sentuh minimal `44×44 px` untuk kenyamanan pengguna HP Android/iOS.

---

## 2. Token Warna — Palet Limbah Organik & Lingkungan

Palet dibangun dari **satu tangga netral hangat bernuansa kertas daur ulang & tanah kompos**, **satu warna aksen hijau daun alami** (dipakai hemat hanya pada aksi primer & elemen aktif), serta **warna semantik bernuansa alam yang diredam** (daun, sungai, sekam kering, tanah liat) agar menyatu alami dan tidak terlihat seperti warna neon template AI.

### 2.1 Tangga Netral Hangat (*Recycled Paper & Compost Soil*)

| Token CSS | Hex | Nuansa & Penggunaan |
| --- | --- | --- |
| `--color-surface-page` | `#F6F7F4` | Putih hangat bernuansa kertas daur ulang / lumut sangat tipis — latar utama halaman |
| `--color-surface` | `#FFFFFF` | Permukaan bersih — kartu produk, modal, navbar, formulir, tabel |
| `--color-surface-subtle` | `#EEF1EB` | Abu-hijau lembut — header tabel, ringkasan pesanan, tab non-aktif, area catatan |
| `--color-border-default` | `#DDE3D8` | Garis tepi tenang (*quiet hairline*) — border kartu, input, pemisah bagian |
| `--color-border-strong` | `#C5CFC0` | Border hover & tombol sekunder |

### 2.2 Teks (*Deep Compost Charcoal* — 3 Peran Teks)

| Token CSS | Hex | Kontras (di `#FFF`) | Penggunaan |
| --- | --- | :---: | --- |
| `--color-ink-primary` | `#1C241E` | `~15.5:1` | Judul halaman, nama produk, harga, teks utama |
| `--color-ink-secondary` | `#4A564D` | `~7.4:1` | Label formulir, metadata (kecamatan, tanggal, satuan), ikon |
| `--color-ink-muted` | `#667369` | `~4.8:1` | Placeholder, caption, teks bantuan (*helper text*) |
| `--color-ink-inverse` | `#FFFFFF` | — | Teks di atas tombol primer gelap |

### 2.3 Aksen Lingkungan & Bumi (*Forest Leaf & Humus Earth*)

| Token CSS | Hex | Kontras | Penggunaan |
| --- | --- | :---: | --- |
| `--color-brand-primary` | `#22543D` | `8.9:1` (dgn `#FFF`) | **Aksen utama tunggal**: tombol aksi primer (*Ajukan Pesanan*, *Kirim Pengajuan*, *Setujui*), fokus input, tab/stepper aktif |
| `--color-brand-primary-hover` | `#1B4332` | `11.1:1` (dgn `#FFF`) | Status hover tombol primer |
| `--color-brand-primary-soft` | `#E6F0EA` | — | Tint halus untuk lencana *Terverifikasi* & highlight pilihan aktif |
| `--color-brand-ink` | `#1E4D37` | `9.7:1` (di `#FFF`) | Teks tautan & teks status positif di permukaan terang |
| `--color-earth-soil` | `#7C5332` | `6.5:1` (di `#FFF`) | Aksen bumi/kompos (dipakai sangat hemat hanya untuk penanda kontekstual limbah organik/panduan, bukan tombol chrome) |
| `--color-earth-soft` | `#F4EDE4` | — | Tint sekam/tanah hangat untuk kotak tips onboarding / catatan |

### 2.4 Warna Semantik Bernuansa Alam (*Toned-Down Semantics*)

| Status Semantik | Inspirasi Alam | Teks | Latar | Border | Digunakan Untuk |
| --- | --- | --- | --- | --- | --- |
| **Success** | Daun sehat | `#1E4D37` | `#E6F0EA` | `#B5D1C0` | `terverifikasi`, `tayang`, `selesai`, `berhasil`, `disetujui` |
| **Info** | Sungai Banjarmasin | `#1F4E5F` | `#E5F0F3` | `#B4D2DC` | `disepakati`, `diambil_dikirim`, `diproses` |
| **Warning** | Sekam / daun kering | `#7C4A0E` | `#FBF2E1` | `#E8CD9A` | `menunggu`, `menunggu_verifikasi`, `diajukan`, `perlu_perbaikan`, `baru` |
| **Danger** | Tanah liat / bata | `#8B2622` | `#FBEAE9` | `#E5B7B4` | `ditolak`, `dibatalkan`, `gagal`, `kedaluwarsa`, `ditangguhkan` |
| **Neutral** | Batu sungai | `#4A564D` | `#EEF1EB` | `#D0D8CC` | `draft`, `nonaktif`, `belum_diajukan` |

> **Aturan Konsistensi**: Jangan pernah membedakan status hanya lewat warna — **selalu sertakan teks label Bahasa Indonesia yang jelas** (*sentence case*) di dalam badge. Jangan gunakan gradasi antar-hue, glow, atau hijau neon (`#22C55E` / `#00FF00`).

---

## 3. Tipografi (Typography)

- **Font Utama**: `Plus Jakarta Sans` (dimuat via `next/font/google`, fallback `system-ui, sans-serif`) — rapi, hangat, mudah dibaca di layar HP.
- **Angka Harga & Statistik**: Wajib `font-variant-numeric: tabular-nums;` dengan format seragam (`Rp 25.000 / karung`).
- **Disiplin Bobot & Huruf (`unslop`)**: Gunakan bobot **`400`–`600` saja** (hindari heading 700–900 yang terlalu berat), selalu pakai **sentence case** (bukan `ALL CAPS` dengan *wide tracking*), dan tidak memakai *italic* untuk penekanan.

| Peran | Ukuran (Desktop / Mobile) | Line Height | Weight | Penggunaan |
| --- | --- | --- | --- | --- |
| **Page Title (H1)** | `26px` / `22px` | `1.3` | `600` | Judul halaman (*Katalog produk*, *Detail pesanan*, *Dasbor penjual*) |
| **Section Heading (H2)** | `19px` / `17px` | `1.35` | `600` | Subbagian (*Informasi produk*, *Ulasan pembeli*, *Pesanan perlu direspons*) |
| **Card Title / Price (H3)** | `16px` / `15px` | `1.4` | `500`–`600` | Nama produk di katalog, nominal harga |
| **Body Default** | `15px` / `14px` | `1.55` | `400` | Deskripsi produk, pesan chat, uraian panduan |
| **Label & Button** | `14px` / `14px` | `1.4` | `500` | Label input, tombol aksi, tab navigasi |
| **Caption / Helper** | `12px` / `12px` | `1.45` | `400`–`500` | Kecamatan, tanggal, catatan helper, badge status |

---

## 4. Spasi, Grid & Layout

- **Skala Spasi**: Kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32, 48px`).
- **Lebar Maksimum Kontainer**: `max-w-7xl` (`1280px`) dengan padding horizontal `16px` (mobile), `24px` (tablet), `32px` (desktop).
- **Border Radius**:
  - Input & Tombol: `8px` (`rounded-lg`)
  - Kartu & Modal: `12px` (`rounded-xl`)
  - Badge / Pill Filter: `9999px` (`rounded-full`) atau `6px` (`rounded-md`)
- **Elevasi (*Shadow*)**: Utamakan border `1px solid #E2E8F0` alih-alih bayangan berat agar tampilan tetap bersih seperti wireframe; gunakan `shadow-sm` pada kartu interaktif dan `shadow-lg` hanya untuk modal/dropdown.

### Pola Tata Letak Halaman (Sesuai 16 Wireframe)

| Pola Layout | Halaman yang Menggunakan | Struktur Responsif |
| --- | --- | --- |
| **Editorial Split Hero + Guided Flow** | Landing Page (`/`) | Desktop: Split hero asimetris (teks kiri + foto organik kanan), 4 kartu kategori, tab alur 4 langkah Pembeli/Penjual, 3 cuplikan produk, & blok mitra. Mobile: bertumpuk vertikal. |
| **Filter Sidebar + Product Grid** | Katalog (`/katalog`) | Desktop: Sidebar filter `260px` kiri + grid 3 kolom kanan + *Spotlight Highlight Tour*. Mobile: Filter dalam drawer/sheet + grid 1–2 kolom. |
| **Split 2-Kolom (Media + Ringkasan)** | Detail Produk (`/produk/[id]`) | Desktop: Galeri foto (kiri 55%) + info harga/penjual/CTA (kanan 45%), di bawahnya Info Produk (kiri) + Ulasan Pembeli (kanan). Mobile: bertumpuk vertikal. |
| **Form + Summary Sticky Card** | Ajukan Pesanan (`/pesanan/ajukan`), Detail Pesanan (`/pesanan/[id]`), Verifikasi Penjual (`/penjual/verifikasi`) | Desktop: Konten utama kiri (`~65%`) + kartu Ringkasan/Status kanan (`~35%`). Mobile: bertumpuk vertikal. |
| **Master-Detail Split Pane** | Chat (`/chat`), Pesanan Masuk Penjual (`/penjual/pesanan`), Moderasi Admin (`/admin/moderasi`) | Desktop: Daftar item di kiri (`340px`–`380px`) + panel detail/obrolan aktif di kanan. Mobile: berpindah antar daftar & detail. |
| **Centered Auth Card** | Masuk / Daftar (`/masuk`, `/daftar`) | Kartu terpusat `max-w-md` (`440px`) dengan toggle tab *Masuk* / *Daftar*. |
| **Dashboard Overview + Table** | Dashboard Penjual (`/penjual/dasbor`), Produk Saya (`/penjual/produk`), Dashboard Admin (`/admin`) | Kartu metrik/antrean 3 kolom di atas + tabel data responsif (horizontal scroll / card fallback di mobile). |
| **Docs Sidebar + Content** | Panduan Penggunaan (`/panduan`) | Sidebar topik kiri (`240px`) + daftar langkah bernomor dengan tombol pintasan di kanan. |

---

## 5. Varian Navigasi Atas (Top Navbar)

Berdasarkan wireframe (Gambar 2.21–2.36), navbar berubah kontekstual sesuai peran pengguna agar fokus dan tidak membingungkan:

| Mode / Peran | Menu Kiri | Menu Kanan |
| --- | --- | --- |
| **Guest (Belum Login)** | `Banjarmasin Green Market` (Logo) | `Katalog` · `Daftar sebagai penjual` · `[Masuk / Daftar]` · `Panduan` |
| **Pembeli (Login)** | `Banjarmasin Green Market` | `Katalog` · `Pesanan Saya` · `Chat` · `Notifikasi` (dengan badge unread) · `[Akun Saya]` · `Panduan` |
| **Penjual (Terverifikasi)** | `Banjarmasin Green Market` | `Dasbor` · `Produk Saya` · `Pesanan Masuk` · `Chat` · `Notifikasi` · `[Akun Saya]` · `Panduan` |
| **Admin** | `Banjarmasin Green Market` | `Dasbor Admin` · `Verifikasi dan Moderasi` · `[Akun Admin]` |

> Di mobile (`< 768px`), menu sekunder masuk ke *hamburger drawer* dengan tombol aksi penting (Katalog, Chat, Pesanan, Notifikasi) tetap mudah dijangkau.

---

## 6. Komponen UI Standar

### 6.1 Tombol (*Buttons*)
- **Primary**: Latar `#22543D`, hover `#1B4332`, teks `#FFFFFF`, tinggi minimal `44px` (`py-2.5 px-4`). Hanya **1 tombol primer per kartu/form** (contoh: *Ajukan Pesanan*, *Kirim Pengajuan*, *Sepakati Pesanan*, *Setujui Penjual*).
- **Secondary / Outline**: Latar `#FFFFFF`, border `#C5CFC0`, teks `#1C241E` (contoh: *Chat Penjual*, *Lihat Detail*, *Edit*, *Tambah Produk dari Penjual Ini*).
- **Ghost / Text Link**: Tanpa latar, teks `#1E4D37` atau `#4A564D` (contoh: *Reset*, *Batal*, *Kembali ke Produk Saya*, *Laporkan Produk*).
- **Danger**: Latar `#8B2622` atau outline `#8B2622` untuk aksi destruktif/penolakan (*Nonaktifkan Produk*, *Tolak Pengajuan*, *Hapus Barang*).
- **Loading State**: Tampilkan spinner + teks kerja (*"Mengirim..."*, *"Menyimpan..."*) dan nonaktifkan tombol untuk mencegah *double submit*.
- **Transisi**: Gunakan `transition-colors` / `transition-[transform,opacity]` (jangan `transition-all`) dengan feedback tekan halus (`active:scale-[0.99]`).

### 6.2 Formulir & Validasi (Kunci NFR-01 & NFR-08)
- Setiap input wajib memiliki `<label>` terlihat (bukan hanya placeholder) dan tanda bintang `*` untuk field wajib, serta keterangan `(opsional)` untuk field tidak wajib seperti *Nomor pendaftaran*.
- **Error inline** tampil langsung di bawah input terkait dengan warna `#8B2622` dan pesan Bahasa Indonesia yang spesifik (contoh: *"Unggah minimal 1 foto asli produk"*, *"Jumlah melebihi stok tersedia (12 karung)"*).
- **Upload Foto Produk (Gambar 2.31)**: Preview thumbnail langsung (`Foto 1`, `Foto 2`, `Foto 3`), pilihan penanda *Foto Utama*, indikator ukuran/kompresi, dan teks panduan: *"Gunakan foto asli produk yang kamu jual."*

### 6.3 Kartu Produk (*Product Card* — Gambar 2.21)
Elemen wajib pada setiap kartu katalog:
1. Rasio gambar `4:3` (`object-cover`, `loading="lazy"`, fallback placeholder ramah).
2. Nama produk (maks. 2 baris, `line-clamp-2`).
3. Harga format Rupiah + satuan (`Rp 25.000 / karung`).
4. Lokasi kecamatan (`Banjarmasin Barat`).
5. Nama penjual + badge ikon centang hijau **Terverifikasi**.

### 6.4 Stepper Status Pesanan (Gambar 2.27)
Menampilkan 4 tahapan linier di bagian atas halaman *Detail Pesanan*:
1. `Diajukan` (tanggal pengajuan)
2. `Disepakati` (tanggal kesepakatan)
3. `Diambil / Dikirim` (tanggal serah terima)
4. `Selesai` (tanggal konfirmasi)
*(Jika pesanan berstatus `dibatalkan`, tampilkan banner status merah dengan keterangan pembatalan.)*

### 6.5 Komponen Peta Titik Temu (Leaflet + OpenStreetMap)
- Dimuat secara dinamis di sisi klien (`next/dynamic` dengan `ssr: false`) agar tidak mengganggu SSR dan mempercepat muat awal.
- Tinggi standar `240px`–`320px`, sudut `rounded-xl`, border `#E2E8F0`.
- Menampilkan pin lokasi pengambilan, popup alamat + kecamatan, tombol pintasan *"Buka di Peta"*, dan **wajib menyertakan atribusi OpenStreetMap** (`© OpenStreetMap contributors`) sesuai ketentuan lisensi pada Proposal UTS.
- Pada halaman *Pendaftaran/Verifikasi Penjual* dan *Edit Profil Penjual*, sediakan peta interaktif klik/geser pin untuk menentukan `latitude` dan `longitude` wilayah Kota Banjarmasin (default center: `-3.3194, 114.5908`).

### 6.6 Komponen Kosong, Memuat, & Error (*Empty / Loading / Error States*)
- **Skeleton Loader**: Untuk grid katalog, daftar pesanan, dan daftar chat agar tidak terjadi lonjakan tata letak (*CLS*).
- **Empty State**: Ikon sederhana + penjelasan singkat + tombol CTA (contoh di Notifikasi: *"Belum ada pemberitahuan"* / di Produk Saya: *"Belum ada produk. Mulai tambah produk pertama Anda."* + tombol *Tambah Produk*).
- **Dialog Konfirmasi**: Wajib dipakai untuk aksi berdampak penting (*Nonaktifkan Produk*, *Konfirmasi Penerimaan Pesanan*, *Tolak Verifikasi/Laporan*).

---

## 7. Integrasi Token ke Tailwind CSS (`globals.css`)

Frontend dapat langsung menyalin variabel berikut ke `src/app/globals.css`:

```css
@import "tailwindcss";

@theme {
  /* Aksen Lingkungan & Bumi */
  --color-brand-primary: #22543d;
  --color-brand-primary-hover: #1b4332;
  --color-brand-primary-soft: #e6f0ea;
  --color-brand-ink: #1e4d37;
  --color-earth-soil: #7c5332;
  --color-earth-soft: #f4ede4;

  /* Tangga Netral Hangat (Kertas Daur Ulang & Tanah Kompos) */
  --color-surface: #ffffff;
  --color-surface-page: #f6f7f4;
  --color-surface-subtle: #eef1eb;
  --color-border-default: #dde3d8;
  --color-border-strong: #c5cfc0;

  /* Teks (3 Peran) */
  --color-ink-primary: #1c241e;
  --color-ink-secondary: #4a564d;
  --color-ink-muted: #667369;

  /* Semantik Bernuansa Alam */
  --color-status-success-text: #1e4d37;
  --color-status-success-bg: #e6f0ea;
  --color-status-info-text: #1f4e5f;
  --color-status-info-bg: #e5f0f3;
  --color-status-warning-text: #7c4a0e;
  --color-status-warning-bg: #fbf2e1;
  --color-status-danger-text: #8b2622;
  --color-status-danger-bg: #fbeae9;

  --font-sans: var(--font-plus-jakarta-sans), ui-sans-serif, system-ui, sans-serif;
}
```

---

## 8. Sinkronisasi File Figma Resmi (32 Frame Terverifikasi)

Desain sistem ini disinkronkan langsung dengan file Figma resmi Kelompok 5:
- **URL Figma**: `https://www.figma.com/design/t0xJ3QRoLLugXVEDoxKQvt/Banjarmasin-Green-Market-%E2%80%94-Wireframe-Katalog` (`fileKey: t0xJ3QRoLLugXVEDoxKQvt`, `Page 1`)
- **Spesifikasi Grid Wireframe Desktop**: Kanvas `1440×1024 px`, tinggi navbar `73 px`, margin horizontal `72 px`, lebar konten efektif `1296 px` (`max-w-[1296px]` / `max-w-7xl`).

### 8.1 Inventaris 18 Halaman Utama Desktop
| Node ID | Nama Frame di Figma | Rute Next.js |
| --- | --- | --- |
| `1:2` | Katalog • Desktop | `/` |
| `6:2` | Detail Produk • Desktop | `/produk/[id]` |
| `11:2` | Masuk dan Daftar • Masuk *(termasuk blok `Konteks produk asal`)* | `/masuk` |
| `11:27` | Masuk dan Daftar • Daftar | `/daftar` |
| `14:2` | Profil Saya • Desktop *(memuat Nama, Email, Kecamatan, & tombol akses pengajuan penjual)* | `/akun` |
| `14:31` | Chat Pembeli–Penjual • Desktop | `/chat` |
| `25:4955` | 6 – Ajukan Pesanan | `/pesanan/ajukan` |
| `25:4977` | 7 – Pesanan Saya | `/pesanan` |
| `25:4993` | 8 – Detail Pesanan | `/pesanan/[id]` |
| `25:5033` | 9 – Pendaftaran dan Verifikasi Penjual | `/penjual/verifikasi` |
| `25:5066` | 10 – Dasbor Penjual | `/penjual/dasbor` |
| `25:5119` | 11 – Produk Saya | `/penjual/produk` |
| `25:5181` | 12 – Tambah atau Edit Produk | `/penjual/produk/tambah` & `/penjual/produk/[id]/edit` |
| `25:5238` | 13 – Pesanan Masuk | `/penjual/pesanan` |
| `25:5298` | 14 – Dasbor Admin | `/admin` |
| `25:5344` | 15 – Verifikasi dan Moderasi | `/admin/moderasi` |
| `63:1312` | 16 – Notifikasi | `/notifikasi` |
| `63:1396` | 17 – Panduan Penggunaan | `/panduan` |

### 8.2 Inventaris 14 Sheet State, Modal & Pola Responsif
Frontend wajib mengimplementasikan seluruh *edge-case* UI yang sudah dirancang di Figma pada sheet berikut:
- **Verifikasi & Produk**: `49:578` (*Verifikasi Penjual · Status*), `55:842` (*Formulir Produk · Tambah dan Edit*), `82:1878` (*Produk · Penonaktifan*).
- **Transaksi & Pembayaran**: `81:1675` (*Pengajuan · Pilih produk satu penjual*), `62:1309` (*Detail Pesanan · Tahapan transaksi*), `62:1509` (*Transaksi · Penerimaan Ulasan Laporan*), `62:1612` (*Pembayaran · Keadaan layanan sandbox*), `62:1726` (*Pesanan Penjual · Tindakan per status*).
- **Chat, Moderasi & Bantuan**: `82:1610` (*Chat · Produk dan Umum*), `82:1685` (*Chat · Mulai percakapan umum*), `61:1208` (*Moderasi · Penjual Produk Laporan*), `63:1490` (*Panduan · Topik tambahan*).
- **Feedback & Mobile**: `66:1505` (*Umpan balik · Validasi dan keadaan kosong*), `66:1506` (*Referensi Responsif · Pola Seluler*).

> **Catatan Warna & Eksekusi UI (*Skill Desain Wajib*)**: File Figma saat ini berupa *low-fidelity grayscale wireframe*. Setiap implementasi halaman/komponen di `frontend/` **wajib menerapkan skill `design-taste-frontend` (`taste-skill`) dan `unslop`** bersama palet **Eco-Green Banjarmasin** pada Bagian 2. Struktur & alur tetap mengacu pada 32 frame wireframe di atas, namun penyesuaian minor pada proporsi, spasi, hierarki, atau komponen diperbolehkan agar antarmuka terasa bersih, manusiawi, dan siap demo sebagai produk nyata.
