'use client';

import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import Button from '@/components/ui/Button';

const ALERT_META = {
  info: {
    box: 'border-status-info-border bg-status-info-bg text-status-info-text',
    Icon: Info,
  },
  success: {
    box: 'border-status-success-border bg-status-success-bg text-status-success-text',
    Icon: CheckCircle2,
  },
  warning: {
    box: 'border-status-warning-border bg-status-warning-bg text-status-warning-text',
    Icon: AlertTriangle,
  },
  danger: {
    box: 'border-status-danger-border bg-status-danger-bg text-status-danger-text',
    Icon: AlertCircle,
  },
};

export function Alert({ tone = 'info', title, children, className = '' }) {
  const { box, Icon } = ALERT_META[tone] || ALERT_META.info;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={['flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', box, className].join(' ')}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? 'mt-0.5 leading-relaxed opacity-90' : 'leading-relaxed'}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action = null, className = '' }) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center rounded-xl border border-border-default bg-surface px-6 py-12 text-center',
        className,
      ].join(' ')}
    >
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border-default bg-surface-subtle text-ink-secondary">
          <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </div>
      )}
      <h2 className="text-base font-semibold text-ink-primary">{title}</h2>
      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={['rounded-lg bg-surface-subtle', className].join(' ')} />;
}

export function Tabs({ items = [], activeKey, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={['flex flex-wrap items-center gap-1.5 border-b border-border-default pb-2', className].join(' ')}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.key)}
            className={[
              'inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-brand-primary-soft text-brand-ink'
                : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
            ].join(' ')}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="tabular-nums text-xs text-ink-muted">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({ currentPage = 1, lastPage = 1, onPageChange }) {
  if (lastPage <= 1) return null;

  const pages = [];
  for (let p = 1; p <= lastPage; p += 1) {
    pages.push(p);
  }

  return (
    <nav aria-label="Paginasi halaman" className="mt-6 flex items-center justify-center gap-1.5">
      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage <= 1}
        onClick={() => onPageChange?.(currentPage - 1)}
      >
        Sebelumnya
      </Button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          aria-current={p === currentPage ? 'page' : undefined}
          onClick={() => onPageChange?.(p)}
          className={[
            'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-sm font-medium tabular-nums transition-colors',
            p === currentPage
              ? 'border-brand-primary bg-brand-primary text-white'
              : 'border-border-default bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
          ].join(' ')}
        >
          {p}
        </button>
      ))}
      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage >= lastPage}
        onClick={() => onPageChange?.(currentPage + 1)}
      >
        Berikutnya
      </Button>
    </nav>
  );
}
