'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Compass } from 'lucide-react';
import { productFormSchema } from '@/lib/validators/seller.schema';
import { catalogService } from '@/services/catalog.service';
import { productService } from '@/services/product.service';
import { useAuth } from '@/components/providers/AppProviders';
import { KECAMATAN_BANJARMASIN, SATUAN_PRODUK_OPTIONS } from '@/lib/constants';
import PhotoUploader from '@/components/features/seller/PhotoUploader';
import SpotlightTour from '@/components/ui/SpotlightTour';
import { PRODUCT_FORM_TOUR_STEPS } from '@/lib/tour-steps';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import { Alert, Skeleton } from '@/components/ui/Feedback';

export default function ProductForm({ mode = 'create', productId = null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const sellerProfile = user?.profil_penjual;
  const tourParam = searchParams.get('tour');

  const [fotos, setFotos] = useState([]);
  const [primaryIndex, setPrimaryIndex] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const [serverError, setServerError] = useState('');
  const [tourOpen, setTourOpen] = useState(Boolean(tourParam));

  useEffect(() => {
    if (tourParam) setTourOpen(true);
  }, [tourParam]);

  const handleCloseTour = () => {
    setTourOpen(false);
    if (tourParam) {
      router.replace(mode === 'edit' && productId ? `/penjual/produk/${productId}/edit` : '/penjual/produk/tambah', {
        scroll: false,
      });
    }
  };

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogService.getCategories(),
  });

  const existingProductQuery = useQuery({
    queryKey: ['seller-product', productId],
    queryFn: () => productService.getSellerProductById(productId),
    enabled: mode === 'edit' && Boolean(productId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    mode: 'onBlur',
    defaultValues: {
      nama_produk: '',
      id_kategori: '',
      harga: '',
      satuan: 'karung',
      stok: '',
      kondisi: '',
      mutu_produk: '',
      deskripsi: '',
      kecamatan: sellerProfile?.kecamatan || '',
      alamat_pengambilan: sellerProfile?.alamat || '',
      nomor_pendaftaran: '',
    },
  });

  useEffect(() => {
    if (mode === 'create' && sellerProfile) {
      reset((prev) => ({
        ...prev,
        kecamatan: prev.kecamatan || sellerProfile.kecamatan || '',
        alamat_pengambilan: prev.alamat_pengambilan || sellerProfile.alamat || '',
      }));
    }
  }, [mode, sellerProfile, reset]);

  useEffect(() => {
    const existing = existingProductQuery.data?.data;
    if (mode === 'edit' && existing) {
      reset({
        nama_produk: existing.nama_produk || '',
        id_kategori: String(existing.id_kategori || ''),
        harga: String(existing.harga ?? ''),
        satuan: existing.satuan || 'karung',
        stok: String(existing.stok ?? ''),
        kondisi: existing.kondisi || '',
        mutu_produk: existing.mutu_produk || '',
        deskripsi: existing.deskripsi || '',
        kecamatan: existing.kecamatan || '',
        alamat_pengambilan: existing.alamat_pengambilan || '',
        nomor_pendaftaran: existing.nomor_pendaftaran || '',
      });
      const existingFotos = existing.fotos || [];
      setFotos(existingFotos);
      const foundPrimary = existingFotos.findIndex((f) => f.foto_utama);
      setPrimaryIndex(foundPrimary >= 0 ? foundPrimary : 0);
    }
  }, [mode, existingProductQuery.data, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    setPhotoError('');

    if (fotos.length === 0) {
      setPhotoError('Unggah minimal 1 foto asli produk sebelum mengajukan.');
      return;
    }

    try {
      const payload = {
        ...values,
        fotos,
        foto_utama_index: primaryIndex,
      };

      if (mode === 'edit' && productId) {
        await productService.updateProduct(productId, payload);
      } else {
        await productService.createProduct(payload);
      }

      await queryClient.invalidateQueries({ queryKey: ['seller-products'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog-products'] });
      router.push('/penjual/produk?saved=1');
    } catch (err) {
      setServerError(err?.message || 'Gagal menyimpan data produk. Silakan periksa kembali isian Anda.');
    }
  };

  if (mode === 'edit' && existingProductQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-[520px] w-full rounded-xl" />
      </div>
    );
  }

  const existing = existingProductQuery.data?.data;
  const categories = (categoriesQuery.data?.data || []).map((c) => ({
    value: String(c.id_kategori),
    label: c.nama_kategori,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-primary sm:text-[26px]">
            {mode === 'edit' ? 'Edit produk' : 'Tambah produk'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Lengkapi informasi produk dengan jelas agar pembeli dapat menilai mutu, stok, dan lokasi pengambilan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
          >
            <Compass className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <span>Panduan isi formulir</span>
          </button>
          <Link
            href="/penjual/produk"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Kembali ke Produk Saya</span>
          </Link>
        </div>
      </div>

      {mode === 'edit' && existing?.catatan_verifikasi && (
        <Alert tone="warning" title="Catatan pemeriksaan dari admin">
          {existing.catatan_verifikasi}
        </Alert>
      )}

      {serverError && <Alert tone="danger">{serverError}</Alert>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Blok 1: Identitas dan foto produk (Figma 25:5181) */}
        <Card padding="lg" data-tour="prod-form-identity" className="space-y-5">
          <h2 className="border-b border-border-default pb-3 text-base font-semibold text-ink-primary">
            1. Identitas dan foto produk
          </h2>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-4">
              <Input
                label="Nama produk"
                placeholder="Contoh: Pupuk Kompos Organik Matang 10 kg"
                required
                error={errors.nama_produk?.message}
                {...register('nama_produk')}
              />

              <Select
                label="Jenis produk"
                placeholder="Pilih jenis produk"
                options={categories}
                required
                error={errors.id_kategori?.message}
                {...register('id_kategori')}
              />
            </div>

            <PhotoUploader
              fotos={fotos}
              primaryIndex={primaryIndex}
              onChange={(nextFotos, nextPrimary) => {
                setFotos(nextFotos);
                setPrimaryIndex(nextPrimary);
                if (nextFotos.length > 0) setPhotoError('');
              }}
              error={photoError}
            />
          </div>
        </Card>

        {/* Blok 2: Harga dan stok */}
        <Card padding="lg" data-tour="prod-form-pricing" className="space-y-5">
          <h2 className="border-b border-border-default pb-3 text-base font-semibold text-ink-primary">
            2. Harga dan stok
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Harga per satuan (Rp)"
              type="number"
              inputMode="numeric"
              min="0"
              step="500"
              placeholder="Contoh: 25000"
              required
              error={errors.harga?.message}
              {...register('harga')}
            />

            <Select
              label="Satuan"
              placeholder="Pilih satuan"
              options={SATUAN_PRODUK_OPTIONS}
              required
              error={errors.satuan?.message}
              {...register('satuan')}
            />

            <Input
              label="Volume / stok tersedia"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.5"
              placeholder="Contoh: 20"
              required
              error={errors.stok?.message}
              {...register('stok')}
            />
          </div>
        </Card>

        {/* Blok 3: Kondisi, mutu, dan lokasi */}
        <Card padding="lg" data-tour="prod-form-quality" className="space-y-5">
          <h2 className="border-b border-border-default pb-3 text-base font-semibold text-ink-primary">
            3. Kondisi, mutu, dan lokasi
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Kondisi produk"
              placeholder="Contoh: Kering remah, siap tabur"
              required
              error={errors.kondisi?.message}
              {...register('kondisi')}
            />

            <Input
              label="Nomor pendaftaran produk"
              placeholder="Masukkan nomor pendaftaran bila relevan"
              optional
              helperText="Opsional sesuai ketentuan pupuk organik terdaftar (Permentan 01/2019)."
              error={errors.nomor_pendaftaran?.message}
              {...register('nomor_pendaftaran')}
            />
          </div>

          <Textarea
            label="Informasi mutu"
            placeholder="Jelaskan karakteristik mutu: warna, bau, lama fermentasi, kebersihan dari plastik, atau cara pakai"
            rows={3}
            required
            error={errors.mutu_produk?.message}
            {...register('mutu_produk')}
          />

          <Textarea
            label="Deskripsi singkat tambahan"
            placeholder="Jelaskan kegunaan produk untuk tanaman, kebun, atau pakan ternak"
            rows={2}
            optional
            error={errors.deskripsi?.message}
            {...register('deskripsi')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Kecamatan"
              placeholder="Pilih kecamatan"
              options={KECAMATAN_BANJARMASIN}
              required
              error={errors.kecamatan?.message}
              {...register('kecamatan')}
            />

            <Input
              label="Alamat lokasi pengambilan"
              placeholder="Masukkan alamat tempat pengambilan barang"
              required
              error={errors.alamat_pengambilan?.message}
              {...register('alamat_pengambilan')}
            />
          </div>
        </Card>

        <div data-tour="prod-form-submit" className="flex flex-wrap items-center gap-4 pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSubmitting}
            loadingText="Menyimpan produk..."
          >
            {mode === 'edit' ? 'Simpan dan Ajukan Ulang' : 'Ajukan untuk diperiksa'}
          </Button>
          <Link
            href="/penjual/produk"
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            Batal
          </Link>
          <span className="text-xs text-ink-muted">
            Produk ditayangkan di katalog setelah diperiksa admin.
          </span>
        </div>
      </form>

      <SpotlightTour
        tourKey="penjual_tambah_produk"
        steps={PRODUCT_FORM_TOUR_STEPS}
        open={tourOpen}
        ready={!categoriesQuery.isLoading}
        onClose={handleCloseTour}
      />
    </div>
  );
}
