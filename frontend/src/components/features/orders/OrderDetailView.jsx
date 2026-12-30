'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  ChevronRight,
  Compass,
  Flag,
  MapPin,
  MessageCircle,
  PackageCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { orderService } from '@/services/order.service';
import { useAuth } from '@/components/providers/AppProviders';
import {
  METODE_SERAH_OPTIONS,
  STATUS_PEMBAYARAN_META,
  STATUS_PESANAN_META,
  getStatusMeta,
} from '@/lib/constants';
import { formatAngka, formatRupiah, formatTanggalWITA, resolveMediaUrl } from '@/lib/format';
import { LeafletMapView } from '@/components/map';
import OrderStepper from '@/components/features/orders/OrderStepper';
import ReviewModal from '@/components/features/orders/ReviewModal';
import SandboxPaymentPanel from '@/components/features/orders/SandboxPaymentPanel';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { ORDER_DETAIL_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Alert, EmptyState, Skeleton } from '@/components/ui/Feedback';

function getMetodeLabel(val) {
  return METODE_SERAH_OPTIONS.find((m) => m.value === val)?.label || val || '-';
}

export default function OrderDetailView({ orderId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const tourParam = searchParams.get('tour');

  const [confirmReceiveOpen, setConfirmReceiveOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [reviewItem, setReviewItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace(`/pesanan/${orderId}`, { scroll: false });
  };

  const orderQuery = useQuery({
    queryKey: ['order-detail', orderId],
    queryFn: () => orderService.getOrderById(orderId),
  });

  if (orderQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data?.data) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Detail pesanan tidak tersedia"
          description={orderQuery.error?.message || 'Pesanan tidak ditemukan atau Anda tidak memiliki akses.'}
          action={
            <Link
              href="/pesanan"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Kembali ke Pesanan Saya
            </Link>
          }
        />
      </div>
    );
  }

  const order = orderQuery.data.data;
  const statusMeta = getStatusMeta(STATUS_PESANAN_META, order.status_pesanan);
  const payMeta = getStatusMeta(STATUS_PEMBAYARAN_META, order.status_pembayaran_terakhir);

  const isBuyer = Number(user?.id_pengguna) === Number(order.id_pembeli);
  const isSeller = Boolean(
    user?.profil_penjual?.id_penjual && Number(user.profil_penjual.id_penjual) === Number(order.id_penjual),
  );
  const canConfirmReceive = isBuyer && order.status_pesanan === 'diambil_dikirim';
  const canCancel =
    (isBuyer || isSeller) &&
    (order.status_pesanan === 'diajukan' || (order.status_pesanan === 'disepakati' && !order.sudah_lunas));

  const firstProductId = order.items?.[0]?.id_produk;

  const invalidateOrderQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] }),
      queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['seller-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['product-reviews'] }),
      queryClient.invalidateQueries({ queryKey: ['product-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog-products'] }),
    ]);
  };

  const handleConfirmReceived = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await orderService.confirmReceived(order.id_pesanan);
      setConfirmReceiveOpen(false);
      setFeedback({ tone: 'success', text: res.message });
      await invalidateOrderQueries();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal mengonfirmasi penerimaan pesanan.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await orderService.cancelOrder(order.id_pesanan);
      setConfirmCancelOpen(false);
      setFeedback({ tone: 'info', text: res.message });
      await invalidateOrderQueries();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal membatalkan pesanan.' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
        <Link href={isSeller && !isBuyer ? '/penjual/pesanan' : '/pesanan'} className="hover:text-brand-ink hover:underline">
          {isSeller && !isBuyer ? 'Pesanan Masuk' : 'Pesanan Saya'}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
        <span className="font-medium text-ink-primary">{order.kode_pesanan}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-ink-primary">{order.kode_pesanan}</h1>
            <Badge tone={statusMeta.tone} dot>
              {statusMeta.label}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Diajukan pada {formatTanggalWITA(order.dibuat_pada, { includeTime: true })} · Penjual{' '}
            <span className="font-medium text-ink-primary">{order.penjual?.nama_usaha}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan halaman</span>
          </button>
          {isBuyer && order.penjual?.id_penjual && (
            <Link
              href={`/chat?penjual=${order.penjual.id_penjual}${firstProductId ? `&produk=${firstProductId}` : ''}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Chat Penjual</span>
            </Link>
          )}
          {isBuyer && (
            <Link
              href={`/laporan?pesanan=${order.id_pesanan}${firstProductId ? `&produk=${firstProductId}` : ''}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-status-danger-text"
            >
              <Flag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Laporkan Ketidaksesuaian</span>
            </Link>
          )}
        </div>
      </div>

      {isSeller && !isBuyer && (
        <Alert tone="info" title="Tampilan informasi pesanan untuk Penjual">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Untuk menyepakati pesanan atau menandai barang diambil/dikirim, kelola dari menu Pesanan Masuk.</span>
            <Link
              href={`/penjual/pesanan?id=${order.id_pesanan}`}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
            >
              Buka di Pesanan Masuk
            </Link>
          </div>
        </Alert>
      )}

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {/* Stepper 4 Tahap Transaksi (Wireframe 25:4993) */}
      <div data-tour="order-stepper">
        <OrderStepper
          status={order.status_pesanan}
          createdAt={order.dibuat_pada}
          updatedAt={order.diperbarui_pada}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        {/* Kolom Kiri: Daftar Item & Ulasan + Titik Temu & Peta */}
        <div className="space-y-6">
          {/* Daftar Produk Dipesan */}
          <Card id="ulasan" data-tour="order-items" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink-primary">Daftar produk dipesan</h2>
              <span className="text-xs text-ink-secondary">Harga satuan terkunci saat pengajuan</span>
            </div>

            <div className="divide-y divide-border-default">
              {order.items.map((item) => (
                <div
                  key={item.id_item}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <img
                      src={resolveMediaUrl(item.foto_utama)}
                      alt={item.nama_produk}
                      className="h-14 w-18 shrink-0 rounded-lg border border-border-default object-cover"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/produk/${item.id_produk}`}
                        className="text-sm font-semibold text-ink-primary hover:text-brand-ink hover:underline"
                      >
                        {item.nama_produk}
                      </Link>
                      <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">
                        {formatAngka(item.jumlah)} {item.satuan} × {formatRupiah(item.harga_satuan)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <p className="text-sm font-semibold tabular-nums text-ink-primary">{formatRupiah(item.subtotal)}</p>
                    {isBuyer && order.status_pesanan === 'selesai' && (
                      <Button
                        size="sm"
                        variant={item.sudah_diulas ? 'secondary' : 'primary'}
                        onClick={() => setReviewItem(item)}
                      >
                        <Star className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.sudah_diulas ? 'Lihat Ulasan' : 'Beri Ulasan'}</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Panel Titik Temu, Jadwal & Peta Leaflet (Wireframe 25:4993) */}
          <Card data-tour="order-pickup-map" padding="lg" className="space-y-4">
            <h2 className="text-base font-semibold text-ink-primary">Titik temu dan jadwal pengambilan</h2>

            {order.status_pesanan === 'diajukan' ? (
              <Alert tone="info">
                Penjual sedang meninjau pengajuan Anda. Titik temu dan jadwal pengambilan akan tampil di sini setelah
                penjual menyepakati pesanan.
              </Alert>
            ) : (
              <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border-default bg-surface-page/75 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-ink-muted">Metode serah terima</dt>
                  <dd className="mt-0.5 font-medium text-ink-primary">{getMetodeLabel(order.metode_serah)}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-xs text-ink-muted">
                    <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Jadwal pengambilan / pengiriman</span>
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink-primary">
                    {formatTanggalWITA(order.jadwal_pengambilan, { includeTime: true })}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="flex items-center gap-1 text-xs text-ink-muted">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Alamat titik temu</span>
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink-primary">
                    {order.titik_temu || order.penjual?.alamat || '-'}
                  </dd>
                </div>
              </dl>
            )}

            {order.catatan && (
              <div className="rounded-xl border border-border-default bg-surface-subtle/50 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                <span className="font-medium text-ink-primary">Catatan pesanan: </span>
                {order.catatan}
              </div>
            )}

            {order.penjual && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-ink-secondary">
                  Peta lokasi mitra · {order.penjual.kecamatan}
                </p>
                <LeafletMapView
                  latitude={order.penjual.latitude}
                  longitude={order.penjual.longitude}
                  label={order.penjual.nama_usaha}
                  address={order.titik_temu || order.penjual.alamat}
                  heightClass="h-64"
                />
              </div>
            )}
          </Card>
        </div>

        {/* Kolom Kanan: Ringkasan, Status Pembayaran & Aksi */}
        <div className="space-y-5 lg:sticky lg:top-24">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink-primary">Ringkasan transaksi</h2>
              <Badge tone={payMeta.tone}>{payMeta.label}</Badge>
            </div>

            <dl className="space-y-2.5 border-y border-border-default py-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-secondary">Total kuantitas</dt>
                <dd className="font-medium tabular-nums text-ink-primary">{formatAngka(order.jumlah_item)} unit</dd>
              </div>
              <div className="flex items-center justify-between gap-2 text-base font-semibold">
                <dt className="text-ink-primary">Total tagihan</dt>
                <dd className="tabular-nums text-brand-ink">{formatRupiah(order.total_harga)}</dd>
              </div>
            </dl>

            {/* Aksi kontekstual */}
            <div className="space-y-2.5">
              {canConfirmReceive && (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => setConfirmReceiveOpen(true)}
                >
                  <PackageCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Konfirmasi Penerimaan</span>
                </Button>
              )}

              {order.status_pesanan === 'disepakati' && isBuyer && !order.sudah_lunas && (
                <Alert tone="info">
                  Pesanan sudah disepakati penjual. Silakan selesaikan pembayaran sandbox di bawah atau koordinasikan
                  serah terima sesuai jadwal.
                </Alert>
              )}

              {order.status_pesanan === 'selesai' && isBuyer && (
                <Alert tone="success">
                  Pesanan selesai. Berikan ulasan pada setiap produk di sebelah kiri untuk membantu pembeli lain.
                </Alert>
              )}

              {canCancel && (
                <Button
                  variant="danger-outline"
                  size="md"
                  fullWidth
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  Batalkan Pesanan
                </Button>
              )}
            </div>
          </Card>

          <div data-tour="order-payment-panel">
            <SandboxPaymentPanel
              order={order}
              isBuyer={isBuyer}
              onUpdated={async () => {
                await Promise.all([
                  invalidateOrderQueries(),
                  queryClient.invalidateQueries({ queryKey: ['unread-notifications-count'] }),
                ]);
              }}
            />
          </div>

          <Card padding="md" subtle className="space-y-1.5 text-xs text-ink-secondary">
            <p className="font-semibold text-ink-primary">Kontak pihak terkait</p>
            <p>
              Penjual: <span className="font-medium text-ink-primary">{order.penjual?.nama_usaha}</span> (
              {order.penjual?.no_telepon || '-'})
            </p>
            <p>
              Pembeli: <span className="font-medium text-ink-primary">{order.pembeli?.nama}</span> (
              {order.pembeli?.no_telepon || '-'})
            </p>
          </Card>
        </div>
      </div>

      {/* Dialog Konfirmasi Penerimaan (Wireframe 25:4993) */}
      <ConfirmDialog
        open={confirmReceiveOpen}
        onClose={() => setConfirmReceiveOpen(false)}
        onConfirm={handleConfirmReceived}
        loading={actionLoading}
        title="Konfirmasi penerimaan pesanan"
        description="Pastikan produk organik yang Anda terima sesuai jumlah dan mutunya. Setelah dikonfirmasi, status pesanan menjadi Selesai dan tidak dapat diubah kembali."
        confirmLabel="Ya, Pesanan Sudah Diterima"
      />

      {/* Dialog Batalkan Pesanan */}
      <ConfirmDialog
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleCancelOrder}
        loading={actionLoading}
        danger
        title="Batalkan pesanan ini"
        description="Pesanan yang dibatalkan tidak dapat diaktifkan kembali, dan stok produk akan dikembalikan ke penjual."
        confirmLabel="Ya, Batalkan Pesanan"
      />

      {/* Modal Beri / Lihat Ulasan (Wireframe 62:1309) */}
      <ReviewModal
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        item={reviewItem}
        onSubmitted={async (msg) => {
          setFeedback({ tone: 'success', text: msg });
          await invalidateOrderQueries();
        }}
      />

      <SpotlightTour
        tourKey="detail_pesanan_pembayaran"
        steps={ORDER_DETAIL_TOUR_STEPS}
        open={tourOpen}
        ready={!orderQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
