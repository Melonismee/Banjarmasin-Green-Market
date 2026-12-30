'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  Compass,
  CreditCard,
  Flag,
  MapPin,
  MessageCircle,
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

const GUIDE_TOPICS = [
  {
    key: 'pembeli',
    label: 'Mulai sebagai pembeli',
    heading: 'Mulai mencari dan memesan produk',
    intro:
      'Ikuti empat langkah berikut untuk menemukan kompos, pupuk cair, atau pakan maggot dari penjual terverifikasi di Kota Banjarmasin.',
    tourLabel: 'Jalankan Tur Highlight di Katalog',
    tourHref: '/katalog?tour=pembeli',
    tourSummary: 'Sorot langsung kolom pencarian, filter 5 kecamatan, kartu produk terverifikasi, dan tombol akun pada halaman Katalog.',
    steps: [
      {
        Icon: Search,
        title: 'Cari dan saring produk di katalog',
        description:
          'Gunakan kolom pencarian atau filter jenis produk, 5 kecamatan di Kota Banjarmasin, dan rentang harga agar lebih cepat menemukan produk yang sesuai.',
        ctaLabel: 'Buka Katalog',
        ctaHref: '/katalog',
      },
      {
        Icon: MapPin,
        title: 'Periksa foto asli, informasi mutu, dan lokasi',
        description:
          'Buka halaman Detail Produk untuk melihat foto asli, kondisi, informasi mutu, ulasan pembeli lain, serta peta titik pengambilan OpenStreetMap.',
        ctaLabel: 'Lihat Produk di Katalog',
        ctaHref: '/katalog',
      },
      {
        Icon: MessageCircle,
        title: 'Diskusikan kebutuhan lewat Chat Penjual',
        description:
          'Jika ingin menanyakan stok besar, jadwal ambil, atau detail kualitas, kirim pesan langsung melalui tombol Chat Penjual.',
        ctaLabel: 'Buka Chat',
        ctaHref: '/chat',
      },
      {
        Icon: ShoppingBag,
        title: 'Ajukan pesanan dan pantau statusnya',
        description:
          'Pilih Ajukan Pesanan untuk produk dari satu penjual yang sama, lalu pantau perubahan status hingga barang diterima dan berikan ulasan.',
        ctaLabel: 'Lihat Pesanan Saya',
        ctaHref: '/pesanan',
      },
    ],
  },
  {
    key: 'penjual',
    label: 'Mulai menjual',
    heading: 'Mulai menjual produk',
    intro: 'Panduan singkat bagi pengelola bank sampah, KSM, dan UMKM pengolah limbah organik di Kota Banjarmasin.',
    tourLabel: 'Jalankan Tur Highlight Verifikasi Mitra',
    tourHref: '/penjual/verifikasi?tour=verifikasi',
    verifiedTourLabel: 'Jalankan Tur Highlight Dasbor Penjual',
    verifiedTourHref: '/penjual/dasbor?tour=penjual',
    tourSummary: 'Sorot langsung bagian penting pengajuan verifikasi mitra atau area rekap, pesanan masuk, dan persediaan di Dasbor Penjual.',
    steps: [
      {
        Icon: ShieldCheck,
        title: 'Lengkapi identitas mitra',
        description:
          'Buat akun, isi identitas bank sampah, KSM, atau UMKM, tandai titik lokasi di peta, lalu unggah dokumen identitas untuk diperiksa admin.',
        ctaLabel: 'Ajukan Verifikasi Penjual',
        ctaHref: '/penjual/verifikasi',
      },
      {
        Icon: PackagePlus,
        title: 'Pasang produk pertama',
        description:
          'Setelah akun terverifikasi, isi nama produk, foto asli minimal 1 buah, harga, satuan, stok, kondisi, informasi mutu, dan alamat pengambilan.',
        ctaLabel: 'Tambah Produk',
        ctaHref: '/penjual/produk/tambah',
      },
      {
        Icon: Store,
        title: 'Respons pesanan pembeli',
        description:
          'Periksa jumlah dan stok pesanan masuk, sepakati titik temu serta jadwal pengambilan, lalu klik Sepakati Pesanan.',
        ctaLabel: 'Buka Pesanan Masuk',
        ctaHref: '/penjual/pesanan',
      },
      {
        Icon: TrendingUp,
        title: 'Selesaikan transaksi dan pantau rekap',
        description:
          'Cek status Lunas pembeli, tandai Diambil / Dikirim saat serah terima, dan pantau rekap penjualan otomatis setelah pembeli mengonfirmasi.',
        ctaLabel: 'Buka Dasbor Penjual',
        ctaHref: '/penjual/dasbor',
      },
    ],
  },
  {
    key: 'pembayaran',
    label: 'Pembayaran dan pengambilan',
    heading: 'Pembayaran Midtrans Sandbox dan pengambilan',
    intro:
      'Penjelasan lengkap alur pembayaran digital mode Midtrans Snap Sandbox (termasuk sinkronisasi status) dan serah terima barang di titik temu.',
    tourLabel: 'Jalankan Tur Highlight Pesanan & Bayar',
    tourHref: '/pesanan?tour=pembayaran',
    tourSummary: 'Sorot tab status pesanan dan arahkan langsung ke Detail Pesanan untuk melihat stepper, peta titik temu, dan panel Midtrans Sandbox.',
    steps: [
      {
        Icon: MapPin,
        title: 'Tunggu kesepakatan titik temu dari penjual',
        description:
          'Pembayaran terbuka setelah penjual memeriksa stok dan menyepakati pesanan lengkap dengan metode serah terima, alamat titik temu di peta, dan jadwal WITA.',
        ctaLabel: 'Lihat Pesanan Saya',
        ctaHref: '/pesanan',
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
          'Setelah mengambil atau menerima barang sesuai titik temu pada peta, klik Konfirmasi Penerimaan agar transaksi selesai dan fitur ulasan terbuka.',
        ctaLabel: 'Buka Pesanan Saya',
        ctaHref: '/pesanan',
      },
    ],
  },
  {
    key: 'laporan',
    label: 'Melaporkan ketidaksesuaian',
    heading: 'Melaporkan ketidaksesuaian produk',
    intro:
      'Gunakan fitur pelaporan jika kondisi, mutu, atau takaran produk tidak sesuai dengan informasi yang ditampilkan penjual.',
    tourLabel: 'Jalankan Tur Highlight Laporan',
    tourHref: '/laporan?tour=laporan',
    tourSummary: 'Sorot tombol pembuatan laporan baru serta daftar riwayat tindak lanjut dan catatan admin pada halaman Laporan.',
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
          'Pilih kategori ketidaksesuaian (foto, mutu, jumlah, atau informasi), jelaskan kronologi singkat minimal 15 karakter, dan unggah foto bukti opsional.',
        ctaLabel: 'Buka Halaman Laporan',
        ctaHref: '/laporan',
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
            Langkah visual dan tur highlight interaktif untuk pembeli serta mitra pengolah limbah di Kota Banjarmasin.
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
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
        <nav aria-label="Topik panduan" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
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
                <span>{topic.label}</span>
              </button>
            );
          })}
        </nav>

        <section aria-labelledby="guide-topic-heading" className="space-y-5">
          <div className="border-b border-border-default pb-4">
            <h2 id="guide-topic-heading" className="text-xl font-semibold text-ink-primary">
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
            <Link
              href={tourHref}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-primary-hover sm:text-sm"
            >
              <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{tourLabel}</span>
            </Link>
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
