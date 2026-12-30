'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Clock, Compass, FileText, ShieldCheck, Upload, XCircle } from 'lucide-react';
import { sellerVerificationSchema } from '@/lib/validators/seller.schema';
import { sellerService } from '@/services/seller.service';
import { useAuth } from '@/components/providers/AppProviders';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { SELLER_VERIFICATION_TOUR_STEPS } from '@/lib/tour-steps';
import {
  DEFAULT_MAP_CENTER,
  JENIS_USAHA_OPTIONS,
  KECAMATAN_BANJARMASIN,
  STATUS_VERIFIKASI_META,
  getStatusMeta,
} from '@/lib/constants';
import { formatTanggalWITA } from '@/lib/format';
import { LeafletMapPicker } from '@/components/map';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import { Alert, Skeleton } from '@/components/ui/Feedback';

const MAX_DOC_BYTES = 5 * 1024 * 1024;
const ALLOWED_DOC_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

export default function SellerVerificationView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const tourParam = searchParams.get('tour');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) router.replace('/penjual/verifikasi', { scroll: false });
  };
  const [coords, setCoords] = useState({
    latitude: DEFAULT_MAP_CENTER.lat,
    longitude: DEFAULT_MAP_CENTER.lng,
  });
  const [docFile, setDocFile] = useState(null);
  const [docError, setDocError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const verifQuery = useQuery({
    queryKey: ['seller-verification'],
    queryFn: () => sellerService.getVerification(),
  });

  const data = verifQuery.data?.data;
  const status = data?.status_verifikasi || 'belum_diajukan';
  const profil = data?.profil_penjual;
  const latestSubmission = data?.pengajuan_terakhir;
  const history = data?.riwayat_verifikasi || [];
  const isLocked = status === 'menunggu' || status === 'terverifikasi';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(sellerVerificationSchema),
    mode: 'onBlur',
    defaultValues: {
      nama_usaha: '',
      jenis_usaha: 'bank_sampah',
      kecamatan: '',
      alamat: '',
      deskripsi_usaha: '',
    },
  });

  useEffect(() => {
    if (profil) {
      reset({
        nama_usaha: profil.nama_usaha || '',
        jenis_usaha: profil.jenis_usaha || 'bank_sampah',
        kecamatan: profil.kecamatan || '',
        alamat: profil.alamat || '',
        deskripsi_usaha: profil.deskripsi_usaha || '',
      });
      if (profil.latitude && profil.longitude) {
        setCoords({ latitude: Number(profil.latitude), longitude: Number(profil.longitude) });
      }
    }
  }, [profil, reset]);

  const handleFileChange = (event) => {
    setDocError('');
    const file = event.target.files?.[0];
    if (!file) {
      setDocFile(null);
      return;
    }
    if (!ALLOWED_DOC_TYPES.includes(file.type)) {
      setDocError('Format dokumen harus JPG, PNG, atau PDF.');
      setDocFile(null);
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setDocError('Ukuran dokumen maksimal 5 MB.');
      setDocFile(null);
      return;
    }
    setDocFile(file);
  };

  const onSubmit = async (values) => {
    setFeedback(null);
    setDocError('');

    if (!docFile) {
      setDocError('Unggah berkas dokumen identitas mitra (JPG, PNG, atau PDF) terlebih dahulu.');
      return;
    }

    try {
      const res = await sellerService.submitVerification({
        ...values,
        latitude: coords.latitude,
        longitude: coords.longitude,
        dokumen_identitas: docFile,
        dokumen_nama: docFile.name,
      });

      setDocFile(null);
      setFeedback({ tone: 'success', text: res.message });
      await queryClient.invalidateQueries({ queryKey: ['seller-verification'] });
      await refreshUser();
    } catch (err) {
      setFeedback({ tone: 'danger', text: err?.message || 'Gagal mengirim pengajuan verifikasi.' });
    }
  };

  if (verifQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_0.95fr]">
          <Skeleton className="h-[520px] w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const statusMeta = getStatusMeta(STATUS_VERIFIKASI_META, status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">
            Pendaftaran dan verifikasi penjual
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Lengkapi identitas bank sampah, KSM, atau UMKM pengolah limbah organik di Kota Banjarmasin untuk mulai menjual produk.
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

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.4fr_0.95fr]">
        {/* Kolom kiri: Formulir Identitas Mitra (Figma 25:5033) */}
        <Card padding="lg" className="space-y-6" data-tour="verif-identity">
          <div className="border-b border-border-default pb-4">
            <h2 className="text-lg font-semibold text-ink-primary">Identitas mitra</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Informasi ini digunakan untuk menampilkan lencana Penjual Terverifikasi dan titik pengambilan di katalog.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <Input
              label="Nama mitra"
              placeholder="Masukkan nama bank sampah / KSM / UMKM"
              disabled={isLocked}
              required
              error={errors.nama_usaha?.message}
              {...register('nama_usaha')}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Jenis mitra"
                placeholder="Pilih jenis mitra"
                options={JENIS_USAHA_OPTIONS}
                disabled={isLocked}
                required
                error={errors.jenis_usaha?.message}
                {...register('jenis_usaha')}
              />

              <Select
                label="Kecamatan"
                placeholder="Pilih kecamatan"
                options={KECAMATAN_BANJARMASIN}
                disabled={isLocked}
                required
                error={errors.kecamatan?.message}
                {...register('kecamatan')}
              />
            </div>

            <Textarea
              label="Alamat lengkap mitra"
              placeholder="Masukkan alamat lengkap lokasi usaha atau titik pengambilan produk"
              rows={3}
              disabled={isLocked}
              required
              error={errors.alamat?.message}
              {...register('alamat')}
            />

            <Textarea
              label="Deskripsi singkat kegiatan usaha"
              placeholder="Contoh: Mengolah sampah organik warga kelurahan menjadi kompos matang dan pupuk cair"
              rows={2}
              disabled={isLocked}
              optional
              error={errors.deskripsi_usaha?.message}
              {...register('deskripsi_usaha')}
            />

            <div className="space-y-2" data-tour="verif-map">
              <p className="text-sm font-medium text-ink-primary">Titik lokasi pengambilan pada peta</p>
              <LeafletMapPicker
                latitude={coords.latitude}
                longitude={coords.longitude}
                onChange={(next) => {
                  if (!isLocked) setCoords(next);
                }}
                heightClass="h-60"
              />
            </div>

            {/* Unggah Dokumen Identitas Mitra */}
            <div className="space-y-2" data-tour="verif-doc">
              <label htmlFor="dokumen-identitas" className="block text-sm font-medium text-ink-primary">
                Dokumen identitas mitra
                <span className="ml-0.5 text-status-danger-text" aria-hidden="true">
                  *
                </span>
              </label>

              <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-default bg-surface text-ink-secondary">
                    <FileText className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-primary">
                      {docFile
                        ? docFile.name
                        : latestSubmission?.dokumen_identitas
                          ? latestSubmission.dokumen_identitas.split('/').pop()
                          : 'Belum ada dokumen dipilih'}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Surat keterangan bank sampah/KSM, SKU, atau KTP pengurus (JPG/PNG/PDF, maks. 5 MB). Disimpan privat sesuai UU PDP.
                    </p>
                  </div>
                </div>

                {!isLocked && (
                  <label
                    htmlFor="dokumen-identitas"
                    className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-page"
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Pilih Dokumen</span>
                    <input
                      id="dokumen-identitas"
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {docError && (
                <p role="alert" className="text-xs text-status-danger-text">
                  {docError}
                </p>
              )}
            </div>

            {!isLocked && (
              <div className="pt-2">
                <Button type="submit" variant="primary" loading={isSubmitting} loadingText="Mengirim pengajuan...">
                  {status === 'ditolak' ? 'Kirim Ulang Pengajuan Verifikasi' : 'Ajukan Verifikasi'}
                </Button>
              </div>
            )}
          </form>
        </Card>

        {/* Kolom kanan: Panel Status Verifikasi (4 state sesuai Figma 49:578) */}
        <aside className="space-y-4 lg:sticky lg:top-24" data-tour="verif-status">
          <Card padding="lg" subtle className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink-primary">Status verifikasi</h2>
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
            </div>

            {status === 'belum_diajukan' && (
              <p className="text-sm leading-relaxed text-ink-secondary">
                Lengkapi identitas mitra, tandai titik lokasi pengambilan di peta, dan unggah dokumen identitas untuk mulai menjual produk di Banjarmasin Green Market.
              </p>
            )}

            {status === 'menunggu' && (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 text-sm text-ink-secondary">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text" strokeWidth={1.75} aria-hidden="true" />
                  <p className="leading-relaxed">
                    Pengajuan Anda sedang diperiksa oleh admin pengelola. Anda akan menerima notifikasi begitu keputusan keluar.
                  </p>
                </div>
                {latestSubmission && (
                  <p className="text-xs text-ink-muted">
                    Diajukan pada {formatTanggalWITA(latestSubmission.diajukan_pada, { includeTime: true })}
                  </p>
                )}
              </div>
            )}

            {status === 'ditolak' && (
              <div className="space-y-3">
                <Alert tone="danger" title="Pengajuan sebelumnya ditolak">
                  {latestSubmission?.catatan || 'Data atau dokumen belum memenuhi ketentuan. Silakan perbaiki lalu ajukan ulang.'}
                </Alert>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Perbarui data identitas atau unggah dokumen yang lebih jelas di formulir sebelah kiri, lalu kirim ulang pengajuan.
                </p>
              </div>
            )}

            {status === 'terverifikasi' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 text-sm text-brand-ink">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <p className="leading-relaxed">
                    Akun penjual Anda sudah terverifikasi. Lencana <strong>Terverifikasi</strong> tampil pada setiap produk Anda di katalog.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Link
                    href="/penjual/produk"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-primary-hover"
                  >
                    <span>Kelola Produk Saya</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/penjual/produk/tambah"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary hover:bg-surface-page"
                  >
                    Tambah Produk Baru
                  </Link>
                </div>
              </div>
            )}
          </Card>

          {history.length > 0 && (
            <Card padding="md" className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-primary">Riwayat pengajuan</h3>
              <ul className="space-y-2.5 text-xs">
                {history.map((item) => {
                  const meta = getStatusMeta(STATUS_VERIFIKASI_META, item.status);
                  return (
                    <li
                      key={item.id_verifikasi}
                      className="rounded-lg border border-border-default bg-surface-page p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-primary">
                          {item.status === 'disetujui' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-brand-primary" strokeWidth={1.75} aria-hidden="true" />
                          ) : item.status === 'ditolak' ? (
                            <XCircle className="h-3.5 w-3.5 text-status-danger-text" strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-status-warning-text" strokeWidth={1.75} aria-hidden="true" />
                          )}
                          <span>Pengajuan #{item.id_verifikasi}</span>
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-ink-muted">
                        Diajukan {formatTanggalWITA(item.diajukan_pada)}
                      </p>
                      {item.catatan && (
                        <p className="mt-1.5 text-ink-secondary">Catatan: {item.catatan}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </aside>
      </div>
      <SpotlightTour
        tourKey="penjual_verifikasi"
        steps={SELLER_VERIFICATION_TOUR_STEPS}
        open={tourOpen}
        ready={!verifQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
