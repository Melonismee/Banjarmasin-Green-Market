'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ClipboardList,
  Compass,
  Package,
  Plus,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { sellerService } from '@/services/seller.service';
import { useAuth } from '@/components/providers/AppProviders';
import { STATUS_PESANAN_META, STATUS_TAYANG_META, getStatusMeta } from '@/lib/constants';
import { formatAngka, formatRupiah, formatTanggalWITA } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { SELLER_DASHBOARD_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { EmptyState, Skeleton } from '@/components/ui/Feedback';

const BULAN_OPTIONS = [
  { value: '', label: 'Semua bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export default function SellerDashboardView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [bulan, setBulan] = useState('');
  const tourParam = searchParams.get('tour');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace('/penjual/dasbor', { scroll: false });
  };

  const sellerProfile = user?.profil_penjual;
  const isVerifiedSeller = sellerProfile?.status_verifikasi === 'terverifikasi';

  const dashboardQuery = useQuery({
    queryKey: ['seller-dashboard', { bulan }],
    queryFn: () => sellerService.getDashboard({ bulan: bulan || undefined }),
    enabled: isVerifiedSeller,
  });

  if (!isVerifiedSeller) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShieldAlert}
          title="Dasbor penjual belum aktif"
          description="Selesaikan pengajuan verifikasi mitra terlebih dahulu agar Anda dapat mengelola produk dan memantau penjualan."
          action={
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Ke halaman verifikasi penjual
            </Link>
          }
        />
      </div>
    );
  }

  const data = dashboardQuery.data?.data;
  const rekap = data?.rekap_penjualan || {
    total_penjualan_selesai: 0,
    jumlah_pesanan_selesai: 0,
    jumlah_produk_tayang: 0,
  };
  const pendingOrders = data?.pesanan_perlu_direspons || [];
  const inventory = data?.persediaan_produk || [];

  return (
    <div className="space-y-8">
      {/* Header Dasbor (Wireframe 25:5066) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Dasbor Penjual</h1>
            <Badge tone="success" dot>
              Terverifikasi
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            {sellerProfile.nama_usaha} · {sellerProfile.kecamatan}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan</span>
          </button>

          <label htmlFor="rekap-bulan" className="sr-only">
            Filter bulan rekap penjualan
          </label>
          <select
            id="rekap-bulan"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
            className="min-h-11 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink-primary focus:border-brand-primary focus:outline-none"
          >
            {BULAN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <Link
            href="/penjual/produk/tambah"
            data-tour="seller-add-product"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Tambah Produk</span>
          </Link>
        </div>
      </div>

      {/* Kartu Rekap Penjualan (3 Kolom) */}
      {dashboardQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : (
        <section aria-label="Rekap penjualan" data-tour="seller-rekap" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="md" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-secondary">
              <span>Total penjualan selesai</span>
              <TrendingUp className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink-primary">
              {formatRupiah(rekap.total_penjualan_selesai)}
            </p>
            <p className="text-xs text-ink-muted">Dari transaksi yang sudah diterima pembeli</p>
          </Card>

          <Card padding="md" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-secondary">
              <span>Pesanan selesai</span>
              <ClipboardList className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink-primary">
              {formatAngka(rekap.jumlah_pesanan_selesai)}
            </p>
            <p className="text-xs text-ink-muted">
              {pendingOrders.length} pesanan aktif menunggu tindak lanjut
            </p>
          </Card>

          <Card padding="md" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-secondary">
              <span>Produk tayang di katalog</span>
              <Package className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-2xl font-semibold tabular-nums text-ink-primary">
              {formatAngka(rekap.jumlah_produk_tayang)}
            </p>
            <p className="text-xs text-ink-muted">Dari total {inventory.length} produk terdaftar</p>
          </Card>
        </section>
      )}

      {/* Bagian 1: Pesanan Perlu Direspons */}
      <section data-tour="seller-pending-orders" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink-primary">Pesanan perlu direspons</h2>
            <p className="text-xs text-ink-secondary">
              Sepakati pengajuan baru atau tandai pesanan yang sudah siap diambil/dikirim.
            </p>
          </div>
          <Link
            href="/penjual/pesanan"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand-ink hover:underline"
          >
            <span>Lihat semua pesanan</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {dashboardQuery.isLoading ? (
          <Skeleton className="h-44 w-full rounded-xl" />
        ) : pendingOrders.length === 0 ? (
          <Card padding="md" className="text-center text-sm text-ink-secondary">
            Tidak ada pesanan yang menunggu respons saat ini.
          </Card>
        ) : (
          <>
            {/* Tabel Desktop */}
            <Card padding="none" className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-default bg-surface-page text-xs font-medium text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3">Kode pesanan</th>
                      <th className="px-4 py-3">Pembeli</th>
                      <th className="px-4 py-3">Ringkasan produk</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-default">
                    {pendingOrders.map((order) => {
                      const meta = getStatusMeta(STATUS_PESANAN_META, order.status_pesanan);
                      return (
                        <tr key={order.id_pesanan} className="hover:bg-surface-subtle/40">
                          <td className="px-4 py-3.5 font-medium text-ink-primary">
                            <div>{order.kode_pesanan}</div>
                            <div className="text-xs font-normal text-ink-muted">
                              {formatTanggalWITA(order.dibuat_pada)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-ink-primary">{order.nama_pembeli}</td>
                          <td className="max-w-xs truncate px-4 py-3.5 text-ink-secondary">{order.ringkasan_item}</td>
                          <td className="px-4 py-3.5">
                            <Badge tone={meta.tone} dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-ink-primary">
                            {formatRupiah(order.total_harga)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <Link
                              href={`/penjual/pesanan?id=${order.id_pesanan}`}
                              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
                            >
                              Tindak lanjuti
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Kartu Mobile (< 768px) */}
            <div className="space-y-3 md:hidden">
              {pendingOrders.map((order) => {
                const meta = getStatusMeta(STATUS_PESANAN_META, order.status_pesanan);
                return (
                  <Card key={order.id_pesanan} padding="md" className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink-primary">{order.kode_pesanan}</p>
                        <p className="text-xs text-ink-secondary">{order.nama_pembeli}</p>
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary">{order.ringkasan_item}</p>
                    <div className="flex items-center justify-between gap-2 border-t border-border-default pt-3">
                      <span className="text-sm font-semibold tabular-nums text-ink-primary">
                        {formatRupiah(order.total_harga)}
                      </span>
                      <Link
                        href={`/penjual/pesanan?id=${order.id_pesanan}`}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary"
                      >
                        Tindak lanjuti
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Bagian 2: Persediaan Produk */}
      <section data-tour="seller-inventory" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink-primary">Persediaan produk</h2>
            <p className="text-xs text-ink-secondary">
              Diurutkan dari stok paling sedikit agar Anda segera memperbarui ketersediaan.
            </p>
          </div>
          <Link
            href="/penjual/produk"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand-ink hover:underline"
          >
            <span>Kelola semua produk</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {dashboardQuery.isLoading ? (
          <Skeleton className="h-44 w-full rounded-xl" />
        ) : inventory.length === 0 ? (
          <Card padding="md" className="text-center text-sm text-ink-secondary">
            Anda belum memiliki produk terdaftar.
          </Card>
        ) : (
          <>
            {/* Tabel Desktop */}
            <Card padding="none" className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-default bg-surface-page text-xs font-medium text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3">Nama produk</th>
                      <th className="px-4 py-3">Harga</th>
                      <th className="px-4 py-3">Stok tersedia</th>
                      <th className="px-4 py-3">Status tayang</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-default">
                    {inventory.map((prod) => {
                      const meta = getStatusMeta(STATUS_TAYANG_META, prod.status_tayang);
                      const isLowStock = Number(prod.stok) <= 10;
                      return (
                        <tr key={prod.id_produk} className="hover:bg-surface-subtle/40">
                          <td className="px-4 py-3.5 font-medium text-ink-primary">{prod.nama_produk}</td>
                          <td className="px-4 py-3.5 tabular-nums text-ink-secondary">
                            {formatRupiah(prod.harga)} / {prod.satuan}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums">
                            <span
                              className={
                                isLowStock ? 'font-semibold text-status-warning-text' : 'font-medium text-ink-primary'
                              }
                            >
                              {formatAngka(prod.stok)} {prod.satuan}
                            </span>
                            {isLowStock && <span className="ml-1.5 text-xs text-status-warning-text">(Menipis)</span>}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge tone={meta.tone} dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <Link
                              href={`/penjual/produk/${prod.id_produk}/edit`}
                              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
                            >
                              Ubah
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Kartu Mobile (< 768px) */}
            <div className="space-y-3 md:hidden">
              {inventory.map((prod) => {
                const meta = getStatusMeta(STATUS_TAYANG_META, prod.status_tayang);
                const isLowStock = Number(prod.stok) <= 10;
                return (
                  <Card key={prod.id_produk} padding="md" className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-primary">{prod.nama_produk}</p>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="tabular-nums text-ink-secondary">
                        {formatRupiah(prod.harga)} / {prod.satuan}
                      </span>
                      <span
                        className={
                          isLowStock
                            ? 'font-semibold tabular-nums text-status-warning-text'
                            : 'font-medium tabular-nums text-ink-primary'
                        }
                      >
                        Stok {formatAngka(prod.stok)} {prod.satuan}
                      </span>
                    </div>
                    <div className="pt-1">
                      <Link
                        href={`/penjual/produk/${prod.id_produk}/edit`}
                        className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary"
                      >
                        Ubah stok atau informasi
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </section>
      {/* Tur Highlight Interaktif untuk Penjual (otomatis 1x + bisa diputar ulang) */}
      <SpotlightTour
        tourKey="penjual_dasbor"
        steps={SELLER_DASHBOARD_TOUR_STEPS}
        open={tourOpen}
        autoStartFirstTime
        ready={!dashboardQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
