'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Compass,
  CreditCard,
  Flag,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  PackagePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AppProviders';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';

const GUIDE_TOPICS = [
  {
    key: 'pembeli',
    roleLabel: 'Pengunjung & Pembeli',
    label: 'Mulai sebagai pembeli',
    heading: 'Mulai mencari produk di katalog',
    intro:
      'Langkah awal menemukan kompos matang, pupuk cair, pakan maggot, dan media tanam dari mitra terverifikasi di 5 kecamatan Kota Banjarmasin.',
    tourLabel: 'Jalankan Tur Highlight Katalog',
    tourHref: '/katalog?tour=pembeli',
    tourSummary:
      'Sorot langsung kolom pencarian, filter 5 kecamatan, kartu produk terverifikasi, dan tombol akun pada halaman Katalog.',
    steps: [
      {
        Icon: Search,
        title: 'Cari dan saring produk di katalog',
        description:
          'Gunakan kolom pencarian atau filter jenis produk, 5 kecamatan di Kota Banjarmasin, dan rentang harga agar lebih cepat menemukan produk yang sesuai.',
        ctaLabel: 'Buka Katalog',
        ctaHref: '/katalog?tour=pembeli',
      },
      {
        Icon: MapPin,
        title: 'Periksa foto asli, informasi mutu, dan peta lokasi',
        description:
          'Buka halaman Detail Produk untuk memeriksa foto asli, kondisi, mutu olahan, lencana Penjual Terverifikasi, ulasan pembeli, dan lokasi di peta OpenStreetMap.',
        ctaLabel: 'Lihat Contoh Produk',
        ctaHref: '/produk/1?tour=produk',
      },
      {
        Icon: ShieldCheck,
        title: 'Masuk atau daftar akun sebelum bertransaksi',
        description:
          'Saat belum masuk, tombol Ajukan Pesanan atau Chat Penjual akan mengarahkan Anda ke halaman Masuk sambil menampilkan konteks produk asal.',
        ctaLabel: 'Masuk / Daftar',
        ctaHref: '/masuk',
      },
    ],
  },
  {
    key: 'chat-pesanan',
    roleLabel: 'Pembeli',
    label: 'Chat negosiasi & pesan',
    heading: 'Chat penjual dan ajukan pesanan',
    intro:
      'Cara berdiskusi langsung dengan pengelola bank sampah atau UMKM dan menyusun pengajuan pesanan dari satu penjual yang sama.',
    tourLabel: 'Jalankan Tur Highlight Chat',
    tourHref: '/chat?tour=chat',
    secondaryTourLabel: 'Tur Detail Produk',
    secondaryTourHref: '/produk/1?tour=produk',
    tourSummary:
      'Sorot tombol Mulai Chat umum, daftar percakapan, kartu konteks produk, serta alur pengajuan pesanan 1 penjual.',
    steps: [
      {
        Icon: MessageCircle,
        title: 'Mulai chat dari produk atau tombol Mulai Chat',
        description:
          'Buka Chat Penjual dari halaman produk (kartu konteks produk muncul otomatis di atas obrolan) atau gunakan tombol Mulai Chat di menu Chat untuk menghubungi mitra mana saja.',
        ctaLabel: 'Buka Chat',
        ctaHref: '/chat?tour=chat',
      },
      {
        Icon: ShoppingBag,
        title: 'Ajukan pesanan dan gabungkan produk dari penjual yang sama',
        description:
          'Pada halaman Ajukan Pesanan, atur jumlah sesuai stok lalu gunakan tombol Tambah Produk dari Penjual Ini bila ingin memesan lebih dari satu produk dari mitra yang sama.',
        ctaLabel: 'Coba Tur Ajukan Pesanan',
        ctaHref: '/pesanan/ajukan?produk=1&tour=ajukan-pesanan',
      },
      {
        Icon: ClipboardList,
        title: 'Harga dikunci dan stok tercatat otomatis',
        description:
          'Begitu klik Kirim Pengajuan, harga satuan dikunci agar tidak berubah di tengah transaksi, stok berkurang, dan status tercatat sebagai Diajukan.',
        ctaLabel: 'Lihat Pesanan Saya',
        ctaHref: '/pesanan?tour=pembayaran',
      },
    ],
  },
  {
    key: 'pembayaran',
    roleLabel: 'Pembeli',
    label: 'Pembayaran & pengambilan',
    heading: 'Pembayaran Midtrans Sandbox dan serah terima',
    intro:
      'Alur pembayaran digital mode Midtrans Snap Sandbox (lengkap dengan verifikasi status) serta konfirmasi penerimaan dan ulasan.',
    tourLabel: 'Jalankan Tur Highlight Pesanan',
    tourHref: '/pesanan?tour=pembayaran',
    tourSummary:
      'Sorot tab filter status pesanan lalu buka Detail Pesanan untuk melihat stepper 4 tahap, peta titik temu, dan panel pembayaran Midtrans Sandbox.',
    steps: [
      {
        Icon: MapPin,
        title: 'Tunggu kesepakatan titik temu dari penjual',
        description:
          'Pembayaran terbuka setelah penjual memeriksa stok dan menyepakati pesanan lengkap dengan metode serah terima, alamat titik temu pada peta, dan jadwal WITA.',
        ctaLabel: 'Lihat Pesanan Saya',
        ctaHref: '/pesanan?tour=pembayaran',
      },
      {
        Icon: CreditCard,
        title: 'Bayar lewat Midtrans Snap Sandbox',
        description:
          'Buka Detail Pesanan berstatus Disepakati, pilih metode bayar, lalu klik Bayar Sekarang. Platform tidak menyimpan nomor kartu pembayaran Anda.',
        ctaLabel: 'Cek Status Pesanan',
        ctaHref: '/pesanan',
      },
      {
        Icon: RefreshCw,
        title: 'Verifikasi status atau coba pembayaran baru',
        description:
          'Klik Cek & Verifikasi Status untuk memuat bukti pelunasan resmi. Bila percobaan sebelumnya gagal atau kedaluwarsa, klik Coba Pembayaran Baru tanpa membuat pesanan ulang.',
        ctaLabel: 'Lihat Riwayat Pesanan',
        ctaHref: '/pesanan',
      },
      {
        Icon: PackageCheck,
        title: 'Konfirmasi penerimaan barang dan beri ulasan',
        description:
          'Setelah mengambil atau menerima barang sesuai titik temu pada peta, klik Konfirmasi Penerimaan agar transaksi selesai dan tombol Beri Ulasan terbuka.',
        ctaLabel: 'Buka Pesanan Saya',
        ctaHref: '/pesanan',
      },
    ],
  },
  {
    key: 'laporan',
    roleLabel: 'Pembeli',
    label: 'Melaporkan ketidaksesuaian',
    heading: 'Melaporkan ketidaksesuaian produk',
    intro:
      'Gunakan fitur pelaporan jika kondisi, mutu, atau takaran produk tidak sesuai dengan keterangan yang ditampilkan penjual.',
    tourLabel: 'Jalankan Tur Highlight Laporan',
    tourHref: '/laporan?tour=laporan',
    tourSummary:
      'Sorot tombol pembuatan laporan baru serta daftar riwayat status tindak lanjut dan tanggapan admin pada halaman Laporan.',
    steps: [
      {
        Icon: Flag,
        title: 'Buka tombol laporan dari Detail Pesanan atau Detail Produk',
        description:
          'Melapor dari Detail Pesanan otomatis mengaitkan nomor pesanan Anda sehingga admin lebih cepat memeriksa kronologi transaksi.',
        ctaLabel: 'Buka Pesanan Saya',
        ctaHref: '/pesanan',
      },
      {
        Icon: Search,
        title: 'Pilih jenis masalah dan sertakan uraian jelas',
        description:
          'Pilih kategori ketidaksesuaian (foto, mutu, jumlah, atau informasi), jelaskan kronologi minimal 15 karakter, dan unggah foto bukti opsional maksimal 5 MB.',
        ctaLabel: 'Buka Halaman Laporan',
        ctaHref: '/laporan?tour=laporan',
      },
      {
        Icon: Bell,
        title: 'Pantau penanganan dan catatan admin',
        description:
          'Admin meninjau laporan dan memperbarui status dari Baru menjadi Ditindaklanjuti hingga Selesai beserta catatan penanganannya.',
        ctaLabel: 'Lihat Notifikasi',
        ctaHref: '/notifikasi',
      },
    ],
  },
  {
    key: 'penjual',
    roleLabel: 'Calon Mitra & Penjual',
    label: 'Mulai menjual & verifikasi',
    heading: 'Pendaftaran dan verifikasi mitra penjual',
    intro:
      'Panduan mendaftar sebagai mitra Bank Sampah, KSM, atau UMKM pengolah limbah organik serta memantau ringkasan Dasbor Penjual.',
    tourLabel: 'Jalankan Tur Highlight Verifikasi',
    tourHref: '/penjual/verifikasi?tour=verifikasi',
    verifiedTourLabel: 'Jalankan Tur Highlight Dasbor Penjual',
    verifiedTourHref: '/penjual/dasbor?tour=penjual',
    tourSummary:
      'Sorot formulir identitas mitra, pin peta OpenStreetMap, unggah dokumen privat, panel status verifikasi, atau ringkasan Dasbor Penjual.',
    steps: [
      {
        Icon: ShieldCheck,
        title: 'Lengkapi identitas usaha dan pin peta lokasi',
        description:
          'Isi nama usaha, jenis mitra (Bank Sampah, KSM, atau UMKM), kecamatan, alamat pengambilan, lalu klik pin lokasi pada peta OpenStreetMap.',
        ctaLabel: 'Buka Verifikasi Penjual',
        ctaHref: '/penjual/verifikasi?tour=verifikasi',
      },
      {
        Icon: Store,
        title: 'Unggah dokumen identitas dan pantau status',
        description:
          'Lampirkan berkas JPG, PNG, atau PDF maksimal 5 MB (disimpan privat sesuai UU PDP). Bila ditolak, baca alasan penolakan lalu perbaiki dan ajukan ulang.',
        ctaLabel: 'Cek Status Verifikasi',
        ctaHref: '/penjual/verifikasi?tour=verifikasi',
      },
      {
        Icon: TrendingUp,
        title: 'Pantau rekap dan persediaan di Dasbor Penjual',
        description:
          'Setelah berstatus Terverifikasi, gunakan Dasbor Penjual untuk melihat omzet selesai, pesanan yang perlu direspons, dan produk dengan stok menipis.',
        ctaLabel: 'Buka Dasbor Penjual',
        ctaHref: '/penjual/dasbor?tour=penjual',
      },
    ],
  },
  {
    key: 'kelola-penjual',
    roleLabel: 'Penjual Terverifikasi',
    label: 'Kelola produk & pesanan',
    heading: 'Pasang produk dan proses pesanan masuk',
    intro:
      'Langkah praktis mengisi formulir produk (target NFR-01 di bawah 10 menit), menanggapi catatan kurasi admin, dan memproses pesanan pembeli.',
    tourLabel: 'Jalankan Tur Formulir Tambah Produk',
    tourHref: '/penjual/produk/tambah?tour=tambah-produk',
    secondaryTourLabel: 'Tur Pesanan Masuk',
    secondaryTourHref: '/penjual/pesanan?tour=pesanan-penjual',
    tourSummary:
      'Sorot 3 kelompok pengisian formulir produk (foto asli, harga/stok, mutu/lokasi) atau alur kerja Pesanan Masuk termasuk penanda Lunas.',
    steps: [
      {
        Icon: PackagePlus,
        title: 'Isi 3 kelompok formulir produk dan unggah foto asli',
        description:
          'Lengkapi identitas + minimal 1 foto asli (pilih Foto Utama), harga/satuan/stok, serta kondisi, info mutu, dan lokasi pengambilan. Nomor pendaftaran bersifat opsional.',
        ctaLabel: 'Buka Tambah Produk',
        ctaHref: '/penjual/produk/tambah?tour=tambah-produk',
      },
      {
        Icon: Package,
        title: 'Pantau hasil kurasi dan nonaktifkan tanpa hapus riwayat',
        description:
          'Produk baru menunggu pemeriksaan admin sebelum tayang. Bila ada catatan Perlu Perbaikan, edit dan ajukan ulang. Gunakan Nonaktifkan jika stok sementara kosong.',
        ctaLabel: 'Buka Produk Saya',
        ctaHref: '/penjual/produk?tour=produk-penjual',
      },
      {
        Icon: ClipboardList,
        title: 'Sepakati titik temu, cek status Lunas, dan serahkan barang',
        description:
          'Di Pesanan Masuk, isi metode serah terima, titik temu, dan jadwal WITA. Setelah pembeli melunasi pembayaran (tanda Lunas tampil), klik Tandai Diambil / Dikirim.',
        ctaLabel: 'Buka Pesanan Masuk',
        ctaHref: '/penjual/pesanan?tour=pesanan-penjual',
      },
    ],
  },
  {
    key: 'admin',
    roleLabel: 'Admin Pengelola',
    label: 'Moderasi & kurasi (Admin)',
    heading: 'Verifikasi mitra, kurasi produk, dan laporan',
    intro:
      'Panduan ringkas bagi Admin pengelola platform untuk menjaga kepercayaan mitra, mutu katalog, dan rekap statistik pembinaan.',
    tourLabel: 'Jalankan Tur Highlight Moderasi Admin',
    tourHref: '/admin/moderasi?tour=admin',
    tourSummary:
      'Sorot tiga tab moderasi (Penjual, Produk, Laporan), antrean terlama dulu (FIFO), serta kolom catatan pemeriksaan wajib.',
    steps: [
      {
        Icon: TrendingUp,
        title: 'Pantau antrean dan statistik di Dasbor Admin',
        description:
          'Dasbor Admin menampilkan jumlah antrean verifikasi penjual, pemeriksaan produk, laporan pembeli, item terlama, serta statistik mitra dan transaksi selesai.',
        ctaLabel: 'Buka Dasbor Admin',
        ctaHref: '/admin',
      },
      {
        Icon: ShieldCheck,
        title: 'Verifikasi identitas mitra dan kurasi produk',
        description:
          'Periksa dokumen identitas privat mitra dan foto asli produk secara berurutan dari yang terlama. Saat menolak atau meminta perbaikan, isi catatan yang jelas.',
        ctaLabel: 'Buka Moderasi Admin',
        ctaHref: '/admin/moderasi?tour=admin',
      },
      {
        Icon: CheckCircle2,
        title: 'Tindak lanjuti laporan ketidaksesuaian pembeli',
        description:
          'Buka tab Laporan, periksa kronologi dan bukti, ubah status menjadi Ditindaklanjuti lalu Selesai atau Ditolak disertai catatan agar pelapor menerima notifikasi.',
        ctaLabel: 'Buka Tab Laporan',
        ctaHref: '/admin/moderasi?tab=laporan&tour=admin',
      },
    ],
  },
];

export default function GuideView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const topicParam = searchParams.get('topik');
  const validParam = GUIDE_TOPICS.some((t) => t.key === topicParam) ? topicParam : null;
  const [activeKey, setActiveKey] = useState(validParam || 'pembeli');

  useEffect(() => {
    if (validParam) {
      setActiveKey(validParam);
    }
  }, [validParam]);

  const activeTopic = GUIDE_TOPICS.find((t) => t.key === activeKey) || GUIDE_TOPICS[0];
  const isVerifiedSeller =
    user?.peran === 'penjual' && user?.profil_penjual?.status_verifikasi === 'terverifikasi';

  const tourHref =
    activeTopic.key === 'penjual' && isVerifiedSeller
      ? activeTopic.verifiedTourHref
      : activeTopic.tourHref;
  const tourLabel =
    activeTopic.key === 'penjual' && isVerifiedSeller
      ? activeTopic.verifiedTourLabel
      : activeTopic.tourLabel;

  const handleSelectTopic = (key) => {
    setActiveKey(key);
    router.replace(`/panduan?topik=${key}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Panduan penggunaan</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Tujuh topik panduan lengkap dengan tur highlight interaktif untuk Pembeli, Penjual, dan Admin Banjarmasin Green Market.
          </p>
        </div>
        <Link
          href="/katalog"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <span>Ke Katalog Produk</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>

      {/* Layout 2 kolom sesuai Figma 63:1396 */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <nav
          aria-label="Topik panduan"
          className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {GUIDE_TOPICS.map((topic, idx) => {
            const isActive = topic.key === activeTopic.key;
            return (
              <button
                key={topic.key}
                type="button"
                onClick={() => handleSelectTopic(topic.key)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-colors lg:w-full',
                  isActive
                    ? 'border-brand-primary bg-brand-primary-soft text-brand-ink'
                    : 'border-transparent bg-transparent text-ink-secondary hover:bg-surface hover:text-ink-primary',
                ].join(' ')}
              >
                <span className="tabular-nums text-xs opacity-75">0{idx + 1}</span>
                <span className="whitespace-nowrap lg:whitespace-normal">{topic.label}</span>
              </button>
            );
          })}
        </nav>

        <section aria-labelledby="guide-topic-heading" className="space-y-5">
          <div className="border-b border-border-default pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{activeTopic.roleLabel}</Badge>
            </div>
            <h2 id="guide-topic-heading" className="mt-2 text-xl font-semibold text-ink-primary">
              {activeTopic.heading}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{activeTopic.intro}</p>
          </div>

          {/* Banner Pemicu Tur Highlight Interaktif untuk Topik Aktif */}
          <Card
            padding="md"
            subtle
            className="flex flex-col gap-4 border-brand-primary/35 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-ink">
                <Compass className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-primary">Tur highlight langsung di layar aplikasi</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{activeTopic.tourSummary}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              {activeTopic.secondaryTourHref && (
                <Link
                  href={activeTopic.secondaryTourHref}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-page"
                >
                  <span>{activeTopic.secondaryTourLabel}</span>
                </Link>
              )}
              <Link
                href={tourHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-primary-hover sm:text-sm"
              >
                <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{tourLabel}</span>
              </Link>
            </div>
          </Card>

          <ol className="space-y-3.5">
            {activeTopic.steps.map((step, index) => {
              const Icon = step.Icon;
              return (
                <li key={step.title}>
                  <Card padding="md" className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-ink">
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-ink-muted">
                          0{index + 1}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-medium text-ink-primary">{step.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{step.description}</p>
                      </div>
                    </div>
                    <Link
                      href={step.ctaHref}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle sm:mt-0.5"
                    >
                      <span>{step.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                  </Card>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
