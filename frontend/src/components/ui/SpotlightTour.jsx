'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { hasSeenTour, markTourSeen } from '@/lib/tour-steps';

function findVisibleElement(target) {
  if (typeof document === 'undefined' || !target) return null;
  const selectors = Array.isArray(target) ? target : [target];
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
      return el;
    }
  }
  return null;
}

export default function SpotlightTour({
  tourKey,
  steps = [],
  open = false,
  autoStartFirstTime = false,
  ready = true,
  onClose,
}) {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sinkronisasi pembukaan manual (tombol / query ?tour=...)
  useEffect(() => {
    if (open && ready) {
      setStepIndex(0);
      setActive(true);
    } else if (!open && !autoStartFirstTime) {
      setActive(false);
    }
  }, [open, ready, autoStartFirstTime]);

  // Otomatis 1 kali saja saat pengguna pertama kali membuka halaman
  useEffect(() => {
    if (!mounted || !ready || !autoStartFirstTime || open || !tourKey) return;
    if (hasSeenTour(tourKey)) return;

    const timer = window.setTimeout(() => {
      const hasFirstTarget = steps.some((step) => Boolean(findVisibleElement(step.target)));
      if (hasFirstTarget) {
        setStepIndex(0);
        setActive(true);
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [mounted, ready, autoStartFirstTime, open, tourKey, steps]);

  const resolvedSteps = useMemo(() => {
    if (!active || !mounted) return [];
    const available = steps.filter((step) => Boolean(findVisibleElement(step.target)));
    return available.length > 0 ? available : steps;
  }, [active, mounted, steps]);

  const currentStep = resolvedSteps[stepIndex] || null;

  const handleDismiss = useCallback(() => {
    if (tourKey) markTourSeen(tourKey);
    setActive(false);
    setTargetRect(null);
    onClose?.();
  }, [tourKey, onClose]);

  const handleNext = useCallback(() => {
    if (stepIndex + 1 >= resolvedSteps.length) {
      handleDismiss();
    } else {
      setStepIndex((prev) => prev + 1);
    }
  }, [stepIndex, resolvedSteps.length, handleDismiss]);

  const handlePrev = useCallback(() => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  // Posisi highlight mengikuti scroll & resize
  useEffect(() => {
    if (!active || !currentStep) return undefined;

    const updateRect = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const el = findVisibleElement(currentStep.target);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 8;
      setTargetRect({
        top: Math.max(8, r.top - pad),
        left: Math.max(8, r.left - pad),
        width: Math.min(window.innerWidth - 16, r.width + pad * 2),
        height: r.height + pad * 2,
        bottom: r.bottom + pad,
        right: r.right + pad,
      });
    };

    const el = findVisibleElement(currentStep.target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const initialTimer = window.setTimeout(updateRect, 180);
    const rafUpdate = () => window.requestAnimationFrame(updateRect);
    window.addEventListener('resize', rafUpdate);
    window.addEventListener('scroll', rafUpdate, true);

    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener('resize', rafUpdate);
      window.removeEventListener('scroll', rafUpdate, true);
    };
  }, [active, currentStep]);

  // Navigasi keyboard (Escape, ArrowRight, ArrowLeft)
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleDismiss();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handleDismiss, handleNext, handlePrev]);

  if (!mounted || !active || !currentStep) return null;

  const isMobile = viewport.width < 640;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === resolvedSteps.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / resolvedSteps.length) * 100);

  // Hitung posisi kartu popover yang selalu aman di dalam viewport
  let popoverStyle = {};
  if (isMobile || !targetRect) {
    popoverStyle = {
      left: 16,
      right: 16,
      bottom: 16,
    };
  } else {
    const cardWidth = Math.min(368, viewport.width - 32);
    const estimatedCardHeight = 235;
    const spaceBelow = viewport.height - targetRect.bottom;
    const spaceAbove = targetRect.top;

    let top;
    if (spaceBelow >= estimatedCardHeight + 16) {
      top = targetRect.bottom + 14;
    } else if (spaceAbove >= estimatedCardHeight + 16) {
      top = Math.max(16, targetRect.top - estimatedCardHeight - 14);
    } else {
      top = Math.max(16, viewport.height - estimatedCardHeight - 20);
    }

    const left = Math.min(
      Math.max(16, targetRect.left),
      Math.max(16, viewport.width - cardWidth - 16),
    );

    popoverStyle = {
      top,
      left,
      width: cardWidth,
    };
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
      className="fixed inset-0 z-50"
    >
      {/* Overlay klik luar untuk menutup */}
      <div
        aria-hidden="true"
        onClick={handleDismiss}
        className="fixed inset-0"
        style={!targetRect ? { backgroundColor: 'rgba(28, 36, 30, 0.54)' } : undefined}
      />

      {/* Kotak sorotan (spotlight cutout) mengelilingi elemen target asli */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl border-2 border-brand-primary transition-[top,left,width,height] duration-200"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(28, 36, 30, 0.54)',
          }}
        />
      )}

      {/* Kartu teks urutan langkah */}
      <div
        style={popoverStyle}
        className="fixed z-[51] rounded-2xl border border-border-default bg-surface p-5 text-ink-primary shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink">
            <Compass className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">
              Langkah {stepIndex + 1} dari {resolvedSteps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup panduan interaktif"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Garis progres urutan */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className="h-full rounded-full bg-brand-primary transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h2 id="spotlight-tour-title" className="mt-3.5 text-base font-semibold text-ink-primary">
          {currentStep.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{currentStep.description}</p>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-border-default pt-3.5">
          <button
            type="button"
            onClick={handleDismiss}
            className="min-h-9 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Kembali</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-brand-primary px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-primary-hover"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Selesai</span>
                </>
              ) : (
                <>
                  <span>Lanjut</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
