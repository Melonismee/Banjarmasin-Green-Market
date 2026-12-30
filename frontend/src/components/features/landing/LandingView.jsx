'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Compass,
  CreditCard,
  MapPin,
  MessageCircle,
  PackageCheck,
  PackagePlus,
  Search,
  ShieldCheck,
  Store,
  TrendingUp,
} from 'lucide-react';
import { catalogService } from '@/services/catalog.service';
import { KECAMATAN_BANJARMASIN } from '@/lib/constants';
import ProductCard from '@/components/features/catalog/ProductCard';
import Card from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Feedback';

const CATEGORY_CARDS = [
  {
    id_kategori: 1,
    name: 'Kompos',
    summary: 'Pupuk kompos padat matang untuk pot, pekarangan, dan lahan tanam.',
    image: '/images/products/kompos-matang.jpg',
  },
  {
    id_kategori: 2,
    name: 'Pupuk Cair',
    summary: 'Pupuk organik cair dan eco-enzyme hasil fermentasi limbah organik.',
    image: '/images/products/pupuk-cair.jpg',
  },
  {
    id_kategori: 3,
    name: 'Pakan Maggot',
    summary: 'Maggot BSF segar dan kering tinggi protein untuk ikan dan unggas.',
    image: '/images/products/pakan-maggot.jpg',
  },
  {
    id_kategori: 4,
    name: 'Media Tanam',
    summary: 'Campuran kompos, sekam bakar, dan bahan organik siap pakai.',
    image: '/images/products/media-tanam.jpg',
  },
];

const FLOW_MODES = {
  pembeli: {
    label: 'Cara Membeli',
    tourHref: '/katalog?tour=pembeli',
    tourLabel: 'Mulai Tur Highlight Pembeli',
    guideHref: '/panduan?topik=pembeli',
    steps: [
      {
        num: '01',
        Icon: Search,
        title: 'Cari dan saring di katalog',
        desc: 'Filter berdasarkan jenis produk, rentang harga, dan 5 kecamatan di Kota Banjarmasin.',
      },
      {
        num: '02',
        Icon: MessageCircle,
        title: 'Chat dan ajukan pesanan',
        desc: 'Tanyakan stok atau mutu langsung ke penjual, lalu ajukan pesanan dari satu mitra yang sama.',
      },
      {
        num: '03',
        Icon: CreditCard,
        title: 'Sepakati titik temu dan bayar',
        desc: 'Penjual mengisi titik temu di peta dan jadwal WITA, lalu pembeli menyelesaikan pembayaran Midtrans Sandbox.',
      },
      {
        num: '04',
        Icon: PackageCheck,
        title: 'Terima barang dan beri ulasan',
        desc: 'Konfirmasi penerimaan setelah serah terima agar transaksi selesai dan ulasan produk terbuka.',
      },
    ],
  },
  penjual: {
    label: 'Cara Menjual',
    tourHref: '/penjual/verifikasi?tour=verifikasi',
    tourLabel: 'Mulai Tur Highlight Penjual',
    guideHref: '/panduan?topik=penjual',
    steps: [
      {
        num: '01',
        Icon: ShieldCheck,
        title: 'Ajukan verifikasi mitra',
        desc: 'Lengkapi data bank sampah, KSM, atau UMKM, tentukan pin peta lokasi, dan unggah dokumen identitas.',
      },
      {
        num: '02',
        Icon: PackagePlus,
        title: 'Pasang produk berfoto asli',
        desc: 'Isi harga, satuan, stok, kondisi, dan mutu produk dengan minimal 1 foto asli untuk kurasi admin.',
      },
      {
        num: '03',
        Icon: MapPin,
        title: 'Sepakati jadwal pengambilan',
        desc: 'Respons pesanan masuk dengan menetapkan metode serah terima, alamat titik temu, dan waktu WITA.',
      },
      {
        num: '04',
        Icon: TrendingUp,
        title: 'Pantau stok dan rekap',
        desc: 'Cek status lunas pembeli, tandai barang diambil atau dikirim, lalu pantau rekap penjualan di dasbor.',
      },
    ],
  },
};

export default function LandingView() {
  const [flowMode, setFlowMode] = useState('pembeli');
  const activeFlow = FLOW_MODES[flowMode];

  const featuredQuery = useQuery({
    queryKey: ['landing-featured-products'],
    queryFn: () => catalogService.getProducts({ sort: 'terbaru', per_page: 3 }),
  });

  const featuredProducts = featuredQuery.data?.data || [];

  return (
    <div className="space-y-16 pb-4 sm:space-y-20">
      {/* Seksi 1: Hero Utama (Split Asimetris, Tenang & Nyata) */}
      <section className="grid grid-cols-1 items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-12 lg:pt-6">
        <div className="space-y-5 lg:col-span-6">
          <p className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink">
            <span className="h-2 w-2 rounded-full bg-brand-primary" aria-hidden="true" />
            <span>Kota Banjarmasin · Bank Sampah, KSM, dan UMKM Terverifikasi</span>
          </p>

          <h1 className="text-3xl font-semibold leading-[1.16] tracking-tight text-ink-primary sm:text-4xl lg:text-[42px]">
            Produk olahan sampah organik dari mitra terverifikasi Kota Banjarmasin
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-secondary">
            Banjarmasin Green Market mempertemukan pengolah sampah organik lokal dengan petani perkotaan, penghobi
            tanaman, peternak, dan warga. Setiap mitra diperiksa identitasnya dan titik pengambilan tampil jelas di
            peta.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/katalog"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-brand-primary-hover active:scale-[0.99]"
            >
              <span>Jelajahi Katalog</span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link
              href="/katalog?tour=pembeli"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary transition-[background-color,transform] duration-150 hover:bg-surface-subtle active:scale-[0.99]"
            >
              <Compass className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>Mulai Tur Panduan</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-border-default bg-surface-subtle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/products/kompos-matang.jpg"
              alt="Pupuk kompos organik matang dari mitra pengolah sampah Kota Banjarmasin"
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
            />
          </div>
        </div>
      </section>

      {/* Seksi 2: 4 Kategori Produk & Cakupan 5 Kecamatan */}
      <section aria-labelledby="heading-kategori" className="space-y-6 border-t border-border-default pt-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="heading-kategori" className="text-2xl font-semibold text-ink-primary">
              Jenis olahan organik yang tersedia
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Pilih kategori untuk langsung menyaring produk tayang di katalog Banjarmasin.
            </p>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-ink hover:underline"
          >
            <span>Lihat semua kategori</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.id_kategori}
              href={`/katalog?id_kategori=${cat.id_kategori}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-border-default bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="text-base font-semibold text-ink-primary group-hover:text-brand-ink">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{cat.summary}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-ink">
                  <span>Buka katalog</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Cakupan 5 Kecamatan Kota Banjarmasin */}
        <Card padding="md" subtle className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-ink-primary">
            <MapPin className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Cari langsung berdasarkan kecamatan</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {KECAMATAN_BANJARMASIN.map((kec) => (
              <Link
                key={kec}
                href={`/katalog?kecamatan=${encodeURIComponent(kec)}`}
                className="inline-flex min-h-9 items-center rounded-lg border border-border-default bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-brand-primary hover:text-brand-ink"
              >
                {kec}
              </Link>
            ))}
          </div>
        </Card>
      </section>

      {/* Seksi 3: Alur Cara Kerja & Pintasan Tur Highlight */}
      <section aria-labelledby="heading-cara-kerja" className="space-y-6 border-t border-border-default pt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="heading-cara-kerja" className="text-2xl font-semibold text-ink-primary">
              Alur bertransaksi langkah demi langkah
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Dirancang sederhana agar mudah digunakan warga, pengelola bank sampah, dan UMKM.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih peran alur panduan"
            className="inline-flex self-start rounded-lg border border-border-default bg-surface p-1"
          >
            {Object.entries(FLOW_MODES).map(([key, item]) => {
              const active = flowMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFlowMode(key)}
                  className={[
                    'min-h-9 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-brand-primary text-white'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activeFlow.steps.map((step) => {
            const Icon = step.Icon;
            return (
              <li key={step.num}>
                <Card padding="md" className="flex h-full flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-ink">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-ink-muted">{step.num}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-ink-primary">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{step.desc}</p>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={activeFlow.tourHref}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-primary bg-brand-primary-soft px-4 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-primary-soft/80"
          >
            <Compass className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{activeFlow.tourLabel}</span>
          </Link>
          <Link
            href="/panduan"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            <span>Lihat semua 4 topik panduan</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Seksi 4: Cuplikan Produk Tayang Terbaru (Data Nyata dari API/DB) */}
      <section aria-labelledby="heading-cuplikan-produk" className="space-y-6 border-t border-border-default pt-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="heading-cuplikan-produk" className="text-2xl font-semibold text-ink-primary">
              Produk tayang terbaru
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Langsung dari katalog mitra pengolah limbah organik yang sudah diverifikasi admin.
            </p>
          </div>
          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-ink hover:underline"
          >
            <span>Buka katalog lengkap</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {featuredQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={idx} padding="none" className="overflow-hidden">
                <Skeleton className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-2.5 p-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-5 w-32" />
                </div>
              </Card>
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id_produk} product={product} />
            ))}
          </div>
        ) : null}
      </section>

      {/* Seksi 5: Ajakan Gabung Mitra Bank Sampah, KSM, & UMKM */}
      <section aria-labelledby="heading-mitra" className="border-t border-border-default pt-12">
        <Card padding="lg" className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:p-10">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink">
              <Store className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Untuk Bank Sampah, KSM, dan UMKM Banjarmasin</span>
            </div>
            <h2 id="heading-mitra" className="text-2xl font-semibold text-ink-primary">
              Pasarkan hasil olahan sampah organik Anda secara terbuka
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Daftarkan usaha Anda untuk mendapatkan lencana penjual terverifikasi, menampilkan lokasi pengambilan
              pada peta OpenStreetMap, dan mencatat pesanan serta rekap penjualan dalam satu dasbor sederhana.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
            >
              <span>Daftar Sebagai Mitra Penjual</span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link
              href="/panduan?topik=penjual"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
            >
              <span>Baca Panduan Penjual</span>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
