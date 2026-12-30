'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  Compass,
  Flag,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Check,
  PackageX,
} from 'lucide-react';
import { catalogService } from '@/services/catalog.service';
import { useAuth } from '@/components/providers/AppProviders';
import ProductGallery from '@/components/features/catalog/ProductGallery';
import { LeafletMapView } from '@/components/map';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { PRODUCT_DETAIL_TOUR_STEPS } from '@/lib/tour-steps';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { Alert, EmptyState, Skeleton } from '@/components/ui/Feedback';
import { formatAngka, formatRupiah, formatTanggalWITA } from '@/lib/format';

export default function ProductDetailView({ productId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const [copiedLink, setCopiedLink] = useState(false);
  const tourParam = searchParams.get('tour');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace(`/produk/${productId}`, { scroll: false });
  };

  const productQuery = useQuery({
    queryKey: ['product-detail', productId],
    queryFn: () => catalogService.getProductById(productId),
  });

  const reviewsQuery = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: () => catalogService.getProductReviews(productId),
    enabled: Boolean(productQuery.data?.data),
  });

  if (productQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-56" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <Skeleton className="aspect-[4/3] w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError || !productQuery.data?.data) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          icon={PackageX}
          title="Produk tidak ditemukan"
          description={productQuery.error?.message || 'Produk mungkin sudah dinonaktifkan oleh penjual atau belum tayang.'}
          action={
            <Link
              href="/katalog"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Kembali ke katalog
            </Link>
          }
        />
      </div>
    );
  }

  const product = productQuery.data.data;
  const reviews = reviewsQuery.data?.data || [];
  const isOwnProduct = Boolean(
    user?.profil_penjual?.id_penjual && Number(user.profil_penjual.id_penjual) === Number(product.id_penjual),
  );
  const isAdmin = user?.peran === 'admin';

  const navigateWithAuth = (targetPath) => {
    if (!isAuthenticated) {
      const params = new URLSearchParams({
        redirect: targetPath,
        produk: String(product.id_produk),
      });
      router.push(`/masuk?${params.toString()}`);
      return;
    }
    router.push(targetPath);
  };

  const handleOrderClick = () => {
    navigateWithAuth(`/pesanan/ajukan?penjual=${product.id_penjual}&produk=${product.id_produk}`);
  };

  const handleChatClick = () => {
    navigateWithAuth(`/chat?penjual=${product.id_penjual}&produk=${product.id_produk}`);
  };

  const handleReportClick = () => {
    navigateWithAuth(`/laporan?produk=${product.id_produk}`);
  };

  const handleShareWhatsApp = () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const text = `Lihat produk "${product.nama_produk}" (${formatRupiah(product.harga)} / ${product.satuan}) dari ${product.penjual?.nama_usaha} di Banjarmasin Green Market: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Abaikan jika clipboard tidak diizinkan
    }
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb (Wireframe 6:2) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
          <Link href="/katalog" className="hover:text-brand-ink hover:underline">
            Katalog
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <Link href={`/katalog?id_kategori=${product.id_kategori}`} className="hover:text-brand-ink hover:underline">
            {product.kategori?.nama_kategori || 'Produk organik'}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate font-medium text-ink-primary">{product.nama_produk}</span>
        </nav>

        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
          <span>Panduan halaman</span>
        </button>
      </div>

      {/* Bagian atas: Galeri kiri + Ringkasan & Aksi kanan */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div data-tour="detail-gallery">
          <ProductGallery fotos={product.fotos} productName={product.nama_produk} />
        </div>

        <div className="space-y-5">
          <div data-tour="detail-summary" className="space-y-4">
            <div>
              <p className="text-xs font-medium text-brand-ink">{product.kategori?.nama_kategori}</p>
              <h1 className="mt-1 text-2xl font-semibold leading-snug text-ink-primary sm:text-[26px]">
                {product.nama_produk}
              </h1>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-ink-primary">
                {formatRupiah(product.harga)}{' '}
                <span className="text-sm font-normal text-ink-secondary">/ {product.satuan}</span>
              </p>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Stok tersedia{' '}
                <span className="font-medium tabular-nums text-ink-primary">
                  {formatAngka(product.stok)} {product.satuan}
                </span>
              </p>
            </div>

            {/* Kartu identitas penjual terverifikasi */}
            <Card padding="sm" subtle className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-primary">{product.penjual?.nama_usaha}</p>
                <Badge tone="success" dot>
                  Penjual terverifikasi
                </Badge>
              </div>
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-secondary">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                <span>
                  Lokasi pengambilan · {product.kecamatan} — {product.alamat_pengambilan}
                </span>
              </p>
            </Card>
          </div>

          <p className="text-xs leading-relaxed text-ink-secondary">
            Jumlah pesanan, titik temu, dan jadwal pengambilan disepakati bersama penjual sebelum pembayaran atau serah terima.
          </p>

          {isOwnProduct || isAdmin ? (
            <Alert tone="info">
              {isOwnProduct
                ? 'Anda sedang melihat produk milik usaha Anda sendiri. Ubah stok atau informasi melalui menu Produk Saya.'
                : 'Akun admin hanya dapat meninjau halaman katalog dan tidak mengajukan pesanan.'}
            </Alert>
          ) : (
            <div data-tour="detail-actions" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Button
                variant="primary"
                size="md"
                fullWidth
                disabled={Number(product.stok) <= 0}
                onClick={handleOrderClick}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{Number(product.stok) > 0 ? 'Ajukan Pesanan' : 'Stok sedang habis'}</span>
              </Button>
              <Button variant="secondary" size="md" fullWidth onClick={handleChatClick}>
                <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Chat Penjual</span>
              </Button>
            </div>
          )}

          {/* Aksi sekunder: Bagikan ke WhatsApp (mitigasi R03) & Laporkan Produk */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 font-medium text-brand-ink hover:underline"
              >
                <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Bagikan ke WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 font-medium text-ink-secondary hover:text-ink-primary hover:underline"
              >
                {copiedLink && <Check className="h-3.5 w-3.5 text-brand-primary" strokeWidth={1.75} aria-hidden="true" />}
                <span>{copiedLink ? 'Tautan disalin' : 'Salin tautan'}</span>
              </button>
            </div>

            {!isOwnProduct && !isAdmin && (
              <button
                type="button"
                onClick={handleReportClick}
                className="inline-flex items-center gap-1.5 font-medium text-ink-secondary hover:text-status-danger-text hover:underline"
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Laporkan Produk</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Bagian bawah: Informasi produk & peta (kiri) + Ulasan pembeli (kanan) */}
      <section className="grid grid-cols-1 items-start gap-8 border-t border-border-default pt-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div data-tour="detail-info-map" className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-lg font-semibold text-ink-primary">Informasi produk</h2>

            <dl className="divide-y divide-border-default text-sm">
              <InfoRow label="Jenis produk" value={product.kategori?.nama_kategori || '-'} />
              <InfoRow label="Kondisi" value={product.kondisi || '-'} />
              <InfoRow label="Informasi mutu" value={product.mutu_produk || '-'} />
              <InfoRow label="Kecamatan" value={product.kecamatan || '-'} />
              {product.nomor_pendaftaran && (
                <InfoRow label="Nomor pendaftaran" value={product.nomor_pendaftaran} />
              )}
            </dl>

            {product.deskripsi && (
              <div className="border-t border-border-default pt-4">
                <h3 className="text-xs font-medium text-ink-muted">Deskripsi dari penjual</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">{product.deskripsi}</p>
              </div>
            )}
          </Card>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink-primary">Lokasi pengambilan</h2>
              <span className="inline-flex items-center gap-1 text-xs text-brand-ink">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{product.kecamatan}</span>
              </span>
            </div>
            <LeafletMapView
              latitude={product.penjual?.latitude}
              longitude={product.penjual?.longitude}
              label={product.penjual?.nama_usaha}
              address={product.alamat_pengambilan}
              heightClass="h-64"
            />
          </div>
        </div>

        {/* Kolom ulasan pembeli */}
        <div data-tour="detail-reviews" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-ink-primary">Ulasan pembeli</h2>
            {product.jumlah_ulasan > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums text-ink-primary">
                <Star className="h-4 w-4 fill-status-warning-text text-status-warning-text" strokeWidth={1.5} aria-hidden="true" />
                <span>{product.rating_rata_rata} / 5</span>
                <span className="text-xs font-normal text-ink-secondary">· {product.jumlah_ulasan} ulasan</span>
              </span>
            ) : (
              <span className="text-xs text-ink-muted">Belum ada ulasan</span>
            )}
          </div>

          {reviewsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="Belum ada ulasan pembeli"
              description="Ulasan akan tampil di sini setelah pembeli menyelesaikan pesanan untuk produk ini."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <Card key={review.id_ulasan} padding="md" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink-primary">{review.nama_pembeli}</p>
                    <span className="text-xs text-ink-muted">{formatTanggalWITA(review.dibuat_pada)}</span>
                  </div>
                  <div className="flex items-center gap-1" aria-label={`Rating ${review.rating} dari 5 bintang`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={[
                          'h-3.5 w-3.5',
                          i < Number(review.rating)
                            ? 'fill-status-warning-text text-status-warning-text'
                            : 'text-border-strong',
                        ].join(' ')}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ))}
                    <span className="ml-1 text-xs font-medium tabular-nums text-ink-secondary">{review.rating}/5</span>
                  </div>
                  {review.komentar && (
                    <p className="text-sm leading-relaxed text-ink-secondary">{review.komentar}</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <SpotlightTour
        tourKey="detail_produk"
        steps={PRODUCT_DETAIL_TOUR_STEPS}
        open={tourOpen}
        ready={!productQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="font-medium text-ink-primary">{value}</dd>
    </div>
  );
}
