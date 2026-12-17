'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { reviewService } from '@/services/review.service';
import { formatTanggalWITA } from '@/lib/format';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { Alert } from '@/components/ui/Feedback';

const RATING_LABELS = {
  1: 'Sangat kurang',
  2: 'Kurang',
  3: 'Cukup baik',
  4: 'Baik',
  5: 'Sangat baik',
};

export default function ReviewModal({ open, onClose, item, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [komentar, setKomentar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isReadOnly = Boolean(item?.sudah_diulas && item?.ulasan);

  useEffect(() => {
    if (open) {
      setRating(item?.ulasan?.rating || 5);
      setKomentar(item?.ulasan?.komentar || '');
      setErrorMsg('');
    }
  }, [open, item]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!item || isReadOnly) return;

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await reviewService.submitReview(item.id_item, { rating, komentar });
      await onSubmitted?.(res.message);
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal menyimpan ulasan. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isReadOnly ? 'Ulasan Anda' : 'Beri ulasan produk'}
      description={item.nama_produk}
      maxWidth="max-w-md"
    >
      {isReadOnly ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1" aria-label={`Penilaian ${item.ulasan.rating} dari 5 bintang`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={[
                    'h-5 w-5',
                    star <= Number(item.ulasan.rating)
                      ? 'fill-status-warning-text text-status-warning-text'
                      : 'text-border-strong',
                  ].join(' ')}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ))}
              <span className="ml-2 text-sm font-medium text-ink-primary">
                {RATING_LABELS[item.ulasan.rating] || `${item.ulasan.rating}/5`}
              </span>
            </div>
            <span className="text-xs text-ink-muted">{formatTanggalWITA(item.ulasan.dibuat_pada)}</span>
          </div>

          <div className="rounded-xl border border-border-default bg-surface-page p-3.5 text-sm leading-relaxed text-ink-primary">
            {item.ulasan.komentar || 'Tidak ada komentar tertulis.'}
          </div>

          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && <Alert tone="danger">{errorMsg}</Alert>}

          <div>
            <p className="text-sm font-medium text-ink-primary">
              Penilaian mutu dan pelayanan <span className="text-status-danger-text">*</span>
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} bintang — ${RATING_LABELS[star]}`}
                    aria-pressed={rating === star}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-default bg-surface transition-colors hover:bg-surface-subtle"
                  >
                    <Star
                      className={[
                        'h-5 w-5',
                        active ? 'fill-status-warning-text text-status-warning-text' : 'text-border-strong',
                      ].join(' ')}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs font-medium text-brand-ink">
              {rating} dari 5 — {RATING_LABELS[rating]}
            </p>
          </div>

          <Textarea
            label="Komentar ulasan"
            optional
            rows={3}
            value={komentar}
            onChange={(e) => setKomentar(e.target.value)}
            placeholder="Ceritakan mutu kompos/pupuk, kesesuaian jumlah, atau kemudahan pengambilan di titik temu."
          />

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Kirim Ulasan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
