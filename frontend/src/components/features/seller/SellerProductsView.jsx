'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, Plus, Search, Package } from 'lucide-react';
import { productService } from '@/services/product.service';
import { STATUS_TAYANG_META, getStatusMeta } from '@/lib/constants';
import { formatAngka, formatRupiah, resolveMediaUrl } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { SELLER_PRODUCTS_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Alert, EmptyState, Pagination, Skeleton } from '@/components/ui/Feedback';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Semua status' },
  { value: 'tayang', label: 'Tayang' },
  { value: 'menunggu_verifikasi', label: 'Menunggu pemeriksaan' },
  { value: 'perlu_perbaikan', label: 'Perlu perbaikan' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'nonaktif', label: 'Nonaktif' },
];

export default function SellerProductsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const tourParam = searchParams.get('tour');

  const [searchInput, setSearchInput] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace('/penjual/produk', { scroll: false });
  };
  const [banner, setBanner] = useState(
    searchParams.get('saved') === '1'
      ? { tone: 'success', text: 'Data produk berhasil disimpan dan masuk antrean pemeriksaan admin.' }
      : null,
  );

  const productsQuery = useQuery({
    queryKey: ['seller-products', { q: appliedQ, status_tayang: statusFilter, page }],
    queryFn: () => productService.getSellerProducts({ q: appliedQ, status_tayang: statusFilter, page, per_page: 10 }),
  });

  const products = productsQuery.data?.data || [];
  const meta = productsQuery.data?.meta || { current_page: 1, last_page: 1, total: 0 };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedQ(searchInput.trim());
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      const res = await productService.deactivateProduct(deactivateTarget.id_produk);
      setBanner({ tone: 'info', text: res.message });
      setDeactivateTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['seller-products'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog-products'] });
    } catch (err) {
      setBanner({ tone: 'danger', text: err?.message || 'Gagal menonaktifkan produk.' });
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Produk saya</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Kelola stok, pantau hasil pemeriksaan admin, atau nonaktifkan produk yang sementara tidak tersedia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan interaktif</span>
          </button>
          <Link
            href="/penjual/produk/tambah"
            data-tour="seller-prod-add"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Tambah Produk</span>
          </Link>
        </div>
      </div>

      {banner && <Alert tone={banner.tone}>{banner.text}</Alert>}

      {/* Bar pencarian & filter status (Figma 25:5119) */}
      <search data-tour="seller-prod-filter">
        <form onSubmit={handleSearch} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="seller-product-search" className="sr-only">
              Cari nama produk
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="seller-product-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama produk"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2.5 pr-4 pl-10 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary"
            />
          </div>

          <select
            aria-label="Saring status produk"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-11 rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink-primary focus:border-brand-primary sm:w-52"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <Button type="submit" variant="primary" className="sm:min-w-24">
            Cari
          </Button>
        </form>
      </search>

      {productsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Belum ada produk ditemukan"
          description={
            appliedQ || statusFilter
              ? 'Tidak ada produk yang cocok dengan pencarian atau status tersebut.'
              : 'Tambahkan produk olahan limbah organik pertama Anda agar pembeli di Banjarmasin dapat menemukannya.'
          }
          action={
            <Link
              href="/penjual/produk/tambah"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah Produk Pertama</span>
            </Link>
          }
        />
      ) : (
        <>
          <Card padding="none" data-tour="seller-prod-list" className="overflow-hidden">
            {/* Header kolom desktop */}
            <div className="hidden grid-cols-[minmax(0,2.2fr)_1fr_0.8fr_1.1fr_1fr] items-center gap-4 border-b border-border-default bg-surface-subtle px-5 py-3 text-xs font-medium text-ink-secondary md:grid">
              <span>Produk</span>
              <span>Harga / satuan</span>
              <span>Stok</span>
              <span>Status</span>
              <span className="text-right">Tindakan</span>
            </div>

            <ul className="divide-y divide-border-default">
              {products.map((product) => {
                const statusMeta = getStatusMeta(STATUS_TAYANG_META, product.status_tayang);
                return (
                  <li key={product.id_produk} className="p-4 sm:px-5">
                    <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(0,2.2fr)_1fr_0.8fr_1.1fr_1fr] md:gap-4">
                      <div className="flex min-w-0 items-center gap-3.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveMediaUrl(product.foto_utama)}
                          alt={product.nama_produk}
                          className="h-14 w-16 shrink-0 rounded-lg border border-border-default object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink-primary">{product.nama_produk}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">{product.kategori?.nama_kategori}</p>
                        </div>
                      </div>

                      <p className="text-sm font-medium tabular-nums text-ink-primary">
                        {formatRupiah(product.harga)}{' '}
                        <span className="text-xs font-normal text-ink-secondary">/ {product.satuan}</span>
                      </p>

                      <p className="text-sm tabular-nums text-ink-secondary">
                        <span className="text-ink-muted md:hidden">Stok: </span>
                        {formatAngka(product.stok)} {product.satuan}
                      </p>

                      <div>
                        <Badge tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 md:justify-end">
                        <Link
                          href={`/penjual/produk/${product.id_produk}/edit`}
                          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle md:min-h-9 md:px-3 md:py-1.5"
                        >
                          Edit
                        </Link>
                        {product.status_tayang === 'tayang' && (
                          <button
                            type="button"
                            onClick={() => setDeactivateTarget(product)}
                            className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger-text md:min-h-9 md:px-2.5 md:py-1.5"
                          >
                            Nonaktifkan
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Kotak Catatan Admin sesuai Wireframe 25:5119 (Gambar 2.30) */}
                    {product.catatan_verifikasi && (
                      <div className="mt-3 rounded-lg border border-status-warning-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
                        <p className="font-semibold">Catatan admin · {product.nama_produk}</p>
                        <p className="mt-0.5 leading-relaxed">{product.catatan_verifikasi}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Pagination currentPage={meta.current_page} lastPage={meta.last_page} onPageChange={setPage} />
        </>
      )}

      {/* Dialog konfirmasi penonaktifan produk (Figma 82:1878) */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleConfirmDeactivate}
        title="Nonaktifkan produk ini?"
        description={
          deactivateTarget
            ? `Produk "${deactivateTarget.nama_produk}" akan disembunyikan dari katalog pembeli. Data produk dan riwayat pesanan yang sudah ada tetap tersimpan aman.`
            : ''
        }
        confirmLabel="Ya, Nonaktifkan Produk"
        cancelLabel="Batal"
        danger
        loading={deactivating}
      />

      <SpotlightTour
        tourKey="penjual_produk"
        steps={SELLER_PRODUCTS_TOUR_STEPS}
        open={tourOpen}
        ready={!productsQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
