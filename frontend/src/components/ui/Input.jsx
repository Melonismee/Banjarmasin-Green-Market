'use client';

import { useId } from 'react';

export default function Input({
  label,
  id,
  error,
  helperText,
  required = false,
  optional = false,
  className = '',
  containerClassName = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const describedBy = [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink-primary">
          {label}
          {required && (
            <span className="ml-0.5 text-status-danger-text" aria-hidden="true">
              *
            </span>
          )}
          {optional && !required && <span className="ml-1 text-xs font-normal text-ink-muted">(opsional)</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          'min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted transition-colors',
          error
            ? 'border-status-danger-text focus:border-status-danger-text'
            : 'border-border-strong hover:border-ink-muted focus:border-brand-primary',
          'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-status-danger-text">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-ink-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
