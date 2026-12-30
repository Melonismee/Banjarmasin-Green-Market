'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Compass, FileText, Search } from 'lucide-react';
import { adminService } from '@/services/admin.service';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { ADMIN_MODERATION_TOUR_STEPS } from '@/lib/tour-steps';
import {
  JENIS_MASALAH_LAPORAN,
  JENIS_USAHA_OPTIONS,
  STATUS_LAPORAN_META,
  STATUS_TAYANG_META,
  STATUS_VERIFIKASI_META,
  getStatusMeta,
} from '@/lib/constants';
import { formatAngka, formatRupiah, formatTanggalWITA, resolveMediaUrl } from '@/lib/format';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { Alert, EmptyState, Skeleton, Tabs } from '@/components/ui/Feedback';

function getJenisUsahaLabel(val) {
  return JENIS_USAHA_OPTIONS.find((o) => o.value === val)?.label || val || '-';
}

function getJenisMasalahLabel(val) {
  return JENIS_MASALAH_LAPORAN.find((o) => o.value === val)?.label || val || '-';
}

export default function AdminModerationView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const tabParam = searchParams.get('tab');
  const activeTab = ['penjual', 'produk', 'laporan'].includes(tabParam) ? tabParam : 'penjual';
  const tourParam = searchParams.get('tour');

  const [searchInput, setSearchInput] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [showAllStatus, setShowAllStatus] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [submittingAction, setSubmittingAction] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace(`/admin/moderasi?tab=${activeTab}`, { scroll: false });
  };

  const verifsQuery = useQuery({
    queryKey: ['admin-verifications', { status: showAllStatus ? 'semua' : 'menunggu', q: appliedQ }],
    queryFn: () => adminService.getVerifications({ status: showAllStatus ? 'semua' : 'menunggu', q: appliedQ }),
  });

  const productsQuery = useQuery({
    queryKey: ['admin-products', { status: showAllStatus ? 'semua' : 'menunggu_verifikasi', q: appliedQ }],
    queryFn: () => adminService.getProducts({ status: showAllStatus ? 'semua' : 'menunggu_verifikasi', q: appliedQ }),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', { status: showAllStatus ? 'semua' : 'terbuka', q: appliedQ }],
    queryFn: () => adminService.getReports({ status: showAllStatus ? 'semua' : 'terbuka', q: appliedQ }),
  });

  const verifs = verifsQuery.data?.data || [];
  const products = productsQuery.data?.data || [];
  const reports = reportsQuery.data?.data || [];

  const currentList = activeTab === 'penjual' ? verifs : activeTab === 'produk' ? products : reports;
  const getItemId = (item) =>
    activeTab === 'penjual' ? item.id_verifikasi : activeTab === 'produk' ? item.id_produk : item.id_laporan;

  const selectedItem =
    currentList.find((item) => Number(getItemId(item)) === Number(selectedId)) || currentList[0] || null;

  useEffect(() => {
    setNoteInput('');
    setFeedback(null);
  }, [activeTab, selectedId]);

  const handleTabChange = (nextTab) => {
    setSelectedId(null);
    setSearchInput('');
    setAppliedQ('');
    setFeedback(null);
    router.replace(`/admin/moderasi?tab=${nextTab}`, { scroll: false });
  };

  const invalidateAllAdmin = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-verifications'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog-products'] }),
    ]);
  };

  const handleSellerDecision = async (keputusan) => {
    if (!selectedItem) return;
    setFeedback(null);
    setSubmittingAction(keputusan);
    try {
      const res = await adminService.decideVerification(selectedItem.id_verifikasi, {
        keputusan,
        catatan: noteInput,
      });
      setNoteInput('');
      setFeedback({ tone: 'success', text: res.message });
      await invalidateAllAdmin();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal menyimpan keputusan verifikasi.' });
    } finally {
      setSubmittingAction('');
    }
  };

  const handleProductDecision = async (keputusan) => {
    if (!selectedItem) return;
    setFeedback(null);
    setSubmittingAction(keputusan);
    try {
      const res = await adminService.moderateProduct(selectedItem.id_produk, {
        keputusan,
        catatan_verifikasi: noteInput,
      });
      setNoteInput('');
      setFeedback({ tone: 'success', text: res.message });
      await invalidateAllAdmin();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal menyimpan hasil pemeriksaan produk.' });
    } finally {
      setSubmittingAction('');
    }
  };

  const handleReportDecision = async (status_laporan) => {
    if (!selectedItem) return;
    setFeedback(null);
    setSubmittingAction(status_laporan);
    try {
      const res = await adminService.updateReport(selectedItem.id_laporan, {
        status_laporan,
        catatan_admin: noteInput,
      });
      setNoteInput('');
      setFeedback({ tone: 'success', text: res.message });
      await invalidateAllAdmin();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal memperbarui status laporan.' });
    } finally {
      setSubmittingAction('');
    }
  };

  const isLoading =
    (activeTab === 'penjual' && verifsQuery.isLoading) ||
    (activeTab === 'produk' && productsQuery.isLoading) ||
    (activeTab === 'laporan' && reportsQuery.isLoading);

  const searchPlaceholder =
    activeTab === 'penjual'
      ? 'Cari nama mitra atau kecamatan'
      : activeTab === 'produk'
        ? 'Cari nama produk atau penjual'
        : 'Cari nomor laporan, produk, atau pelapor';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">Verifikasi dan moderasi</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Periksa pengajuan identitas penjual, kelayakan tayang produk, dan tindak lanjuti laporan ketidaksesuaian dari pembeli.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
          <span>Panduan moderasi</span>
        </button>
      </div>

      {/* 3 Tab Moderasi sesuai Figma 25:5344 & 61:1208 */}
      <div data-tour="admin-mod-tabs">
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          items={[
            { key: 'penjual', label: 'Penjual', count: verifs.length },
            { key: 'produk', label: 'Produk', count: products.length },
            { key: 'laporan', label: 'Laporan', count: reports.length },
          ]}
        />
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {/* Bar pencarian & toggle antrean */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <search className="flex-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedQ(searchInput.trim());
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <label htmlFor="admin-mod-search" className="sr-only">
                {searchPlaceholder}
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="admin-mod-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2.5 pr-4 pl-10 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-primary"
              />
            </div>
            <Button type="submit" variant="primary" className="min-w-20">
              Cari
            </Button>
          </form>
        </search>

        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border-default bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary">
          <input
            type="checkbox"
            checked={showAllStatus}
            onChange={(e) => setShowAllStatus(e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          <span>Tampilkan juga riwayat selesai</span>
        </label>
      </div>

      {/* Master-detail split pane */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : currentList.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Antrean bersih"
          description={
            showAllStatus
              ? 'Tidak ada data yang cocok dengan kata kunci pencarian Anda.'
              : 'Seluruh pengajuan pada tab ini sudah selesai diperiksa.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* Daftar antrean kiri (FIFO) */}
          <div data-tour="admin-mod-queue" className="space-y-2.5">
            <p className="text-xs font-medium text-ink-secondary">
              {showAllStatus ? 'Semua data' : 'Menunggu pemeriksaan'} ({currentList.length})
            </p>
            <ul className="space-y-2">
              {currentList.map((item) => {
                const id = getItemId(item);
                const isSelected = selectedItem && Number(getItemId(selectedItem)) === Number(id);

                const title =
                  activeTab === 'penjual'
                    ? item.profil_penjual?.nama_usaha || 'Mitra Penjual'
                    : activeTab === 'produk'
                      ? item.nama_produk
                      : `${item.kode_laporan} · ${item.produk?.nama_produk || 'Produk'}`;

                const dateText =
                  activeTab === 'penjual'
                    ? `Diajukan ${formatTanggalWITA(item.diajukan_pada)}`
                    : `Diterima ${formatTanggalWITA(item.dibuat_pada)}`;

                const statusMeta =
                  activeTab === 'penjual'
                    ? getStatusMeta(STATUS_VERIFIKASI_META, item.status)
                    : activeTab === 'produk'
                      ? getStatusMeta(STATUS_TAYANG_META, item.status_tayang)
                      : getStatusMeta(STATUS_LAPORAN_META, item.status_laporan);

                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(id)}
                      className={[
                        'w-full rounded-xl border p-4 text-left transition-colors',
                        isSelected
                          ? 'border-brand-primary bg-brand-primary-soft/50'
                          : 'border-border-default bg-surface hover:border-border-strong hover:bg-surface-subtle/60',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-sm font-medium text-ink-primary">{title}</p>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-muted">{dateText}</p>
                      <p className="mt-2 text-xs font-medium text-brand-ink">
                        {isSelected ? 'Sedang diperiksa' : 'Lihat detail'}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Panel detail & keputusan kanan */}
          {selectedItem && (
            <Card padding="lg" subtle data-tour="admin-mod-detail" className="space-y-5">
              {activeTab === 'penjual' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-4">
                    <h2 className="text-lg font-semibold text-ink-primary">Periksa penjual</h2>
                    <Badge tone={getStatusMeta(STATUS_VERIFIKASI_META, selectedItem.status).tone} dot>
                      {getStatusMeta(STATUS_VERIFIKASI_META, selectedItem.status).label}
                    </Badge>
                  </div>

                  <dl className="divide-y divide-border-default text-sm">
                    <DetailRow label="Nama mitra" value={selectedItem.profil_penjual?.nama_usaha || '-'} />
                    <DetailRow label="Jenis mitra" value={getJenisUsahaLabel(selectedItem.profil_penjual?.jenis_usaha)} />
                    <DetailRow label="Pengurus / Akun" value={`${selectedItem.pemilik?.nama || '-'} (${selectedItem.pemilik?.email || '-'})`} />
                    <DetailRow
                      label="Alamat"
                      value={`${selectedItem.profil_penjual?.alamat || '-'} · ${selectedItem.profil_penjual?.kecamatan || '-'}`}
                    />
                    <DetailRow
                      label="Dokumen identitas"
                      value={
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-surface px-2.5 py-1 text-xs">
                          <FileText className="h-3.5 w-3.5 text-brand-primary" strokeWidth={1.5} aria-hidden="true" />
                          <span>{selectedItem.dokumen_identitas?.split('/').pop() || 'dokumen-identitas'}</span>
                        </span>
                      }
                    />
                  </dl>

                  {selectedItem.status === 'menunggu' ? (
                    <div className="space-y-4 border-t border-border-default pt-4">
                      <Textarea
                        label="Catatan / alasan penolakan"
                        placeholder="Tuliskan catatan pemeriksaan atau data yang perlu diperbaiki jika menolak"
                        rows={3}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-3">
                        <Button
                          variant="primary"
                          loading={submittingAction === 'disetujui'}
                          disabled={Boolean(submittingAction)}
                          onClick={() => handleSellerDecision('disetujui')}
                        >
                          Setujui Penjual
                        </Button>
                        <Button
                          variant="dangerOutline"
                          loading={submittingAction === 'ditolak'}
                          disabled={Boolean(submittingAction)}
                          onClick={() => handleSellerDecision('ditolak')}
                        >
                          Tolak Pengajuan
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Alert tone="info">
                      Pengajuan ini sudah diputuskan pada {formatTanggalWITA(selectedItem.diputuskan_pada, { includeTime: true })}.
                      {selectedItem.catatan ? ` Catatan: ${selectedItem.catatan}` : ''}
                    </Alert>
                  )}
                </>
              )}

              {activeTab === 'produk' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-4">
                    <h2 className="text-lg font-semibold text-ink-primary">Periksa produk</h2>
                    <Badge tone={getStatusMeta(STATUS_TAYANG_META, selectedItem.status_tayang).tone} dot>
                      {getStatusMeta(STATUS_TAYANG_META, selectedItem.status_tayang).label}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(selectedItem.foto_utama)}
                      alt={selectedItem.nama_produk}
                      className="h-36 w-full shrink-0 rounded-xl border border-border-default object-cover sm:w-48"
                    />
                    <div className="space-y-1.5 text-sm">
                      <p className="text-base font-semibold text-ink-primary">{selectedItem.nama_produk}</p>
                      <p className="text-xs text-ink-secondary">
                        {selectedItem.penjual?.nama_usaha || '-'} · {selectedItem.kategori?.nama_kategori || '-'}
                      </p>
                      <p className="font-semibold tabular-nums text-ink-primary">
                        {formatRupiah(selectedItem.harga)} / {selectedItem.satuan} · Stok {formatAngka(selectedItem.stok)}{' '}
                        {selectedItem.satuan}
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-border-default text-sm">
                    <DetailRow label="Kondisi" value={selectedItem.kondisi || '-'} />
                    <DetailRow label="Informasi mutu" value={selectedItem.mutu_produk || '-'} />
                    <DetailRow
                      label="Lokasi"
                      value={`${selectedItem.alamat_pengambilan || '-'} (${selectedItem.kecamatan || '-'})`}
                    />
                    {selectedItem.nomor_pendaftaran && (
                      <DetailRow label="Nomor pendaftaran" value={selectedItem.nomor_pendaftaran} />
                    )}
                  </dl>

                  <div className="space-y-4 border-t border-border-default pt-4">
                    <Textarea
                      label="Catatan pemeriksaan produk"
                      placeholder="Tuliskan bagian yang perlu diperbaiki penjual jika meminta perbaikan atau menolak"
                      rows={3}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="primary"
                        loading={submittingAction === 'tayang'}
                        disabled={Boolean(submittingAction)}
                        onClick={() => handleProductDecision('tayang')}
                      >
                        Setujui dan Tayangkan
                      </Button>
                      <Button
                        variant="secondary"
                        loading={submittingAction === 'perlu_perbaikan'}
                        disabled={Boolean(submittingAction)}
                        onClick={() => handleProductDecision('perlu_perbaikan')}
                      >
                        Minta Perbaikan
                      </Button>
                      <Button
                        variant="dangerOutline"
                        loading={submittingAction === 'ditolak'}
                        disabled={Boolean(submittingAction)}
                        onClick={() => handleProductDecision('ditolak')}
                      >
                        Tolak Produk
                      </Button>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'laporan' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-4">
                    <h2 className="text-lg font-semibold text-ink-primary">
                      Tinjau laporan · {selectedItem.kode_laporan}
                    </h2>
                    <Badge tone={getStatusMeta(STATUS_LAPORAN_META, selectedItem.status_laporan).tone} dot>
                      {getStatusMeta(STATUS_LAPORAN_META, selectedItem.status_laporan).label}
                    </Badge>
                  </div>

                  <dl className="divide-y divide-border-default text-sm">
                    <DetailRow label="Pelapor" value={`${selectedItem.pelapor?.nama || '-'} (${selectedItem.pelapor?.email || '-'})`} />
                    <DetailRow label="Produk dilaporkan" value={selectedItem.produk?.nama_produk || '-'} />
                    <DetailRow
                      label="Pesanan terkait"
                      value={selectedItem.pesanan?.kode_pesanan || 'Tanpa pesanan terkait'}
                    />
                    <DetailRow label="Jenis masalah" value={getJenisMasalahLabel(selectedItem.jenis_masalah)} />
                    <DetailRow label="Uraian pembeli" value={selectedItem.deskripsi || '-'} />
                  </dl>

                  {selectedItem.catatan_admin && (
                    <Alert tone="info" title="Catatan penanganan sebelumnya">
                      {selectedItem.catatan_admin}
                    </Alert>
                  )}

                  {['baru', 'diproses'].includes(selectedItem.status_laporan) && (
                    <div className="space-y-4 border-t border-border-default pt-4">
                      <Textarea
                        label="Catatan hasil pemeriksaan & tindak lanjut"
                        placeholder="Tuliskan langkah pemeriksaan atau penyelesaian yang disampaikan ke pelapor"
                        rows={3}
                        required
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-3">
                        {selectedItem.status_laporan === 'baru' && (
                          <Button
                            variant="secondary"
                            loading={submittingAction === 'diproses'}
                            disabled={Boolean(submittingAction)}
                            onClick={() => handleReportDecision('diproses')}
                          >
                            Tandai Ditindaklanjuti
                          </Button>
                        )}
                        <Button
                          variant="primary"
                          loading={submittingAction === 'selesai'}
                          disabled={Boolean(submittingAction)}
                          onClick={() => handleReportDecision('selesai')}
                        >
                          Selesaikan Laporan
                        </Button>
                        <Button
                          variant="dangerOutline"
                          loading={submittingAction === 'ditolak'}
                          disabled={Boolean(submittingAction)}
                          onClick={() => handleReportDecision('ditolak')}
                        >
                          Tolak Laporan
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </Card>
          )}
        </div>
      )}

      <SpotlightTour
        tourKey="admin_moderasi"
        steps={ADMIN_MODERATION_TOUR_STEPS}
        open={tourOpen}
        ready={!isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="font-medium text-ink-primary">{value}</dd>
    </div>
  );
}
