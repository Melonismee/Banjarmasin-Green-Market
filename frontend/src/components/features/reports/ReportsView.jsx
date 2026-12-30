'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, Flag, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { reportService } from '@/services/report.service';
import { catalogService } from '@/services/catalog.service';
import { useAuth } from '@/components/providers/AppProviders';
import { JENIS_MASALAH_LAPORAN, STATUS_LAPORAN_META, getStatusMeta } from '@/lib/constants';
import { formatTanggalWITA } from '@/lib/format';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { REPORTS_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Modal from '@/components/ui/Modal';
import { Alert, EmptyState, Skeleton } from '@/components/ui/Feedback';

function getJenisLabel(val) {
  return JENIS_MASALAH_LAPORAN.find((j) => j.value === val)?.label || val || '-';
}

export default function ReportsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const produkParam = searchParams.get('produk') || '';
  const pesananParam = searchParams.get('pesanan') || '';
  const tourParam = searchParams.get('tour');

  const [modalOpen, setModalOpen] = useState(Boolean(produkParam));
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace('/laporan', { scroll: false });
  };
  const [selectedProdukId, setSelectedProdukId] = useState(produkParam);
  const [selectedPesananId, setSelectedPesananId] = useState(pesananParam);
  const [jenisMasalah, setJenisMasalah] = useState(JENIS_MASALAH_LAPORAN[0].value);
  const [deskripsi, setDeskripsi] = useState('');
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreview, setFotoPreview] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const isAdmin = user?.peran === 'admin';

  useEffect(() => {
    if (produkParam) {
      setSelectedProdukId(produkParam);
      setSelectedPesananId(pesananParam);
      setModalOpen(true);
    }
  }, [produkParam, pesananParam]);

  const reportsQuery = useQuery({
    queryKey: ['my-reports'],
    queryFn: () => reportService.getMyReports(),
    enabled: !isAdmin,
  });

  const productsQuery = useQuery({
    queryKey: ['catalog-products-for-report'],
    queryFn: () => catalogService.getProducts({ per_page: 50 }),
    enabled: modalOpen && !isAdmin,
  });

  const reports = reportsQuery.data?.data || [];
  const catalogProducts = productsQuery.data?.data || [];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setFormError('Format foto bukti harus JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Ukuran foto bukti maksimal 5 MB.');
      return;
    }

    setFormError('');
    setFotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setFotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setSelectedProdukId('');
    setSelectedPesananId('');
    setJenisMasalah(JENIS_MASALAH_LAPORAN[0].value);
    setDeskripsi('');
    setFotoFile(null);
    setFotoPreview('');
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setFormError('');
    if (produkParam || pesananParam) {
      router.replace('/laporan', { scroll: false });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!selectedProdukId) {
      setFormError('Pilih produk yang ingin dilaporkan terlebih dahulu.');
      return;
    }
    if (deskripsi.trim().length < 15) {
      setFormError('Tuliskan uraian ketidaksesuaian minimal 15 karakter agar mudah diperiksa admin.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await reportService.createReport({
        id_produk: Number(selectedProdukId),
        id_pesanan: selectedPesananId ? Number(selectedPesananId) : null,
        jenis_masalah: jenisMasalah,
        deskripsi,
        foto_bukti: fotoFile,
      });

      setFeedback({ tone: 'success', text: res.message });
      resetForm();
      setModalOpen(false);
      if (produkParam || pesananParam) {
        router.replace('/laporan', { scroll: false });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-reports'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-reports'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    } catch (err) {
      setFormError(err?.message || 'Gagal mengirim laporan ketidaksesuaian.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAdmin) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={Flag}
          title="Kelola laporan melalui Moderasi Admin"
          description="Akun admin menindaklanjuti seluruh laporan ketidaksesuaian pembeli pada halaman Verifikasi dan Moderasi."
          action={
            <Link
              href="/admin/moderasi?tab=laporan"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
            >
              Buka tab Laporan Admin
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary">Laporan Ketidaksesuaian</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Laporkan produk atau pesanan yang tidak sesuai deskripsi, foto, atau mutu agar segera ditindaklanjuti admin.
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
          <Button
            variant="primary"
            data-tour="report-create-btn"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Buat Laporan Baru</span>
          </Button>
        </div>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div data-tour="report-list">

      {reportsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="Belum ada laporan yang Anda kirim"
          description="Jika menemui produk atau pesanan yang tidak sesuai keterangan penjual, Anda dapat mengirim laporan beserta foto bukti di sini."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                resetForm();
                setModalOpen(true);
              }}
            >
              Buat Laporan Pertama
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => {
            const statusMeta = getStatusMeta(STATUS_LAPORAN_META, rep.status_laporan);
            return (
              <Card key={rep.id_laporan} padding="lg" className="space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-default pb-3">
                  <div>
                    <p className="text-sm font-semibold text-ink-primary">
                      {rep.produk?.nama_produk || `Produk #${rep.id_produk}`}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {rep.produk?.nama_usaha || 'Mitra Penjual'}
                      {rep.pesanan ? ` · Pesanan ${rep.pesanan.kode_pesanan}` : ''} ·{' '}
                      {formatTanggalWITA(rep.dibuat_pada, { includeTime: true })}
                    </p>
                  </div>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <div className="space-y-1.5 text-sm">
                  <p className="text-xs font-medium text-brand-ink">{getJenisLabel(rep.jenis_masalah)}</p>
                  <p className="leading-relaxed text-ink-primary">{rep.deskripsi}</p>
                  {rep.foto_bukti && (
                    <p className="text-xs text-ink-muted">Lampiran bukti: {rep.foto_bukti}</p>
                  )}
                </div>

                {rep.catatan_admin && (
                  <Alert tone={rep.status_laporan === 'ditolak' ? 'warning' : 'info'} title="Tanggapan admin">
                    {rep.catatan_admin}
                  </Alert>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Form Lapor Ketidaksesuaian (Wireframe 62:1509) */}
      </div>
      <Modal
        open={modalOpen}
        onClose={handleCloseModal}
        title="Laporkan ketidaksesuaian"
        description="Ceritakan masalah yang Anda temui secara jelas. Admin akan memeriksa laporan Anda."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <Alert tone="danger">{formError}</Alert>}

          <Select
            label="Produk yang dilaporkan"
            required
            value={selectedProdukId}
            onChange={(e) => setSelectedProdukId(e.target.value)}
            placeholder="Pilih produk dari katalog"
            options={catalogProducts.map((p) => ({
              value: String(p.id_produk),
              label: `${p.nama_produk} — ${p.penjual?.nama_usaha || ''}`,
            }))}
          />

          {selectedPesananId && (
            <div className="rounded-lg border border-border-default bg-surface-page px-3.5 py-2 text-xs text-ink-secondary">
              Terhubung dengan ID Pesanan <span className="font-semibold text-ink-primary">#{selectedPesananId}</span>
            </div>
          )}

          <Select
            label="Jenis masalah"
            required
            value={jenisMasalah}
            onChange={(e) => setJenisMasalah(e.target.value)}
            options={JENIS_MASALAH_LAPORAN}
          />

          <Textarea
            label="Uraian ketidaksesuaian"
            required
            rows={4}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Contoh: Kompos yang diterima masih berbau menyengat dan terdapat potongan plastik, berbeda dari keterangan bebas plastik."
            helperText="Minimal 15 karakter agar tim admin dapat memverifikasi laporan dengan tepat."
          />

          <div className="space-y-2">
            <label htmlFor="report-evidence" className="block text-sm font-medium text-ink-primary">
              Foto bukti <span className="font-normal text-ink-muted">(opsional, maks. 5 MB)</span>
            </label>
            <input
              ref={fileInputRef}
              id="report-evidence"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
            {fotoPreview ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border-default bg-surface-page p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={fotoPreview}
                    alt="Pratinjau foto bukti laporan"
                    className="h-14 w-16 shrink-0 rounded-lg border border-border-default object-cover"
                  />
                  <p className="truncate text-xs font-medium text-ink-primary">{fotoFile?.name}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFotoFile(null);
                    setFotoPreview('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Hapus</span>
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-page px-4 py-3 text-sm font-medium text-ink-secondary transition-colors hover:border-brand-primary hover:text-brand-ink"
              >
                <ImagePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Pilih foto bukti (JPG / PNG / WebP)</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={handleCloseModal} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Kirim Laporan
            </Button>
          </div>
        </form>
      </Modal>

      <SpotlightTour
        tourKey="laporan_ketidaksesuaian"
        steps={REPORTS_TOUR_STEPS}
        open={tourOpen}
        ready={!reportsQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
