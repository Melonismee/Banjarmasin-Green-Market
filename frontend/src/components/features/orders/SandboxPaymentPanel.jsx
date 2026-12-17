'use client';

import { useState } from 'react';
import { CheckCircle2, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
import { isMockApiEnabled } from '@/lib/api-client';
import { METODE_PEMBAYARAN_OPTIONS, paymentService } from '@/services/payment.service';
import { STATUS_PEMBAYARAN_META, getStatusMeta } from '@/lib/constants';
import { formatRupiah, formatTanggalWITA } from '@/lib/format';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';

function getMethodLabel(code) {
  return METODE_PEMBAYARAN_OPTIONS.find((m) => m.value === code)?.label || code || '-';
}

export default function SandboxPaymentPanel({ order, isBuyer, onUpdated }) {
  const [selectedMethod, setSelectedMethod] = useState('qris');
  const [loadingAction, setLoadingAction] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const payments = order.pembayaran || [];
  const latestPayment = payments[0] || null;
  const pendingPayment = payments.find((p) => p.status_pembayaran === 'menunggu') || null;
  const successPayment = payments.find((p) => p.status_pembayaran === 'berhasil') || null;
  const canInitiate =
    isBuyer &&
    order.status_pesanan === 'disepakati' &&
    !successPayment &&
    !pendingPayment;

  const showSection =
    payments.length > 0 ||
    ['disepakati', 'diambil_dikirim', 'selesai'].includes(order.status_pesanan);

  if (!showSection) return null;

  const handleInitiate = async () => {
    setLoadingAction('initiate');
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await paymentService.initiatePayment(order.id_pesanan, {
        metode_pembayaran: selectedMethod,
      });
      setInfoMsg(res.message);
      await onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memulai pembayaran sandbox.');
    } finally {
      setLoadingAction('');
    }
  };

  const handleSimulateCallback = async (status) => {
    if (!pendingPayment) return;
    setLoadingAction(status);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await paymentService.simulateSandboxCallback(pendingPayment.id_pembayaran, {
        status_pembayaran: status,
      });
      setInfoMsg(res.message);
      await onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memperbarui status pembayaran sandbox.');
    } finally {
      setLoadingAction('');
    }
  };

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-ink" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink-primary">Pembayaran Sandbox</h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Simulasi pembayaran aman untuk uji coba UAS tanpa menarik dana nyata atau menyimpan data kartu.
          </p>
        </div>
        <Badge tone={getStatusMeta(STATUS_PEMBAYARAN_META, order.status_pembayaran_terakhir).tone} dot>
          {getStatusMeta(STATUS_PEMBAYARAN_META, order.status_pembayaran_terakhir).label}
        </Badge>
      </div>

      {errorMsg && <Alert tone="danger">{errorMsg}</Alert>}
      {infoMsg && <Alert tone="info">{infoMsg}</Alert>}

      {/* Status 1: Pembayaran sudah berhasil */}
      {successPayment && (
        <div className="rounded-xl border border-status-success-border bg-status-success-bg/70 p-4 text-sm text-status-success-text">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Pembayaran terkonfirmasi lunas</p>
              <p className="text-xs opacity-90">
                Referensi {successPayment.id_transaksi_gateway} · {getMethodLabel(successPayment.metode_pembayaran)} ·{' '}
                {formatRupiah(successPayment.jumlah_bayar)}
              </p>
              <p className="text-xs opacity-90">
                Dibayar pada {formatTanggalWITA(successPayment.dibayar_pada || successPayment.dibuat_pada, { includeTime: true })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Status 2: Ada percobaan pembayaran menunggu konfirmasi */}
      {pendingPayment && (
        <div className="space-y-3 rounded-xl border border-status-warning-border bg-status-warning-bg/60 p-4">
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-status-warning-text">Menunggu konfirmasi pembayaran sandbox</p>
            <p className="text-xs text-ink-secondary">
              Kode transaksi: <span className="font-medium text-ink-primary">{pendingPayment.id_transaksi_gateway}</span>{' '}
              · {getMethodLabel(pendingPayment.metode_pembayaran)} ·{' '}
              <span className="font-semibold tabular-nums text-ink-primary">
                {formatRupiah(pendingPayment.jumlah_bayar)}
              </span>
            </p>
          </div>

          {isBuyer && isMockApiEnabled() && (
            <div className="space-y-2 border-t border-status-warning-border/60 pt-3">
              <p className="text-xs font-medium text-ink-primary">
                Simulasi callback Payment Gateway (khusus mode demo):
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  loading={loadingAction === 'berhasil'}
                  disabled={Boolean(loadingAction)}
                  onClick={() => handleSimulateCallback('berhasil')}
                >
                  Simulasikan Berhasil
                </Button>
                <Button
                  size="sm"
                  variant="danger-outline"
                  loading={loadingAction === 'gagal'}
                  disabled={Boolean(loadingAction)}
                  onClick={() => handleSimulateCallback('gagal')}
                >
                  Simulasikan Gagal
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={loadingAction === 'kedaluwarsa'}
                  disabled={Boolean(loadingAction)}
                  onClick={() => handleSimulateCallback('kedaluwarsa')}
                >
                  Simulasikan Kedaluwarsa
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Status 3: Belum bayar / percobaan sebelumnya gagal atau kedaluwarsa -> pilih metode & mulai */}
      {canInitiate && (
        <div className="space-y-3.5 rounded-xl border border-border-default bg-surface-page/75 p-4">
          {latestPayment && ['gagal', 'kedaluwarsa'].includes(latestPayment.status_pembayaran) && (
            <Alert tone="warning">
              Percobaan pembayaran sebelumnya berstatus{' '}
              <strong>{getStatusMeta(STATUS_PEMBAYARAN_META, latestPayment.status_pembayaran).label}</strong>. Anda
              dapat membuat percobaan pembayaran baru di bawah ini.
            </Alert>
          )}

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-ink-primary">Pilih metode pembayaran sandbox</legend>
            <div className="space-y-2">
              {METODE_PEMBAYARAN_OPTIONS.map((opt) => {
                const checked = selectedMethod === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={[
                      'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 transition-colors',
                      checked
                        ? 'border-brand-primary bg-brand-primary-soft/50'
                        : 'border-border-default bg-surface hover:bg-surface-subtle/50',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="metode_pembayaran"
                      value={opt.value}
                      checked={checked}
                      onChange={() => setSelectedMethod(opt.value)}
                      className="mt-1 h-4 w-4 accent-brand-primary"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink-primary">{opt.label}</span>
                      <span className="block text-xs text-ink-secondary">{opt.helper}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            loading={loadingAction === 'initiate'}
            onClick={handleInitiate}
          >
            {latestPayment ? (
              <>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Coba Pembayaran Baru ({formatRupiah(order.total_harga)})</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Bayar Sekarang — {formatRupiah(order.total_harga)}</span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* Riwayat Percobaan Pembayaran */}
      {payments.length > 0 && (
        <div className="space-y-2 border-t border-border-default pt-4">
          <h3 className="text-xs font-semibold text-ink-secondary">Riwayat percobaan pembayaran</h3>
          <div className="divide-y divide-border-default rounded-xl border border-border-default px-3.5">
            {payments.map((pay) => {
              const pMeta = getStatusMeta(STATUS_PEMBAYARAN_META, pay.status_pembayaran);
              return (
                <div
                  key={pay.id_pembayaran}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink-primary">{getMethodLabel(pay.metode_pembayaran)}</p>
                    <p className="text-ink-muted">
                      {pay.id_transaksi_gateway} · {formatTanggalWITA(pay.dibuat_pada, { includeTime: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-ink-primary">
                      {formatRupiah(pay.jumlah_bayar)}
                    </span>
                    <Badge tone={pMeta.tone}>{pMeta.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
