'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { formatRupiah, formatTanggalWITA } from '@/lib/format';
import Card from '@/components/ui/Card';
import { Alert, Skeleton } from '@/components/ui/Feedback';

export default function AdminDashboardView() {
  const [periode, setPeriode] = useState('semua');

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard', periode],
    queryFn: () => adminService.getDashboard({ periode }),
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-52" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <Alert tone="danger" title="Gagal memuat Dasbor Admin">
        {dashboardQuery.error?.message || 'Silakan muat ulang halaman beberapa saat lagi.'}
      </Alert>
    );
  }

  const { antrean, statistik } = dashboardQuery.data.data;

  const queueCards = [
    {
      title: 'Verifikasi penjual',
      countText: `${antrean.verifikasi_penjual.jumlah} pengajuan`,
      oldestLabel: 'Pengajuan terlama',
      oldestName: antrean.verifikasi_penjual.terlama?.nama_mitra || null,
      oldestDate: antrean.verifikasi_penjual.terlama?.diajukan_pada || null,
      ctaLabel: 'Periksa penjual',
      href: '/admin/moderasi?tab=penjual',
    },
    {
      title: 'Pemeriksaan produk',
      countText: `${antrean.pemeriksaan_produk.jumlah} produk`,
      oldestLabel: 'Pengajuan terlama',
      oldestName: antrean.pemeriksaan_produk.terlama?.nama_produk || null,
      oldestDate: antrean.pemeriksaan_produk.terlama?.dibuat_pada || null,
      ctaLabel: 'Periksa produk',
      href: '/admin/moderasi?tab=produk',
    },
    {
      title: 'Laporan pembeli',
      countText: `${antrean.laporan_pembeli.jumlah} laporan`,
      oldestLabel: 'Laporan terlama',
      oldestName: antrean.laporan_pembeli.terlama?.kode_laporan || null,
      oldestDate: antrean.laporan_pembeli.terlama?.dibuat_pada || null,
      ctaLabel: 'Tinjau laporan',
      href: '/admin/moderasi?tab=laporan',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Dasbor admin</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Pantau antrean verifikasi mitra, kurasi kualitas produk, laporan pembeli, dan ringkasan statistik untuk instansi pembina.
        </p>
      </div>

      {/* Seksi Perlu Ditindaklanjuti (Figma 25:5298) */}
      <section aria-labelledby="heading-perlu-ditindaklanjuti" className="space-y-4">
        <h2 id="heading-perlu-ditindaklanjuti" className="text-base font-semibold text-ink-primary">
          Perlu ditindaklanjuti
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {queueCards.map((item) => (
            <Card key={item.title} padding="lg" className="flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-sm font-medium text-ink-secondary">{item.title}</p>
                <p className="text-2xl font-semibold tabular-nums text-ink-primary">{item.countText}</p>

                <div className="border-t border-border-default pt-3 text-xs">
                  <p className="text-ink-muted">{item.oldestLabel}</p>
                  {item.oldestName ? (
                    <>
                      <p className="mt-1 truncate font-medium text-ink-primary">{item.oldestName}</p>
                      <p className="mt-0.5 text-ink-muted">
                        Diterima pada {formatTanggalWITA(item.oldestDate)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-ink-secondary">Tidak ada antrean menunggu</p>
                  )}
                </div>
              </div>

              <Link
                href={item.href}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
              >
                {item.ctaLabel}
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* Seksi Statistik Platform (untuk laporan DLH & Dinas Koperasi UMKM) */}
      <section aria-labelledby="heading-statistik-platform" className="space-y-4 border-t border-border-default pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="heading-statistik-platform" className="text-base font-semibold text-ink-primary">
              Statistik platform
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Ringkasan keaktifan bank sampah, KSM, dan UMKM pengolah untuk bahan pelaporan DLH serta Dinas Koperasi dan UMKM Kota Banjarmasin.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="admin-periode" className="text-xs font-medium text-ink-secondary">
              Periode
            </label>
            <select
              id="admin-periode"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="min-h-9 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm text-ink-primary focus:border-brand-primary"
            >
              <option value="semua">Semua waktu</option>
              <option value="bulan_ini">Bulan ini</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="md">
            <p className="text-xs font-medium text-ink-secondary">Mitra terverifikasi</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
              {statistik.mitra_terverifikasi} mitra
            </p>
          </Card>

          <Card padding="md">
            <p className="text-xs font-medium text-ink-secondary">Produk tayang di katalog</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
              {statistik.produk_tayang} produk
            </p>
          </Card>

          <Card padding="md">
            <p className="text-xs font-medium text-ink-secondary">Transaksi selesai</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-primary">
              {statistik.transaksi_selesai} transaksi
            </p>
            <p className="mt-1 text-xs tabular-nums text-ink-muted">
              Total nilai {formatRupiah(statistik.nilai_transaksi_selesai)}
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
