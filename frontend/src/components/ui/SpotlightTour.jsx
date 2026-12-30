'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { hasSeenTour, markTourSeen } from '@/lib/tour-steps';

const EDGE_MARGIN = 16;
const HEADER_SAFE_TOP = 88;
const POPOVER_GAP = 14;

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

function measureTargetBox(el) {
  if (!el || typeof window === 'undefined') return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 8;

  const top = Math.max(8, r.top - pad);
  const left = Math.max(8, r.left - pad);
  const right = Math.min(vw - 8, r.right + pad);
  const bottom = Math.min(vh - 8, r.bottom + pad);

  return {
    top,
    left,
    right,
    bottom,
    width: Math.max(24, right - left),
    height: Math.max(24, bottom - top),
    rawTop: r.top,
    rawBottom: r.bottom,
    rawHeight: r.height,
  };
}

function scrollTargetIntoSafeView(el) {
  if (!el || typeof window === 'undefined') return;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;

  // Jangan gulir ulang jika elemen sudah nyaman terlihat di dalam viewport
  const comfortablyVisible = r.top >= HEADER_SAFE_TOP && r.bottom <= vh - 24;
  if (comfortablyVisible) return;

  const maxScrollY = Math.max(0, document.documentElement.scrollHeight - vh);
  let nextScrollY;

  if (r.height > vh * 0.52) {
    // Elemen tinggi (tabel, panel detail, peta): sejajarkan tepi atasnya tepat di bawah header
    nextScrollY = window.scrollY + r.top - HEADER_SAFE_TOP;
  } else {
    // Elemen ringkas: posisikan sedikit di atas tengah agar ada ruang untuk kartu panduan
    const desiredTop = Math.max(HEADER_SAFE_TOP, Math.round((vh - r.height) * 0.36));
    nextScrollY = window.scrollY + r.top - desiredTop;
  }

  const clampedScrollY = Math.min(maxScrollY, Math.max(0, Math.round(nextScrollY)));
  if (Math.abs(clampedScrollY - window.scrollY) > 4) {
    window.scrollTo({ top: clampedScrollY, behavior: 'instant' });
  }
}

function computePopoverStyle({ viewport, targetRect, popoverSize }) {
  const isMobile = viewport.width < 640;
  if (isMobile || !targetRect) {
    return {
      left: EDGE_MARGIN,
      right: EDGE_MARGIN,
      bottom: EDGE_MARGIN,
    };
  }

  const cardWidth = Math.min(368, viewport.width - EDGE_MARGIN * 2);
  const cardHeight = Math.min(popoverSize.height || 268, viewport.height - EDGE_MARGIN * 2);

  const spaceBelow = viewport.height - targetRect.bottom - POPOVER_GAP - EDGE_MARGIN;
  const spaceAbove = targetRect.top - POPOVER_GAP - EDGE_MARGIN;
  const spaceRight = viewport.width - targetRect.right - POPOVER_GAP - EDGE_MARGIN;
  const spaceLeft = targetRect.left - POPOVER_GAP - EDGE_MARGIN;

  let top;
  let left;

  if (spaceBelow >= cardHeight) {
    // 1. Di bawah elemen target
    top = targetRect.bottom + POPOVER_GAP;
    left = targetRect.left;
  } else if (spaceAbove >= cardHeight) {
    // 2. Di atas elemen target
    top = targetRect.top - cardHeight - POPOVER_GAP;
    left = targetRect.left;
  } else if (spaceRight >= cardWidth) {
    // 3. Di sisi kanan elemen tinggi di kolom kiri (mis. sidebar filter, galeri, peta, antrean kiri)
    top = Math.max(HEADER_SAFE_TOP, targetRect.top);
    left = targetRect.right + POPOVER_GAP;
  } else if (spaceLeft >= cardWidth) {
    // 4. Di sisi kiri elemen tinggi di kolom kanan (mis. detail pesanan penjual, panel moderasi admin)
    top = Math.max(HEADER_SAFE_TOP, targetRect.top);
    left = targetRect.left - cardWidth - POPOVER_GAP;
  } else {
    // 5. Area penuh (tabel penuh / grid katalog): sematkan rapi di sudut kanan bawah viewport
    top = viewport.height - cardHeight - 20;
    left = viewport.width - cardWidth - 20;
  }

  // Jamin kartu panduan selalu 100% berada di dalam batas viewport (tidak pernah terpotong)
  const maxTop = Math.max(EDGE_MARGIN, viewport.height - cardHeight - EDGE_MARGIN);
  const maxLeft = Math.max(EDGE_MARGIN, viewport.width - cardWidth - EDGE_MARGIN);

  return {
    top: Math.round(Math.min(Math.max(EDGE_MARGIN, top), maxTop)),
    left: Math.round(Math.min(Math.max(EDGE_MARGIN, left), maxLeft)),
    width: cardWidth,
  };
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
  const [popoverSize, setPopoverSize] = useState({ width: 368, height: 268 });
  const popoverRef = useRef(null);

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

  const safeIndex = Math.min(stepIndex, Math.max(0, resolvedSteps.length - 1));
  const currentStep = resolvedSteps[safeIndex] || null;

  const handleDismiss = useCallback(() => {
    if (tourKey) markTourSeen(tourKey);
    setActive(false);
    setTargetRect(null);
    onClose?.();
  }, [tourKey, onClose]);

  const handleNext = useCallback(() => {
    if (safeIndex + 1 >= resolvedSteps.length) {
      handleDismiss();
    } else {
      setStepIndex(safeIndex + 1);
    }
  }, [safeIndex, resolvedSteps.length, handleDismiss]);

  const handlePrev = useCallback(() => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  // Ukur ulang tinggi aktual kartu popover agar posisi tidak pernah terpotong
  useLayoutEffect(() => {
    if (!active || !currentStep || !popoverRef.current) return undefined;

    const syncSize = () => {
      const node = popoverRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPopoverSize((prev) =>
          Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
            ? { width: Math.ceil(rect.width), height: Math.ceil(rect.height) }
            : prev,
        );
      }
    };

    syncSize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(syncSize);
    observer.observe(popoverRef.current);
    return () => observer.disconnect();
  }, [active, currentStep]);

  // Gulir instan ke target & sinkronkan kotak sorotan seketika (tanpa jeda lag)
  useLayoutEffect(() => {
    if (!active || !currentStep) return undefined;

    const updateRect = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const el = findVisibleElement(currentStep.target);
      setTargetRect(measureTargetBox(el));
    };

    const el = findVisibleElement(currentStep.target);
    if (el) {
      scrollTargetIntoSafeView(el);
    }

    updateRect();
    const rafId = window.requestAnimationFrame(updateRect);

    let scrollRaf = 0;
    const onViewportChange = () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      scrollRaf = window.requestAnimationFrame(updateRect);
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    let resizeObserver = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onViewportChange);
      resizeObserver.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      resizeObserver?.disconnect();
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

  const isFirst = safeIndex === 0;
  const isLast = safeIndex === resolvedSteps.length - 1;
  const progressPct = Math.round(((safeIndex + 1) / resolvedSteps.length) * 100);
  const popoverStyle = computePopoverStyle({ viewport, targetRect, popoverSize });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
      className="fixed inset-0 z-50"
    >
      {/* Lapisan penahan klik latar belakang agar tur tidak tertutup tidak sengaja saat beralih langkah */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={!targetRect ? { backgroundColor: 'rgba(28, 36, 30, 0.54)' } : undefined}
      />

      {/* Kotak sorotan (spotlight cutout) mengelilingi elemen target asli tanpa lag animasi layout */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl border-2 border-brand-primary"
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
        ref={popoverRef}
        style={popoverStyle}
        onClick={(e) => e.stopPropagation()}
        className="fixed z-[51] max-h-[calc(100svh-32px)] overflow-y-auto rounded-2xl border border-border-default bg-surface p-5 text-ink-primary shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink">
            <Compass className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">
              Langkah {safeIndex + 1} dari {resolvedSteps.length}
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
            className="h-full rounded-full bg-brand-primary"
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
