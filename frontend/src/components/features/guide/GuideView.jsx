'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Card from '@/components/ui/Card';

const GUIDE_TOPICS = [
  {
    key: 'pembeli',
    label: 'Mulai sebagai pembeli',
    heading: 'Mulai mencari dan memesan produk',
    intro: 'Ikuti empat langkah berikut untuk menemukan kompos, pupuk cair, atau pakan maggot dari penjual terverifikasi di Banjarmasin.',
    steps: [
      {
        title: 'Cari dan saring produk di katalog',
        description:
          'Gunakan kolom pencarian atau filter jenis produk, kecamatan di Kota Banjarmasin, dan rentang harga agar lebih cepat menemukan produk yang sesuai.',
        ctaLabel: 'Buka Katalog',
        ctaHref: '/',
      },
      {
        title: 'Periksa foto asli, informasi mutu, dan lokasi',
        description:
          'Buka halaman Detail Produk untuk melihat foto asli, kondisi, informasi mutu, ulasan pembeli lain, serta peta titik pengambilan.',
        ctaLabel: 'Lihat Produk di Katalog',
        ctaHref: '/',
      },
      {
        title: 'Diskusikan kebutuhan lewat Chat Penjual',
        description:
          'Jika ingin menanyakan stok besar, jadwal ambil, atau detail kualitas, kirim pesan langsung melalui tombol Chat Penjual.',
        ctaLabel: 'Buka Chat',
        ctaHref: '/chat',
      },
      {
        title: 'Ajukan pesanan dan pantau statusnya',
        description:
          'Pilih Ajukan Pesanan untuk produk dari penjual yang sama, lalu pantau perubahan status hingga barang diterima dan berikan ulasan.',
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
    steps: [
      {
        title: 'Lengkapi identitas mitra',
        description:
          'Buat akun, isi identitas bank sampah, KSM, atau UMKM, tandai titik lokasi di peta, lalu unggah dokumen identitas untuk diperiksa admin.',
        ctaLabel: 'Ajukan Verifikasi Penjual',
        ctaHref: '/penjual/verifikasi',
      },
      {
        title: 'Pasang produk pertama',
        description:
          'Setelah akun terverifikasi, isi nama produk, foto asli minimal 1 buah, harga, satuan, stok, kondisi, informasi mutu, dan alamat pengambilan.',
        ctaLabel: 'Tambah Produk',
        ctaHref: '/penjual/produk/tambah',
      },
      {
        title: 'Respons pesanan pembeli',
        description:
          'Periksa jumlah dan stok pesanan masuk, sepakati titik temu serta jadwal pengambilan lewat chat, lalu klik Sepakati Pesanan.',
        ctaLabel: 'Buka Pesanan Masuk',
        ctaHref: '/penjual/pesanan',
      },
      {
        title: 'Selesaikan transaksi',
        description:
          'Perbarui status menjadi Diambil / Dikirim saat barang diserahkan. Setelah pembeli mengonfirmasi penerimaan, pesanan otomatis selesai dan masuk rekap penjualan.',
        ctaLabel: 'Buka Dasbor Penjual',
        ctaHref: '/penjual/dasbor',
      },
    ],
  },
  {
    key: 'pembayaran',
    label: 'Pembayaran dan pengambilan',
    heading: 'Pembayaran dan titik temu pengambilan',
    intro: 'Penjelasan singkat mengenai pembayaran digital mode sandbox dan kesepakatan serah terima barang di dalam kota.',
    steps: [
      {
        title: 'Tunggu kesepakatan penjual',
        description:
          'Pembayaran dapat dilakukan setelah penjual memeriksa stok dan menyepakati pesanan lengkap dengan titik temu serta jadwal pengambilan.',
        ctaLabel: 'Lihat Pesanan Saya',
        ctaHref: '/pesanan',
      },
      {
        title: 'Pilih metode pembayaran',
        description:
          'Buka Detail Pesanan berstatus Disepakati, lalu klik Bayar Pesanan. Platform tidak menyimpan data kartu pembayaran Anda.',
        ctaLabel: 'Cek Status Pesanan',
        ctaHref: '/pesanan',
      },
      {
        title: 'Coba ulang jika pembayaran gagal atau kedaluwarsa',
        description:
          'Apabila pembayaran sebelumnya gagal atau melewati batas waktu, Anda dapat memulai percobaan baru dari halaman Detail Pesanan tanpa membuat pesanan ulang.',
        ctaLabel: 'Lihat Riwayat Pesanan',
        ctaHref: '/pesanan',
      },
      {
        title: 'Konfirmasi penerimaan barang',
        description:
          'Setelah mengambil atau menerima barang sesuai titik temu pada peta, klik Konfirmasi Penerimaan agar transaksi selesai dan ulasan terbuka.',
        ctaLabel: 'Buka Pesanan Saya',
        ctaHref: '/pesanan',
      },
    ],
  },
  {
    key: 'laporan',
    label: 'Melaporkan ketidaksesuaian',
    heading: 'Melaporkan ketidaksesuaian produk',
    intro: 'Gunakan fitur pelaporan jika kondisi, mutu, atau takaran produk tidak sesuai dengan informasi yang ditampilkan.',
    steps: [
      {
        title: 'Buka tombol laporan dari Detail Pesanan atau Detail Produk',
        description:
          'Melapor dari Detail Pesanan otomatis mengaitkan nomor pesanan Anda sehingga admin lebih cepat memeriksa kronologi transaksi.',
        ctaLabel: 'Buka Pesanan Saya',
        ctaHref: '/pesanan',
      },
      {
        title: 'Pilih jenis masalah dan sertakan uraian jelas',
        description:
          'Pilih kategori ketidaksesuaian (foto, mutu, jumlah, atau informasi), jelaskan kronologi singkat, dan unggah foto bukti bila ada.',
        ctaLabel: 'Buka Halaman Laporan',
        ctaHref: '/laporan',
      },
      {
        title: 'Pantau penanganan admin',
        description:
          'Admin akan meninjau laporan dan memperbarui status dari Baru menjadi Ditindaklanjuti hingga Selesai beserta catatan penanganannya.',
        ctaLabel: 'Lihat Notifikasi',
        ctaHref: '/notifikasi',
      },
    ],
  },
];

export default function GuideView() {
  const [activeKey, setActiveKey] = useState('penjual');
  const activeTopic = GUIDE_TOPICS.find((t) => t.key === activeKey) || GUIDE_TOPICS[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Panduan penggunaan</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Langkah-langkah singkat dalam Bahasa Indonesia sederhana untuk pembeli dan mitra pengolah limbah di Kota Banjarmasin.
        </p>
      </div>

      {/* Layout 2 kolom sesuai Figma 63:1396 */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Topik panduan" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {GUIDE_TOPICS.map((topic) => {
            const isActive = topic.key === activeTopic.key;
            return (
              <button
                key={topic.key}
                type="button"
                onClick={() => setActiveKey(topic.key)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'min-h-11 shrink-0 rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-colors lg:w-full',
                  isActive
                    ? 'border-brand-primary bg-brand-primary-soft text-brand-ink'
                    : 'border-transparent bg-transparent text-ink-secondary hover:bg-surface hover:text-ink-primary',
                ].join(' ')}
              >
                {topic.label}
              </button>
            );
          })}
        </nav>

        <section aria-labelledby="guide-topic-heading" className="space-y-4">
          <div className="border-b border-border-default pb-4">
            <h2 id="guide-topic-heading" className="text-xl font-semibold text-ink-primary">
              {activeTopic.heading}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{activeTopic.intro}</p>
          </div>

          <ol className="space-y-3.5">
            {activeTopic.steps.map((step, index) => (
              <li key={step.title}>
                <Card padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-xs font-semibold tabular-nums text-brand-ink">
                      {index + 1}
                    </span>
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
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
