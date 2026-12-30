'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Compass, Search, ShoppingBag, Star } from 'lucide-react';
import { orderService } from '@/services/order.service';
import { STATUS_PESANAN_META, getStatusMeta } from '@/lib/constants';
import { formatAngka, formatRupiah, formatTanggalWITA, resolveMediaUrl } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { ORDERS_LIST_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { EmptyState, Pagination, Skeleton, Tabs } from '@/components/ui/Feedback';

const ORDER_TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'diajukan', label: 'Diajukan' },
  { key: 'disepakati', label: 'Disepakati' },
  { key: 'diambil_dikirim', label: 'Diambil / Dikirim' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

export default function BuyerOrdersView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const statusParam = searchParams.get('status') || 'semua';
  const pageParam = Number(searchParams.get('page') || 1);
  const tourParam = searchParams.get('tour');

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [appliedQ, setAppliedQ] = useState(searchParams.get('q') || '');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const ordersQuery = useQuery({
    queryKey: ['buyer-orders', { status: statusParam, q: appliedQ, page: pageParam }],
    queryFn: () =>
      orderService.getBuyerOrders({
        status: statusParam === 'semua' ? '' : statusParam,
        q: appliedQ,
        page: pageParam,
        per_page: 8,
      }),
  });

  const orders = ordersQuery.data?.data || [];
  const meta = ordersQuery.data?.meta || { current_page: 1, last_page: 1, counts: {} };

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([k, v]) => {
      if (!v || v === 'semua' || (k === 'page' && Number(v) === 1)) {
        params.delete(k);
      } else {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    router.push(qs ? `/pesanan?${qs}` : '/pesanan', { scroll: false });
  };

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      updateParams({ tour: '' });
    }
  };

  const tabItems = ORDER_TABS.map((t) => ({
    ...t,
    count: typeof meta.counts?.[t.key] === 'number' ? meta.counts[t.key] : undefined,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Pesanan Saya</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Pantau pengajuan, kesepakatan titik temu, penerimaan barang, hingga ulasan produk.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan interaktif</span>
          </button>
          <Link
            href="/katalog"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            Belanja lagi di katalog
          </Link>
        </div>
      </div>

      {/* Pencarian + Tab Status (Wireframe 25:4977) */}
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedQ(searchInput);
            updateParams({ q: searchInput, page: 1 });
          }}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kode pesanan, produk, atau nama penjual..."
              aria-label="Cari pesanan"
              className="w-full rounded-lg border border-border-default bg-surface py-2.5 pl-10 pr-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="md">
            Cari
          </Button>
          {appliedQ && (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                setSearchInput('');
                setAppliedQ('');
                updateParams({ q: '', page: 1 });
              }}
            >
              Reset
            </Button>
          )}
        </form>

        <div data-tour="orders-tabs">
          <Tabs
            items={tabItems}
            activeKey={statusParam}
            onChange={(nextStatus) => updateParams({ status: nextStatus, page: 1 })}
          />
        </div>
      </div>

      {/* Daftar Pesanan */}
      <div data-tour="orders-list">
      {ordersQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={appliedQ || statusParam !== 'semua' ? 'Pesanan tidak ditemukan' : 'Belum ada pesanan'}
          description={
            appliedQ || statusParam !== 'semua'
              ? 'Coba ubah kata kunci pencarian atau pilih tab status pesanan lainnya.'
              : 'Temukan kompos, pupuk cair, pakan maggot, atau media tanam dari mitra terverifikasi di katalog.'
          }
          action={
            <Link
              href="/katalog"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Lihat katalog produk
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusMeta = getStatusMeta(STATUS_PESANAN_META, order.status_pesanan);
            const firstItem = order.items?.[0];
            const extraCount = Math.max(0, (order.items?.length || 0) - 1);
            const hasPendingReview =
              order.status_pesanan === 'selesai' && order.items?.some((it) => !it.sudah_diulas);

            return (
              <Card key={order.id_pesanan} padding="md" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                    <span className="font-semibold text-ink-primary">{order.kode_pesanan}</span>
                    <span>·</span>
                    <span>{order.penjual?.nama_usaha || 'Mitra Penjual'}</span>
                    <span>·</span>
                    <span>{formatTanggalWITA(order.dibuat_pada)}</span>
                  </div>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    {firstItem && (
                      <img
                        src={resolveMediaUrl(firstItem.foto_utama)}
                        alt={firstItem.nama_produk}
                        className="h-16 w-20 shrink-0 rounded-lg border border-border-default object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-primary">
                        {firstItem?.nama_produk || 'Produk organik'}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                        {firstItem ? `${formatAngka(firstItem.jumlah)} ${firstItem.satuan}` : ''}
                        {extraCount > 0 ? ` dan ${extraCount} produk lainnya` : ''}
                      </p>
                      {order.jadwal_pengambilan && (
                        <p className="mt-1 text-xs text-brand-ink">
                          Jadwal serah terima: {formatTanggalWITA(order.jadwal_pengambilan, { includeTime: true })}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-default pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-xs text-ink-muted">Total pesanan</p>
                      <p className="text-base font-semibold tabular-nums text-ink-primary">
                        {formatRupiah(order.total_harga)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasPendingReview && (
                        <Link
                          href={`/pesanan/${order.id_pesanan}#ulasan`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-primary-soft px-3 py-1.5 text-xs font-medium text-brand-ink transition-colors hover:bg-brand-primary-soft/80"
                        >
                          <Star className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Beri Ulasan</span>
                        </Link>
                      )}
                      <Link
                        href={`/pesanan/${order.id_pesanan}`}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
                      >
                        Lihat Detail
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination
            currentPage={meta.current_page}
            lastPage={meta.last_page}
            onPageChange={(nextPage) => updateParams({ page: nextPage })}
          />
        </div>
      )}
      </div>

      <SpotlightTour
        tourKey="pesanan_pembayaran"
        steps={ORDERS_LIST_TOUR_STEPS}
        open={tourOpen}
        ready={!ordersQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
