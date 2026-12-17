'use client';

import { Check } from 'lucide-react';
import { Alert } from '@/components/ui/Feedback';
import { formatTanggalWITA } from '@/lib/format';

const STEPS = [
  { key: 'diajukan', label: 'Diajukan', helper: 'Menunggu persetujuan penjual' },
  { key: 'disepakati', label: 'Disepakati', helper: 'Titik temu dan jadwal ditetapkan' },
  { key: 'diambil_dikirim', label: 'Diambil / Dikirim', helper: 'Pesanan diserahkan ke pembeli' },
  { key: 'selesai', label: 'Selesai', helper: 'Penerimaan dikonfirmasi' },
];

export default function OrderStepper({ status, createdAt, updatedAt }) {
  if (status === 'dibatalkan') {
    return (
      <Alert tone="danger" title="Pesanan dibatalkan">
        Pesanan ini telah dibatalkan pada {formatTanggalWITA(updatedAt || createdAt, { includeTime: true })}. Stok
        produk telah dikembalikan ke penjual.
      </Alert>
    );
  }

  const activeIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.key === status),
  );

  return (
    <div className="rounded-xl border border-border-default bg-surface p-4 sm:p-5">
      <ol aria-label="Tahapan status pesanan" className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {STEPS.map((step, index) => {
          const isCompleted = index < activeIndex || (index === activeIndex && status === 'selesai');
          const isCurrent = index === activeIndex && status !== 'selesai';

          return (
            <li key={step.key} className="flex items-start gap-3 sm:flex-col sm:gap-2">
              <div className="flex items-center gap-2 sm:w-full">
                <span
                  className={[
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums',
                    isCompleted
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : isCurrent
                        ? 'border-brand-primary bg-brand-primary-soft text-brand-ink'
                        : 'border-border-strong bg-surface-subtle text-ink-muted',
                  ].join(' ')}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" /> : index + 1}
                </span>
                {index < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={[
                      'hidden h-px flex-1 sm:block',
                      index < activeIndex ? 'bg-brand-primary' : 'bg-border-default',
                    ].join(' ')}
                  />
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={[
                    'text-sm font-semibold',
                    isCompleted || isCurrent ? 'text-ink-primary' : 'text-ink-muted',
                  ].join(' ')}
                >
                  {step.label}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">{step.helper}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
