'use client';

import { useState } from 'react';
import { ImagePlus, Star, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/format';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function compressToDataUrl(file, maxWidth = 900) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(String(reader.result || '/images/placeholder-product.svg'));
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve('/images/placeholder-product.svg');
    reader.readAsDataURL(file);
  });
}

export default function PhotoUploader({ fotos = [], primaryIndex = 0, onChange, error = '' }) {
  const [localError, setLocalError] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleFilesSelected = async (event) => {
    setLocalError('');
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;

    if (fotos.length + selected.length > MAX_FILES) {
      setLocalError(`Maksimal ${MAX_FILES} foto per produk.`);
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setLocalError('Format foto harus JPG, PNG, atau WebP.');
        return;
      }
      if (file.size > MAX_BYTES) {
        setLocalError('Ukuran tiap foto maksimal 5 MB.');
        return;
      }
    }

    setProcessing(true);
    try {
      const additions = await Promise.all(
        selected.map(async (file) => ({
          file,
          previewUrl: await compressToDataUrl(file),
          name: file.name,
        })),
      );
      onChange?.([...fotos, ...additions], primaryIndex);
    } finally {
      setProcessing(false);
    }
  };

  const handleRemove = (index) => {
    const next = fotos.filter((_, i) => i !== index);
    let nextPrimary = primaryIndex;
    if (index === primaryIndex) nextPrimary = 0;
    else if (index < primaryIndex) nextPrimary = primaryIndex - 1;
    onChange?.(next, Math.max(0, Math.min(nextPrimary, Math.max(0, next.length - 1))));
  };

  const handleSetPrimary = (index) => {
    onChange?.(fotos, index);
  };

  const shownError = error || localError;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="upload-foto-produk" className="text-sm font-medium text-ink-primary">
          Foto asli produk
          <span className="ml-0.5 text-status-danger-text" aria-hidden="true">
            *
          </span>
        </label>
        <span className="text-xs tabular-nums text-ink-muted">
          {fotos.length} / {MAX_FILES} foto
        </span>
      </div>

      <div className="flex flex-wrap items-start gap-3">
        {fotos.map((foto, index) => {
          const isPrimary = index === primaryIndex;
          const src = foto.previewUrl || resolveMediaUrl(foto.url_foto);
          return (
            <div
              key={foto.id_foto ?? `${foto.name || 'foto'}-${index}`}
              className={[
                'group relative h-24 w-28 overflow-hidden rounded-lg border bg-surface-subtle',
                isPrimary ? 'border-brand-primary ring-2 ring-brand-primary/25' : 'border-border-default',
              ].join(' ')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Foto produk ${index + 1}`} className="h-full w-full object-cover" />

              {isPrimary ? (
                <span className="absolute bottom-1 left-1 rounded bg-brand-primary px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Foto utama
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetPrimary(index)}
                  title="Jadikan foto utama"
                  className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-surface/90 px-1.5 py-0.5 text-[10px] font-medium text-ink-primary transition-colors hover:bg-surface"
                >
                  <Star className="h-2.5 w-2.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Utama</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Hapus foto ${index + 1}`}
                className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-md bg-surface/90 text-ink-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger-text"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          );
        })}

        {fotos.length < MAX_FILES && (
          <label
            htmlFor="upload-foto-produk"
            className="flex h-24 w-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface-subtle px-3 text-center text-xs font-medium text-ink-secondary transition-colors hover:border-brand-primary hover:bg-brand-primary-soft/40 hover:text-brand-ink"
          >
            <ImagePlus className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            <span>{processing ? 'Memproses...' : 'Unggah Foto Asli'}</span>
            <input
              id="upload-foto-produk"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={processing}
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>
        )}
      </div>

      <p className="text-xs text-ink-muted">
        Gunakan foto asli produk yang kamu jual (minimal 1 foto, format JPG/PNG/WebP maks. 5 MB). Foto otomatis dikompres agar cepat dimuat.
      </p>

      {shownError && (
        <p role="alert" className="text-xs text-status-danger-text">
          {shownError}
        </p>
      )}
    </div>
  );
}
