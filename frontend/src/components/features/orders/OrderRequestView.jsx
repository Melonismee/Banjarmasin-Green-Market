'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Compass, MapPin, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { orderService } from '@/services/order.service';
import { catalogService } from '@/services/catalog.service';
import { useAuth } from '@/components/providers/AppProviders';
import { formatAngka, formatRupiah, resolveMediaUrl } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { ORDER_REQUEST_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import Modal from '@/components/ui/Modal';
import { Alert, EmptyState, Skeleton } from '@/components/ui/Feedback';

export default function OrderRequestView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const sellerIdParam = searchParams.get('penjual');
  const initialProductId = searchParams.get('produk') || searchParams.get('produk_id');
  const tourParam = searchParams.get('tour');

  const [selectedItems, setSelectedItems] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  // Jika hanya ?produk=... / ?produk_id=... yang dikirim tanpa ?penjual=..., ambil id_penjual otomatis
  const productLookupQuery = useQuery({
    queryKey: ['order-request-product-lookup', initialProductId],
    queryFn: () => catalogService.getProductById(initialProductId),
    enabled: Boolean(!sellerIdParam && initialProductId),
  });

  const sellerId =
    sellerIdParam || (productLookupQuery.data?.data?.id_penjual ? String(productLookupQuery.data.data.id_penjual) : '');

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      const nextParams = new URLSearchParams();
      if (sellerId) nextParams.set('penjual', sellerId);
      if (initialProductId) nextParams.set('produk', initialProductId);
      const qs = nextParams.toString();
      router.replace(qs ? `/pesanan/ajukan?${qs}` : '/pesanan/ajukan', { scroll: false });
    }
  };

  const catalogQuery = useQuery({
    queryKey: ['seller-order-catalog', sellerId],
    queryFn: () => orderService.getSellerCatalogForOrder(sellerId),
    enabled: Boolean(sellerId),
  });

  const seller = catalogQuery.data?.data?.penjual || null;
  const sellerProducts = catalogQuery.data?.data?.produk || [];

  // Pre-select produk asal saat pertama kali halaman terbuka
  useEffect(() => {
    if (initialized || !sellerProducts.length) return;
    if (initialProductId) {
      const target = sellerProducts.find((p) => Number(p.id_produk) === Number(initialProductId));
      if (target && Number(target.stok) > 0) {
        setSelectedItems([{ ...target, jumlah: 1 }]);
      }
    }
    setInitialized(true);
  }, [initialized, sellerProducts, initialProductId]);

  const isAdmin = user?.peran === 'admin';
  const isOwnShop = Boolean(
    user?.profil_penjual?.id_penjual && seller && Number(user.profil_penjual.id_penjual) === Number(seller.id_penjual),
  );

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Akun admin tidak dapat mengajukan pesanan"
          description="Gunakan akun pembeli untuk mengajukan pesanan produk olahan sampah organik."
          action={
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Ke Dasbor Admin
            </Link>
          }
        />
      </div>
    );
  }

  if (productLookupQuery.isLoading || (Boolean(sellerId) && catalogQuery.isLoading)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_0.85fr]">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!sellerId) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Pilih produk terlebih dahulu"
          description="Pengajuan pesanan dibuat langsung dari halaman detail produk milik satu mitra penjual yang sama."
          action={
            <Link
              href="/katalog"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Jelajahi katalog produk
            </Link>
          }
        />
      </div>
    );
  }

  if (catalogQuery.isError || !seller) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Mitra penjual tidak ditemukan"
          description={catalogQuery.error?.message || 'Mitra penjual tidak tersedia atau belum terverifikasi.'}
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

  const availableToAdd = sellerProducts.filter(
    (p) => Number(p.stok) > 0 && !selectedItems.some((it) => Number(it.id_produk) === Number(p.id_produk)),
  );

  const handleAddProduct = (product) => {
    setSelectedItems((prev) => [...prev, { ...product, jumlah: 1 }]);
    setAddModalOpen(false);
    setServerError('');
  };

  const handleQtyChange = (productId, nextValue) => {
    const parsed = parseInt(nextValue, 10);
    setSelectedItems((prev) =>
      prev.map((it) =>
        Number(it.id_produk) === Number(productId)
          ? { ...it, jumlah: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) }
          : it,
      ),
    );
    setServerError('');
  };

  const handleStepQty = (productId, delta) => {
    setSelectedItems((prev) =>
      prev.map((it) => {
        if (Number(it.id_produk) !== Number(productId)) return it;
        const next = Math.max(1, Number(it.jumlah || 1) + delta);
        return { ...it, jumlah: next };
      }),
    );
    setServerError('');
  };

  const handleRemoveItem = (productId) => {
    setSelectedItems((prev) => prev.filter((it) => Number(it.id_produk) !== Number(productId)));
  };

  const itemErrors = selectedItems.reduce((acc, it) => {
    const qty = Number(it.jumlah);
    if (!Number.isInteger(qty) || qty < 1) {
      acc[it.id_produk] = `Jumlah minimal 1 ${it.satuan}.`;
    } else if (qty > Number(it.stok)) {
      acc[it.id_produk] = `Jumlah melebihi stok tersedia (${formatAngka(it.stok)} ${it.satuan}).`;
    }
    return acc;
  }, {});

  const hasInvalidItem = Object.keys(itemErrors).length > 0;
  const totalUnit = selectedItems.reduce((sum, it) => sum + Math.max(0, Number(it.jumlah || 0)), 0);
  const totalHarga = selectedItems.reduce(
    (sum, it) => sum + Math.max(0, Number(it.jumlah || 0)) * Number(it.harga || 0),
    0,
  );

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setServerError('');

    if (selectedItems.length === 0) {
      setServerError('Tambahkan minimal satu produk sebelum mengirim pengajuan.');
      return;
    }
    if (hasInvalidItem) {
      setServerError('Periksa kembali jumlah pesanan yang melebihi stok atau kurang dari 1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await orderService.createOrder({
        id_penjual: seller.id_penjual,
        catatan,
        items: selectedItems.map((it) => ({
          id_produk: it.id_produk,
          jumlah: Number(it.jumlah),
        })),
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog-products'] }),
        queryClient.invalidateQueries({ queryKey: ['product-detail'] }),
      ]);

      router.push(`/pesanan/${res.data.id_pesanan}`);
    } catch (err) {
      setServerError(err?.message || 'Gagal mengirim pengajuan pesanan. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={initialProductId ? `/produk/${initialProductId}` : '/katalog'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Kembali</span>
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-ink-primary">Ajukan Pesanan</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Satu pengajuan pesanan hanya untuk produk dari satu penjual agar serah terima dan titik temu lebih mudah
            disepakati.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
          <span>Panduan halaman</span>
        </button>
      </div>

      {isOwnShop && (
        <Alert tone="warning">
          Anda sedang masuk menggunakan akun pemilik usaha ini sehingga tidak dapat mengajukan pesanan ke toko sendiri.
        </Alert>
      )}

      {serverError && <Alert tone="danger">{serverError}</Alert>}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.4fr_0.85fr]">
        {/* Kolom Kiri: Info Penjual, Daftar Produk, Catatan */}
        <div className="space-y-5">
          {/* Kartu Penjual */}
          <Card padding="md" subtle data-tour="order-req-seller" className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-primary">{seller.nama_usaha}</p>
              <Badge tone="success" dot>
                Penjual terverifikasi
              </Badge>
            </div>
            <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
              <span>
                {seller.kecamatan}
                {seller.alamat ? ` — ${seller.alamat}` : ''}
              </span>
            </p>
          </Card>

          {/* Daftar Produk Dipilih */}
          <Card padding="lg" data-tour="order-req-items" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink-primary">Produk yang diajukan</h2>
                <p className="text-xs text-ink-secondary">
                  Atur jumlah sesuai kebutuhan atau tambahkan produk lain dari penjual ini.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={availableToAdd.length === 0}
                onClick={() => setAddModalOpen(true)}
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Tambah Produk dari Penjual Ini</span>
              </Button>
            </div>

            {selectedItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-strong bg-surface-page/70 p-6 text-center">
                <p className="text-sm font-medium text-ink-primary">Belum ada produk dipilih</p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Klik tombol Tambah Produk dari Penjual Ini untuk memilih produk yang tersedia.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-default">
                {selectedItems.map((item) => {
                  const errMsg = itemErrors[item.id_produk];
                  const subtotal = Math.max(0, Number(item.jumlah || 0)) * Number(item.harga || 0);
                  return (
                    <div key={item.id_produk} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <img
                            src={resolveMediaUrl(item.foto_utama)}
                            alt={item.nama_produk}
                            className="h-16 w-20 shrink-0 rounded-lg border border-border-default object-cover"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/produk/${item.id_produk}`}
                              className="text-sm font-semibold text-ink-primary hover:text-brand-ink hover:underline"
                            >
                              {item.nama_produk}
                            </Link>
                            <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                              {formatRupiah(item.harga)} / {item.satuan} · Stok tersedia {formatAngka(item.stok)}{' '}
                              {item.satuan}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <div className="inline-flex items-center rounded-lg border border-border-strong bg-surface">
                                <button
                                  type="button"
                                  onClick={() => handleStepQty(item.id_produk, -1)}
                                  aria-label={`Kurangi jumlah ${item.nama_produk}`}
                                  className="inline-flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                                >
                                  <Minus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  max={item.stok}
                                  value={item.jumlah}
                                  onChange={(e) => handleQtyChange(item.id_produk, e.target.value)}
                                  aria-label={`Jumlah ${item.nama_produk}`}
                                  className="h-9 w-16 border-x border-border-default bg-transparent text-center text-sm font-medium tabular-nums text-ink-primary focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleStepQty(item.id_produk, 1)}
                                  aria-label={`Tambah jumlah ${item.nama_produk}`}
                                  className="inline-flex h-9 w-9 items-center justify-center text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                                >
                                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              </div>
                              <span className="text-xs text-ink-secondary">{item.satuan}</span>

                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id_produk)}
                                className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-status-danger-text"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                                <span>Hapus</span>
                              </button>
                            </div>

                            {errMsg && (
                              <p role="alert" className="mt-1.5 text-xs font-medium text-status-danger-text">
                                {errMsg}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-left sm:text-right">
                          <p className="text-xs text-ink-muted">Subtotal</p>
                          <p className="text-sm font-semibold tabular-nums text-ink-primary">
                            {formatRupiah(subtotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Catatan Pembeli */}
          <Card padding="lg">
            <Textarea
              label="Catatan untuk penjual"
              optional
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Rencana ambil hari Sabtu pagi sekitar jam 09.00 WITA menggunakan mobil bak."
              helperText="Catatan membantu penjual menyiapkan barang dan mengusulkan jadwal pengambilan yang pas."
            />
          </Card>
        </div>

        {/* Kolom Kanan: Ringkasan Sticky (Wireframe 25:4955) */}
        <Card padding="lg" data-tour="order-req-summary" className="space-y-4 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-ink-primary">Ringkasan pengajuan</h2>

          <dl className="space-y-2.5 border-y border-border-default py-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-secondary">Jumlah jenis produk</dt>
              <dd className="font-medium tabular-nums text-ink-primary">{selectedItems.length} produk</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-secondary">Total kuantitas</dt>
              <dd className="font-medium tabular-nums text-ink-primary">{formatAngka(totalUnit)} unit</dd>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 text-base font-semibold">
              <dt className="text-ink-primary">Total perkiraan</dt>
              <dd className="tabular-nums text-brand-ink">{formatRupiah(totalHarga)}</dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-ink-secondary">
            Setelah dikirim, penjual akan memeriksa pengajuan Anda dan menetapkan metode serah terima, titik temu, serta
            jadwal pengambilan.
          </p>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            disabled={isOwnShop || selectedItems.length === 0 || hasInvalidItem}
          >
            Kirim Pengajuan
          </Button>
        </Card>
      </form>

      {/* Modal Tambah Produk dari Penjual Ini (Wireframe 81:1675) */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah produk dari penjual ini"
        description={`Menampilkan produk tayang lainnya dari ${seller.nama_usaha}.`}
      >
        {availableToAdd.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            Semua produk yang tersedia dari penjual ini sudah ada di daftar pesanan Anda.
          </p>
        ) : (
          <div className="divide-y divide-border-default rounded-xl border border-border-default">
            {availableToAdd.map((prod) => (
              <div key={prod.id_produk} className="flex items-center justify-between gap-3 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={resolveMediaUrl(prod.foto_utama)}
                    alt={prod.nama_produk}
                    className="h-12 w-16 shrink-0 rounded-lg border border-border-default object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-primary">{prod.nama_produk}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                      {formatRupiah(prod.harga)} / {prod.satuan} · Stok {formatAngka(prod.stok)}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleAddProduct(prod)}>
                  Tambah
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <SpotlightTour
        tourKey="ajukan_pesanan"
        steps={ORDER_REQUEST_TOUR_STEPS}
        open={tourOpen}
        ready={!catalogQuery.isLoading && !productLookupQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
