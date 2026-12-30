'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Compass, Search, SlidersHorizontal, Sprout, X, PackageSearch } from 'lucide-react';
import { catalogService } from '@/services/catalog.service';
import ProductCard from '@/components/features/catalog/ProductCard';
import CatalogFilterPanel from '@/components/features/catalog/CatalogFilterPanel';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { CATALOG_BUYER_TOUR_STEPS } from '@/lib/tour-steps';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import { Alert, EmptyState, Pagination, Skeleton } from '@/components/ui/Feedback';
import { formatRupiah } from '@/lib/format';

const SORT_OPTIONS = [
  { value: 'relevan', label: 'Paling relevan' },
  { value: 'terbaru', label: 'Terbaru' },
  { value: 'harga_asc', label: 'Harga terendah' },
  { value: 'harga_desc', label: 'Harga tertinggi' },
];

export default function CatalogView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const applied = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      id_kategori: searchParams.get('id_kategori') || '',
      kecamatan: searchParams.get('kecamatan') || '',
      min_harga: searchParams.get('min_harga') || '',
      max_harga: searchParams.get('max_harga') || '',
      sort: searchParams.get('sort') || 'relevan',
      page: Number(searchParams.get('page') || 1),
    }),
    [searchParams],
  );

  const [searchInput, setSearchInput] = useState(applied.q);
  const [draftFilters, setDraftFilters] = useState({
    id_kategori: applied.id_kategori,
    kecamatan: applied.kecamatan,
    min_harga: applied.min_harga,
    max_harga: applied.max_harga,
  });
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const tourParam = searchParams.get('tour');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogService.getCategories(),
  });

  const productsQuery = useQuery({
    queryKey: ['catalog-products', applied],
    queryFn: () => catalogService.getProducts({ ...applied, per_page: 9 }),
  });

  const categories = categoriesQuery.data?.data || [];
  const products = productsQuery.data?.data || [];
  const meta = productsQuery.data?.meta || { current_page: 1, last_page: 1, total: 0 };

  const pushQuery = (next) => {
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && !(key === 'page' && Number(val) <= 1) && !(key === 'sort' && val === 'relevan')) {
        params.set(key, String(val));
      }
    });
    const qs = params.toString();
    router.push(qs ? `/katalog?${qs}` : '/katalog', { scroll: false });
  };

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      pushQuery(applied);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    pushQuery({ ...applied, q: searchInput.trim(), page: 1 });
  };

  const handleApplyFilters = () => {
    setMobileFilterOpen(false);
    pushQuery({
      ...applied,
      ...draftFilters,
      page: 1,
    });
  };

  const handleResetAll = () => {
    setSearchInput('');
    setDraftFilters({ id_kategori: '', kecamatan: '', min_harga: '', max_harga: '' });
    setMobileFilterOpen(false);
    router.push('/katalog', { scroll: false });
  };

  const handleSortChange = (nextSort) => {
    pushQuery({ ...applied, sort: nextSort, page: 1 });
  };

  const handlePageChange = (nextPage) => {
    pushQuery({ ...applied, page: nextPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    applied.q || applied.id_kategori || applied.kecamatan || applied.min_harga || applied.max_harga,
  );

  const activeCategoryName = categories.find((c) => String(c.id_kategori) === applied.id_kategori)?.nama_kategori;

  return (
    <div className="space-y-6">
      {/* Header katalog sesuai Wireframe 1:2 — langsung pada inti produk & pencarian */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Katalog produk</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Kompos, pupuk organik cair, pakan maggot, dan media tanam dari bank sampah serta UMKM terverifikasi di Kota Banjarmasin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
            >
              <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
              <span>Panduan interaktif</span>
            </button>
            <Link
              href="/penjual/verifikasi"
              data-tour="katalog-seller-cta"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-ink hover:underline"
            >
              <Sprout className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Daftar sebagai mitra penjual</span>
            </Link>
          </div>
        </div>

        <search data-tour="katalog-search">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="katalog-search" className="sr-only">
                Cari nama atau jenis produk
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="katalog-search"
                type="search"
                name="q"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama atau jenis produk, misalnya kompos, POC, atau maggot"
                autoCorrect="off"
                spellCheck="false"
                enterKeyHint="search"
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2.5 pr-4 pl-10 text-sm text-ink-primary placeholder:text-ink-muted transition-colors focus:border-brand-primary"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                data-tour="katalog-filter-mobile"
                onClick={() => {
                  setDraftFilters({
                    id_kategori: applied.id_kategori,
                    kecamatan: applied.kecamatan,
                    min_harga: applied.min_harga,
                    max_harga: applied.max_harga,
                  });
                  setMobileFilterOpen(true);
                }}
                className="lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Filter</span>
              </Button>
              <Button type="submit" variant="primary" className="min-w-28 flex-1 sm:flex-initial">
                Cari
              </Button>
            </div>
          </form>
        </search>
      </section>

      {/* Layout 2 kolom sesuai Wireframe 1:2: Filter kiri 248px + Grid hasil kanan */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[252px_minmax(0,1fr)]">
        <aside aria-label="Filter katalog produk" className="hidden lg:block">
          <Card padding="md" className="sticky top-24" data-tour="katalog-filter-desktop">
            <CatalogFilterPanel
              categories={categories}
              draft={draftFilters}
              onChange={setDraftFilters}
              onApply={handleApplyFilters}
              onReset={handleResetAll}
              hasActiveFilters={hasActiveFilters}
            />
          </Card>
        </aside>

        <section aria-label="Hasil produk katalog" className="min-w-0 space-y-4">
          {/* Bar jumlah hasil & urutkan */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-secondary">
              {productsQuery.isLoading ? (
                'Memuat produk...'
              ) : (
                <>
                  Menampilkan <span className="font-medium tabular-nums text-ink-primary">{meta.total}</span> produk
                </>
              )}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="katalog-sort" className="text-xs font-medium text-ink-secondary">
                Urutkan
              </label>
              <select
                id="katalog-sort"
                value={applied.sort}
                onChange={(e) => handleSortChange(e.target.value)}
                className="min-h-9 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm text-ink-primary focus:border-brand-primary"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Chip filter aktif untuk transparansi & hapus cepat */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {applied.q && (
                <FilterChip
                  label={`Kata kunci: "${applied.q}"`}
                  onRemove={() => {
                    setSearchInput('');
                    pushQuery({ ...applied, q: '', page: 1 });
                  }}
                />
              )}
              {activeCategoryName && (
                <FilterChip
                  label={`Jenis: ${activeCategoryName}`}
                  onRemove={() => {
                    setDraftFilters((prev) => ({ ...prev, id_kategori: '' }));
                    pushQuery({ ...applied, id_kategori: '', page: 1 });
                  }}
                />
              )}
              {applied.kecamatan && (
                <FilterChip
                  label={applied.kecamatan}
                  onRemove={() => {
                    setDraftFilters((prev) => ({ ...prev, kecamatan: '' }));
                    pushQuery({ ...applied, kecamatan: '', page: 1 });
                  }}
                />
              )}
              {(applied.min_harga || applied.max_harga) && (
                <FilterChip
                  label={`Harga: ${applied.min_harga ? formatRupiah(applied.min_harga) : 'Rp 0'} – ${applied.max_harga ? formatRupiah(applied.max_harga) : 'Maks'}`}
                  onRemove={() => {
                    setDraftFilters((prev) => ({ ...prev, min_harga: '', max_harga: '' }));
                    pushQuery({ ...applied, min_harga: '', max_harga: '', page: 1 });
                  }}
                />
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-medium text-brand-ink hover:underline"
              >
                Hapus semua
              </button>
            </div>
          )}

          {productsQuery.isError && (
            <Alert tone="danger" title="Gagal memuat katalog produk">
              {productsQuery.error?.message || 'Silakan muat ulang halaman beberapa saat lagi.'}
            </Alert>
          )}

          {productsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden rounded-xl border border-border-default bg-surface">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2.5 p-4">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="Produk tidak ditemukan"
              description="Belum ada produk yang cocok dengan kata kunci atau filter yang dipilih. Coba ubah kecamatan, rentang harga, atau hapus filter."
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={handleResetAll}>
                    Reset semua filter
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div data-tour="katalog-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id_produk} product={product} />
                ))}
              </div>

              <Pagination
                currentPage={meta.current_page}
                lastPage={meta.last_page}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </section>
      </div>

      {/* Modal filter seluler (Figma 66:1506) */}
      <Modal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Filter katalog produk"
        maxWidth="max-w-md"
      >
        <CatalogFilterPanel
          categories={categories}
          draft={draftFilters}
          onChange={setDraftFilters}
          onApply={handleApplyFilters}
          onReset={handleResetAll}
          hasActiveFilters={hasActiveFilters}
        />
      </Modal>
      {/* Tur Highlight Interaktif untuk Pengunjung & Pembeli (1x otomatis + bisa diputar ulang) */}
      <SpotlightTour
        tourKey="katalog_pembeli"
        steps={CATALOG_BUYER_TOUR_STEPS}
        open={tourOpen}
        autoStartFirstTime
        ready={!productsQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}

function FilterChip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary">
      <span>{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Hapus filter ${label}`}
        className="text-ink-muted transition-colors hover:text-ink-primary"
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </span>
  );
}
