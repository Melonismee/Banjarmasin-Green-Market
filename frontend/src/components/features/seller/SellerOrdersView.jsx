'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Compass,
  CreditCard,
  MapPin,
  Search,
  ShieldAlert,
  Truck,
  User,
} from 'lucide-react';
import { orderService } from '@/services/order.service';
import { METODE_PEMBAYARAN_OPTIONS } from '@/services/payment.service';
import { agreeOrderSchema } from '@/lib/validators/order.schema';
import { useAuth } from '@/components/providers/AppProviders';
import {
  METODE_SERAH_OPTIONS,
  STATUS_PEMBAYARAN_META,
  STATUS_PESANAN_META,
  getStatusMeta,
} from '@/lib/constants';
import { formatAngka, formatRupiah, formatTanggalWITA, resolveMediaUrl } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { SELLER_ORDERS_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Alert, EmptyState, Skeleton, Tabs } from '@/components/ui/Feedback';

const SELLER_ORDER_TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'diajukan', label: 'Perlu Direspons' },
  { key: 'disepakati', label: 'Disepakati' },
  { key: 'diambil_dikirim', label: 'Diambil / Dikirim' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

function getDefaultScheduleValue() {
  const nextDay = new Date(Date.now() + 24 * 3600 * 1000);
  nextDay.setHours(9, 0, 0, 0);
  const y = nextDay.getFullYear();
  const m = String(nextDay.getMonth() + 1).padStart(2, '0');
  const d = String(nextDay.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}T09:00`;
}

function getMetodeLabel(val) {
  return METODE_SERAH_OPTIONS.find((m) => m.value === val)?.label || val || '-';
}

function getMetodeBayarLabel(val) {
  return METODE_PEMBAYARAN_OPTIONS.find((m) => m.value === val)?.label || val || '-';
}

export default function SellerOrdersView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const statusParam = searchParams.get('status') || 'semua';
  const orderIdParam = searchParams.get('id');
  const tourParam = searchParams.get('tour');

  const [searchInput, setSearchInput] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [selectedId, setSelectedId] = useState(orderIdParam ? Number(orderIdParam) : null);
  const [dispatchConfirmOpen, setDispatchConfirmOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      const qs = statusParam === 'semua' ? '' : `?status=${statusParam}`;
      router.replace(`/penjual/pesanan${qs}`, { scroll: false });
    }
  };

  const sellerProfile = user?.profil_penjual;
  const isVerifiedSeller = sellerProfile?.status_verifikasi === 'terverifikasi';

  const ordersQuery = useQuery({
    queryKey: ['seller-orders', { status: statusParam, q: appliedQ }],
    queryFn: () =>
      orderService.getSellerOrders({
        status: statusParam === 'semua' ? '' : statusParam,
        q: appliedQ,
      }),
    enabled: isVerifiedSeller,
  });

  const orders = ordersQuery.data?.data || [];
  const counts = ordersQuery.data?.meta?.counts || {};
  const selectedOrder =
    orders.find((o) => Number(o.id_pesanan) === Number(selectedId)) || orders[0] || null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(agreeOrderSchema),
    defaultValues: {
      metode_serah: 'ambil_sendiri',
      titik_temu: sellerProfile?.alamat || '',
      jadwal_pengambilan: getDefaultScheduleValue(),
      catatan: '',
    },
  });

  useEffect(() => {
    if (!selectedOrder) return;
    reset({
      metode_serah: selectedOrder.metode_serah || 'ambil_sendiri',
      titik_temu:
        selectedOrder.titik_temu ||
        (sellerProfile ? `${sellerProfile.nama_usaha}, ${sellerProfile.alamat}` : ''),
      jadwal_pengambilan: getDefaultScheduleValue(),
      catatan: '',
    });
    setFeedback(null);
  }, [selectedOrder?.id_pesanan, sellerProfile, reset]);

  if (!isVerifiedSeller) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={ShieldAlert}
          title="Verifikasi mitra diperlukan"
          description="Fitur pengelolaan pesanan masuk hanya terbuka untuk penjual yang sudah diverifikasi oleh admin Banjarmasin Green Market."
          action={
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Lihat status verifikasi mitra
            </Link>
          }
        />
      </div>
    );
  }

  const invalidateSellerOrderQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['seller-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['order-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog-products'] }),
    ]);
  };

  const onAgreeSubmit = async (values) => {
    if (!selectedOrder) return;
    setFeedback(null);
    try {
      const res = await orderService.agreeOrder(selectedOrder.id_pesanan, values);
      setFeedback({ tone: 'success', text: res.message });
      await invalidateSellerOrderQueries();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal menyepakati pesanan.' });
    }
  };

  const handleDispatch = async () => {
    if (!selectedOrder) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await orderService.dispatchOrder(selectedOrder.id_pesanan);
      setDispatchConfirmOpen(false);
      setFeedback({ tone: 'success', text: res.message });
      await invalidateSellerOrderQueries();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal memperbarui status pesanan.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!selectedOrder) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await orderService.cancelOrder(selectedOrder.id_pesanan);
      setCancelConfirmOpen(false);
      setFeedback({ tone: 'info', text: res.message });
      await invalidateSellerOrderQueries();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal membatalkan pesanan.' });
    } finally {
      setActionLoading(false);
    }
  };

  const tabItems = SELLER_ORDER_TABS.map((t) => ({
    ...t,
    count: typeof counts[t.key] === 'number' ? counts[t.key] : undefined,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Pesanan Masuk</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Tinjau pengajuan pembeli, tentukan titik temu serta jadwal pengambilan, lalu tandai saat barang diserahkan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
          <span>Panduan interaktif</span>
        </button>
      </div>

      {/* Filter & Pencarian */}
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedQ(searchInput);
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
              placeholder="Cari kode pesanan, nama pembeli, atau produk..."
              aria-label="Cari pesanan masuk"
              className="w-full rounded-lg border border-border-default bg-surface py-2.5 pl-10 pr-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Cari
          </Button>
          {appliedQ && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSearchInput('');
                setAppliedQ('');
              }}
            >
              Reset
            </Button>
          )}
        </form>

        <div data-tour="seller-orders-tabs">
          <Tabs
            items={tabItems}
            activeKey={statusParam}
            onChange={(nextStatus) => {
              setSelectedId(null);
              const qs = nextStatus === 'semua' ? '' : `?status=${nextStatus}`;
              router.replace(`/penjual/pesanan${qs}`, { scroll: false });
            }}
          />
        </div>
      </div>

      {/* Master-Detail Split Pane (Wireframe 25:5238 & 62:1726) */}
      {ordersQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Belum ada pesanan di kategori ini"
          description="Pesanan yang diajukan pembeli untuk produk Anda akan muncul otomatis di daftar ini."
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Panel Kiri: Daftar Pesanan */}
          <div data-tour="seller-orders-list" className="space-y-2.5">
            {orders.map((order) => {
              const meta = getStatusMeta(STATUS_PESANAN_META, order.status_pesanan);
              const isSelected = Number(order.id_pesanan) === Number(selectedOrder?.id_pesanan);

              return (
                <button
                  key={order.id_pesanan}
                  type="button"
                  onClick={() => setSelectedId(order.id_pesanan)}
                  className={[
                    'w-full rounded-xl border p-4 text-left transition-colors',
                    isSelected
                      ? 'border-brand-primary bg-brand-primary-soft/45'
                      : 'border-border-default bg-surface hover:bg-surface-subtle/60',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-primary">{order.kode_pesanan}</span>
                    <Badge tone={meta.tone} dot>
                      {meta.label}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-primary">{order.pembeli?.nama || 'Pembeli'}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">
                    {order.items?.[0]?.nama_produk}
                    {order.items?.length > 1 ? ` +${order.items.length - 1} lainnya` : ''}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border-default/80 pt-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-ink-muted">{formatTanggalWITA(order.dibuat_pada)}</span>
                      {order.sudah_lunas ? (
                        <span className="font-medium text-brand-ink">· Lunas</span>
                      ) : order.status_pesanan === 'disepakati' ? (
                        <span className="text-status-warning-text">· Belum bayar</span>
                      ) : null}
                    </div>
                    <span className="font-semibold tabular-nums text-ink-primary">
                      {formatRupiah(order.total_harga)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Panel Kanan: Detail & Aksi per Status */}
          {selectedOrder && (
            <Card padding="lg" data-tour="seller-orders-detail" className="space-y-6">
              {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-default pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-ink-primary">{selectedOrder.kode_pesanan}</h2>
                    <Badge tone={getStatusMeta(STATUS_PESANAN_META, selectedOrder.status_pesanan).tone} dot>
                      {getStatusMeta(STATUS_PESANAN_META, selectedOrder.status_pesanan).label}
                    </Badge>
                    {(selectedOrder.pembayaran?.length > 0 ||
                      ['disepakati', 'diambil_dikirim', 'selesai'].includes(selectedOrder.status_pesanan)) && (
                      <Badge
                        tone={getStatusMeta(STATUS_PEMBAYARAN_META, selectedOrder.status_pembayaran_terakhir).tone}
                      >
                        {getStatusMeta(STATUS_PEMBAYARAN_META, selectedOrder.status_pembayaran_terakhir).label}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Diajukan {formatTanggalWITA(selectedOrder.dibuat_pada, { includeTime: true })}
                  </p>
                </div>
              </div>

              {/* Info Pembeli */}
              <div className="rounded-xl border border-border-default bg-surface-page/75 p-4 text-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <User className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Informasi pembeli</span>
                </p>
                <p className="mt-1 font-semibold text-ink-primary">{selectedOrder.pembeli?.nama}</p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Telp: {selectedOrder.pembeli?.no_telepon || '-'} · Kecamatan:{' '}
                  {selectedOrder.pembeli?.kecamatan || '-'}
                </p>
                {selectedOrder.catatan && (
                  <p className="mt-2.5 border-t border-border-default pt-2.5 text-xs leading-relaxed text-ink-secondary">
                    <span className="font-medium text-ink-primary">Catatan: </span>
                    {selectedOrder.catatan}
                  </p>
                )}
              </div>

              {/* Daftar Produk */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink-primary">Item pesanan</h3>
                <div className="divide-y divide-border-default rounded-xl border border-border-default px-4">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id_item} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={resolveMediaUrl(item.foto_utama)}
                          alt={item.nama_produk}
                          className="h-12 w-16 shrink-0 rounded-lg border border-border-default object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink-primary">{item.nama_produk}</p>
                          <p className="text-xs tabular-nums text-ink-secondary">
                            {formatAngka(item.jumlah)} {item.satuan} × {formatRupiah(item.harga_satuan)}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-ink-primary">
                        {formatRupiah(item.subtotal)}
                      </p>
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-3 text-sm font-semibold">
                    <span className="text-ink-primary">Total pesanan</span>
                    <span className="tabular-nums text-brand-ink">{formatRupiah(selectedOrder.total_harga)}</span>
                  </div>
                </div>
              </div>

              {/* Informasi Status Pembayaran untuk Penjual (FR-07) */}
              {(selectedOrder.pembayaran?.length > 0 ||
                ['disepakati', 'diambil_dikirim', 'selesai'].includes(selectedOrder.status_pesanan)) && (
                <div className="space-y-3 rounded-xl border border-border-default bg-surface-page/75 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
                      <CreditCard className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
                      <span>Status pembayaran pembeli</span>
                    </p>
                    <Badge
                      tone={getStatusMeta(STATUS_PEMBAYARAN_META, selectedOrder.status_pembayaran_terakhir).tone}
                      dot
                    >
                      {getStatusMeta(STATUS_PEMBAYARAN_META, selectedOrder.status_pembayaran_terakhir).label}
                    </Badge>
                  </div>

                  {selectedOrder.sudah_lunas ? (
                    (() => {
                      const paid = selectedOrder.pembayaran.find((p) => p.status_pembayaran === 'berhasil');
                      return (
                        <div className="flex items-start gap-2.5 rounded-lg border border-status-success-border bg-status-success-bg/70 p-3 text-xs text-status-success-text">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <div className="space-y-0.5">
                            <p className="font-semibold">
                              Pembeli sudah melunasi pembayaran ({formatRupiah(paid?.jumlah_bayar ?? selectedOrder.total_harga)})
                            </p>
                            {paid && (
                              <p className="opacity-90">
                                {getMetodeBayarLabel(paid.metode_pembayaran)} · Ref {paid.id_transaksi_gateway} ·{' '}
                                {formatTanggalWITA(paid.dibayar_pada || paid.dibuat_pada, { includeTime: true })}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedOrder.status_pembayaran_terakhir === 'menunggu' ? (
                    <p className="text-xs leading-relaxed text-status-warning-text">
                      Pembeli sudah memulai transaksi pembayaran sandbox dan masih menunggu konfirmasi gateway.
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      Pembeli belum melunasi pembayaran melalui sandbox. Pastikan pembayaran sudah beres atau disepakati
                      sebelum menandai barang diambil/dikirim.
                    </p>
                  )}
                </div>
              )}

              {/* Panel Aksi Berdasarkan Status (Wireframe 62:1726) */}
              {selectedOrder.status_pesanan === 'diajukan' && (
                <form
                  onSubmit={handleSubmit(onAgreeSubmit)}
                  className="space-y-4 rounded-xl border border-border-strong bg-surface-page/50 p-4 sm:p-5"
                >
                  <div>
                    <h3 className="text-base font-semibold text-ink-primary">Sepakati pesanan ini</h3>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Isi metode serah terima, alamat titik temu, dan jadwal pengambilan agar pembeli dapat melanjutkan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                      label="Metode serah terima"
                      required
                      options={METODE_SERAH_OPTIONS}
                      error={errors.metode_serah?.message}
                      {...register('metode_serah')}
                    />

                    <Input
                      type="datetime-local"
                      label="Jadwal pengambilan / pengiriman"
                      required
                      error={errors.jadwal_pengambilan?.message}
                      {...register('jadwal_pengambilan')}
                    />
                  </div>

                  <Textarea
                    label="Alamat titik temu atau lokasi serah terima"
                    required
                    rows={2}
                    error={errors.titik_temu?.message}
                    placeholder="Contoh: Bank Sampah IKM Bahagia, Jl. Teluk Tiram Darat Gg. Bahagia No. 12"
                    {...register('titik_temu')}
                  />

                  <Textarea
                    label="Catatan tambahan untuk pembeli"
                    optional
                    rows={2}
                    error={errors.catatan?.message}
                    placeholder="Contoh: Barang sudah dikemas rapi, silakan hubungi saat tiba di gerbang."
                    {...register('catatan')}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button
                      type="button"
                      variant="danger-outline"
                      onClick={() => setCancelConfirmOpen(true)}
                    >
                      Batalkan Pesanan
                    </Button>
                    <Button type="submit" variant="primary" loading={isSubmitting}>
                      Sepakati Pesanan
                    </Button>
                  </div>
                </form>
              )}

              {selectedOrder.status_pesanan === 'disepakati' && (
                <div className="space-y-4 rounded-xl border border-border-default bg-surface-page/75 p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-ink-primary">Kesepakatan serah terima</h3>
                  <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-ink-muted">Metode serah</dt>
                      <dd className="mt-0.5 font-medium text-ink-primary">
                        {getMetodeLabel(selectedOrder.metode_serah)}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1 text-xs text-ink-muted">
                        <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                        <span>Jadwal</span>
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink-primary">
                        {formatTanggalWITA(selectedOrder.jadwal_pengambilan, { includeTime: true })}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                        <span>Titik temu</span>
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink-primary">{selectedOrder.titik_temu}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
                    {!selectedOrder.sudah_lunas ? (
                      <Button variant="danger-outline" onClick={() => setCancelConfirmOpen(true)}>
                        Batalkan Pesanan
                      </Button>
                    ) : (
                      <span />
                    )}
                    <Button variant="primary" onClick={() => setDispatchConfirmOpen(true)}>
                      <Truck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Tandai Diambil / Dikirim</span>
                    </Button>
                  </div>
                </div>
              )}

              {selectedOrder.status_pesanan === 'diambil_dikirim' && (
                <Alert tone="info" title="Menunggu konfirmasi pembeli">
                  Pesanan sudah ditandai diambil atau dikirim. Status akan otomatis menjadi Selesai setelah pembeli
                  mengonfirmasi penerimaan barang.
                </Alert>
              )}

              {selectedOrder.status_pesanan === 'selesai' && (
                <Alert tone="success" title="Transaksi selesai">
                  Pembeli telah mengonfirmasi penerimaan pesanan ini pada{' '}
                  {formatTanggalWITA(selectedOrder.diperbarui_pada, { includeTime: true })}.
                </Alert>
              )}

              {selectedOrder.status_pesanan === 'dibatalkan' && (
                <Alert tone="danger" title="Pesanan dibatalkan">
                  Pesanan ini telah dibatalkan dan stok produk sudah dikembalikan.
                </Alert>
              )}
            </Card>
          )}
        </div>
      )}

      {/* Dialog Tandai Diambil / Dikirim */}
      <ConfirmDialog
        open={dispatchConfirmOpen}
        onClose={() => setDispatchConfirmOpen(false)}
        onConfirm={handleDispatch}
        loading={actionLoading}
        title="Tandai pesanan sudah diambil atau dikirim"
        description="Pembeli akan menerima pemberitahuan untuk mengonfirmasi penerimaan barang setelah pesanan diserahkan."
        confirmLabel="Ya, Tandai Diambil / Dikirim"
      />

      {/* Dialog Batalkan Pesanan */}
      <ConfirmDialog
        open={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        onConfirm={handleCancel}
        loading={actionLoading}
        danger
        title="Batalkan pesanan masuk ini"
        description="Stok produk pada pesanan ini akan dikembalikan otomatis ke persediaan Anda dan pembeli akan diberi tahu."
        confirmLabel="Ya, Batalkan Pesanan"
      />

      <SpotlightTour
        tourKey="penjual_pesanan"
        steps={SELLER_ORDERS_TOUR_STEPS}
        open={tourOpen}
        ready={!ordersQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
