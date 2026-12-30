'use client';

import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  id,
  options = [],
  placeholder = '',
  error,
  helperText,
  required = false,
  optional = false,
  className = '',
  containerClassName = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const helperId = `${selectId}-helper`;
  const errorId = `${selectId}-error`;
  const describedBy = [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-ink-primary">
          {label}
          {required && (
            <span className="ml-0.5 text-status-danger-text" aria-hidden="true">
              *
            </span>
          )}
          {optional && !required && <span className="ml-1 text-xs font-normal text-ink-muted">(opsional)</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[
            'bgm-select min-h-11 w-full appearance-none rounded-lg border bg-surface py-2.5 pr-10 pl-3.5 text-sm text-ink-primary transition-colors',
            error
              ? 'border-status-danger-text focus:border-status-danger-text'
              : 'border-border-strong hover:border-ink-muted focus:border-brand-primary',
            'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const text = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val}>
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-secondary"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </div>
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
