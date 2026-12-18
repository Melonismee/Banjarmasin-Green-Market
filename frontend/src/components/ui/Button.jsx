'use client';

import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-brand-primary text-white border border-transparent hover:bg-brand-primary-hover active:scale-[0.99]',
  secondary:
    'bg-surface text-ink-primary border border-border-strong hover:bg-surface-subtle active:scale-[0.99]',
  ghost:
    'bg-transparent text-brand-ink border border-transparent hover:bg-brand-primary-soft/60',
  subtle:
    'bg-surface-subtle text-ink-primary border border-border-default hover:bg-border-default/60',
  danger:
    'bg-status-danger-text text-white border border-transparent hover:opacity-92 active:scale-[0.99]',
  dangerOutline:
    'bg-surface text-status-danger-text border border-status-danger-border hover:bg-status-danger-bg',
  'danger-outline':
    'bg-surface text-status-danger-text border border-status-danger-border hover:bg-status-danger-bg',
};

const SIZE_CLASSES = {
  sm: 'min-h-9 px-3 py-1.5 text-xs sm:text-sm',
  md: 'min-h-11 px-4 py-2 text-sm',
  lg: 'min-h-11 px-5 py-2.5 text-sm sm:text-[15px]',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText = 'Memproses...',
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,transform,opacity] duration-150',
        'disabled:cursor-not-allowed disabled:opacity-55',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          <span>{loadingText}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
