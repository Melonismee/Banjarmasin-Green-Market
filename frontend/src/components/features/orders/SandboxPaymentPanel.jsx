'use client';

<<<<<<< HEAD
import { useState } from 'react';
import { CheckCircle2, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
=======
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { isMockApiEnabled } from '@/lib/api-client';
>>>>>>> 00c2684 (feat(be,fe): integrate Midtrans Snap sandbox with status sync and SHA-512 webhook verification (CR-06))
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

function getCacheKey(gatewayId) {
  return `bgm_payment_meta_${gatewayId}`;
}

function saveGatewayMeta(payment) {
  if (typeof window === 'undefined' || !payment?.id_transaksi_gateway) return;
  try {
    const payload = {
      payment_url: payment.payment_url || '',
      snap_token: payment.snap_token || '',
      mode: payment.mode || '',
      verification: payment.verification || null,
    };
    window.sessionStorage.setItem(getCacheKey(payment.id_transaksi_gateway), JSON.stringify(payload));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

function loadGatewayMeta(gatewayId) {
  if (typeof window === 'undefined' || !gatewayId) return null;
  try {
    const raw = window.sessionStorage.getItem(getCacheKey(gatewayId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadMidtransSnapScript(clientKey, isProduction = false) {
  if (typeof window === 'undefined' || !clientKey) return Promise.resolve(false);
  if (window.snap && typeof window.snap.pay === 'function') return Promise.resolve(true);

  const scriptId = 'midtrans-snap-script';
  const existing = document.getElementById(scriptId);
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener('load', () => resolve(Boolean(window.snap)));
      existing.addEventListener('error', () => resolve(false));
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function getSourceLabel(source) {
  if (source === 'midtrans_api') return 'API Status Midtrans';
  if (source === 'midtrans_webhook') return 'Webhook SHA-512 Midtrans';
  return 'Webhook Lokal Sandbox';
}

export default function SandboxPaymentPanel({ order, isBuyer, onUpdated }) {
  const [selectedMethod, setSelectedMethod] = useState('qris');
  const [loadingAction, setLoadingAction] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [gatewayConfig, setGatewayConfig] = useState(null);
  const [lastPaymentMeta, setLastPaymentMeta] = useState(null);
  const [verificationProof, setVerificationProof] = useState(null);

  const isMock = isMockApiEnabled();
  const payments = order.pembayaran || [];
  const latestPayment = payments[0] || null;
  const pendingPayment = payments.find((p) => p.status_pembayaran === 'menunggu') || null;
  const successPayment = payments.find((p) => p.status_pembayaran === 'berhasil') || null;
  const activePayment = successPayment || pendingPayment || latestPayment;

  const cachedMeta = activePayment ? loadGatewayMeta(activePayment.id_transaksi_gateway) : null;
  const effectivePaymentUrl =
    pendingPayment?.payment_url ||
    (lastPaymentMeta?.gatewayId === pendingPayment?.id_transaksi_gateway
      ? lastPaymentMeta.payment_url
      : cachedMeta?.payment_url) ||
    '';
  const effectiveSnapToken =
    pendingPayment?.snap_token ||
    (lastPaymentMeta?.gatewayId === pendingPayment?.id_transaksi_gateway
      ? lastPaymentMeta.snap_token
      : cachedMeta?.snap_token) ||
    '';
  const effectiveVerification =
    verificationProof || activePayment?.verification || cachedMeta?.verification || null;

  const isMidtransActive = Boolean(
    !isMock &&
      (gatewayConfig?.midtrans_configured ||
        activePayment?.mode === 'midtrans_sandbox' ||
        activePayment?.mode === 'midtrans_production')
  );

  const canInitiate =
    isBuyer && order.status_pesanan === 'disepakati' && !successPayment && !pendingPayment;

  const showSection =
    payments.length > 0 ||
    ['disepakati', 'diambil_dikirim', 'selesai'].includes(order.status_pesanan);

  useEffect(() => {
    if (isMock || !showSection) return;
    let active = true;
    paymentService
      .getGatewayConfig()
      .then((res) => {
        if (active && res?.data) setGatewayConfig(res.data);
      })
      .catch(() => {
        // Biarkan fallback UI tampil bila config gagal dimuat
      });
    return () => {
      active = false;
    };
  }, [isMock, showSection]);

  if (!showSection) return null;

  const openMidtransCheckout = async ({ snapToken, paymentUrl, clientKey, mode }) => {
    const isProd = mode === 'midtrans_production';
    const keyToUse = clientKey || gatewayConfig?.midtrans_client_key || '';

    if (snapToken && keyToUse && snapToken.indexOf('sandbox-token-') !== 0) {
      const loaded = await loadMidtransSnapScript(keyToUse, isProd);
      if (loaded && window.snap) {
        window.snap.pay(snapToken, {
          onSuccess: () => handleSyncStatus(),
          onPending: () => {
            setInfoMsg('Transaksi menunggu pembayaran. Klik "Cek & Verifikasi Status" setelah selesai membayar.');
          },
          onError: () => {
            setErrorMsg('Pembayaran di Midtrans gagal. Silakan cek status atau coba metode lain.');
          },
          onClose: () => {
            setInfoMsg('Jendela pembayaran ditutup. Anda dapat membukanya kembali atau mengecek status transaksi.');
          },
        });
        return;
      }
    }

    if (paymentUrl) {
      window.open(paymentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleInitiate = async () => {
    setLoadingAction('initiate');
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await paymentService.initiatePayment(order.id_pesanan, {
        metode_pembayaran: selectedMethod,
      });
      const created = res?.data;
      if (created?.id_transaksi_gateway) {
        saveGatewayMeta(created);
        setLastPaymentMeta({
          gatewayId: created.id_transaksi_gateway,
          payment_url: created.payment_url || '',
          snap_token: created.snap_token || '',
        });
      }
      setInfoMsg(res.message);
      await onUpdated?.();

      if (
        created &&
        (created.mode === 'midtrans_sandbox' || created.mode === 'midtrans_production')
      ) {
        await openMidtransCheckout({
          snapToken: created.snap_token,
          paymentUrl: created.payment_url,
          clientKey: created.midtrans_client_key,
          mode: created.mode,
        });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memulai pembayaran sandbox.');
    } finally {
      setLoadingAction('');
    }
  };

  const handleSyncStatus = async () => {
    setLoadingAction('sync');
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await paymentService.syncPaymentStatus(order.id_pesanan);
      const payment = res?.data?.payment;
      const proof = res?.data?.verification;
      if (payment) saveGatewayMeta({ ...payment, verification: proof });
      if (proof) setVerificationProof(proof);
      setInfoMsg(res.message);
      await onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memverifikasi status pembayaran.');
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
        id_transaksi_gateway: pendingPayment.id_transaksi_gateway,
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
            <h2 className="text-base font-semibold text-ink-primary">
              {isMidtransActive ? 'Pembayaran Midtrans Sandbox' : 'Pembayaran Sandbox'}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {isMidtransActive
              ? 'Transaksi dibuat langsung di Midtrans Snap Sandbox tanpa menarik dana nyata atau menyimpan data kartu.'
              : 'Simulasi pembayaran aman untuk uji coba UAS tanpa menarik dana nyata atau menyimpan data kartu.'}
          </p>
        </div>
        <Badge tone={getStatusMeta(STATUS_PEMBAYARAN_META, order.status_pembayaran_terakhir).tone} dot>
          {getStatusMeta(STATUS_PEMBAYARAN_META, order.status_pembayaran_terakhir).label}
        </Badge>
      </div>

      {!isMock && gatewayConfig && !gatewayConfig.midtrans_configured && (
        <Alert tone="info">
          Server Key Midtrans Sandbox belum diisi pada <code>backend/.env</code>, sehingga sistem menggunakan
          mode sandbox lokal sementara. Isi <code>PAYMENT_GATEWAY_SERVER_KEY</code> untuk mengaktifkan
          checkout Midtrans asli.
        </Alert>
      )}

      {errorMsg && <Alert tone="danger">{errorMsg}</Alert>}
      {infoMsg && <Alert tone="info">{infoMsg}</Alert>}

      {/* Status 1: Pembayaran sudah berhasil */}
      {successPayment && (
        <div className="space-y-3 rounded-xl border border-status-success-border bg-status-success-bg/70 p-4 text-sm text-status-success-text">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Pembayaran terkonfirmasi lunas</p>
              <p className="text-xs opacity-90">
                Referensi {successPayment.id_transaksi_gateway} · {getMethodLabel(successPayment.metode_pembayaran)} ·{' '}
                {formatRupiah(successPayment.jumlah_bayar)}
              </p>
              <p className="text-xs opacity-90">
                Dibayar pada{' '}
                {formatTanggalWITA(successPayment.dibayar_pada || successPayment.dibuat_pada, {
                  includeTime: true,
                })}
              </p>
            </div>
          </div>

          {!isMock && (
            <div className="flex flex-wrap items-center gap-2 border-t border-status-success-border/60 pt-3">
              <Button
                size="sm"
                variant="secondary"
                loading={loadingAction === 'sync'}
                disabled={Boolean(loadingAction)}
                onClick={handleSyncStatus}
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Muat Bukti Verifikasi</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Status 2: Ada percobaan pembayaran menunggu konfirmasi */}
      {pendingPayment && (
        <div className="space-y-3 rounded-xl border border-status-warning-border bg-status-warning-bg/60 p-4">
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-status-warning-text">
              {isMidtransActive
                ? 'Menunggu pembayaran di Midtrans Sandbox'
                : 'Menunggu konfirmasi pembayaran sandbox'}
            </p>
            <p className="text-xs text-ink-secondary">
              Kode transaksi:{' '}
              <span className="font-medium text-ink-primary">{pendingPayment.id_transaksi_gateway}</span> ·{' '}
              {getMethodLabel(pendingPayment.metode_pembayaran)} ·{' '}
              <span className="font-semibold tabular-nums text-ink-primary">
                {formatRupiah(pendingPayment.jumlah_bayar)}
              </span>
            </p>
          </div>

          {!isMock && isMidtransActive && (
            <div className="flex flex-wrap gap-2 border-t border-status-warning-border/60 pt-3">
              {isBuyer && (effectivePaymentUrl || effectiveSnapToken) && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={Boolean(loadingAction)}
                  onClick={() =>
                    openMidtransCheckout({
                      snapToken: effectiveSnapToken,
                      paymentUrl: effectivePaymentUrl,
                      clientKey: gatewayConfig?.midtrans_client_key,
                      mode: pendingPayment.mode || gatewayConfig?.mode,
                    })
                  }
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Buka Halaman Bayar Midtrans</span>
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                loading={loadingAction === 'sync'}
                disabled={Boolean(loadingAction)}
                onClick={handleSyncStatus}
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Cek & Verifikasi Status</span>
              </Button>
            </div>
          )}

          {isBuyer && (isMock || !isMidtransActive) && (
            <div className="space-y-2 border-t border-status-warning-border/60 pt-3">
              <p className="text-xs font-medium text-ink-primary">
                Simulasi callback Payment Gateway (mode sandbox demo):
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

      {/* Bukti Verifikasi Gateway */}
      {effectiveVerification && (
        <div className="space-y-2 rounded-xl border border-border-default bg-surface-subtle/50 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-ink-primary">Bukti verifikasi pembayaran</span>
            <Badge tone="neutral">{getSourceLabel(effectiveVerification.verified_from)}</Badge>
          </div>
          <dl className="grid grid-cols-1 gap-1.5 text-ink-secondary sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Order ID Gateway</dt>
              <dd className="font-medium text-ink-primary">{effectiveVerification.order_id}</dd>
            </div>
            {effectiveVerification.transaction_id && (
              <div>
                <dt className="text-ink-muted">Transaction ID Midtrans</dt>
                <dd className="font-medium text-ink-primary">{effectiveVerification.transaction_id}</dd>
              </div>
            )}
            <div>
              <dt className="text-ink-muted">Status Gateway</dt>
              <dd className="font-medium text-ink-primary">{effectiveVerification.transaction_status || '-'}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Metode / Tipe</dt>
              <dd className="font-medium text-ink-primary">{effectiveVerification.payment_type || '-'}</dd>
            </div>
            {effectiveVerification.va_numbers?.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-ink-muted">Virtual Account</dt>
                <dd className="font-medium text-ink-primary">
                  {effectiveVerification.va_numbers
                    .map((va) => `${String(va.bank || '').toUpperCase()} ${va.va_number}`)
                    .join(', ')}
                </dd>
              </div>
            )}
            {effectiveVerification.settlement_time && (
              <div>
                <dt className="text-ink-muted">Waktu Pelunasan</dt>
                <dd className="font-medium text-ink-primary">{effectiveVerification.settlement_time}</dd>
              </div>
            )}
            <div>
              <dt className="text-ink-muted">Diverifikasi pada</dt>
              <dd className="font-medium text-ink-primary">
                {formatTanggalWITA(effectiveVerification.verified_at, { includeTime: true })}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Status 3: Belum bayar / percobaan sebelumnya gagal atau kedaluwarsa */}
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
            <legend className="text-xs font-medium text-ink-primary">
              {isMidtransActive ? 'Pilih metode pembayaran Midtrans Sandbox' : 'Pilih metode pembayaran sandbox'}
            </legend>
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
