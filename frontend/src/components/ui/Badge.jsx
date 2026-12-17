const TONE_CLASSES = {
  success: 'bg-status-success-bg text-status-success-text border-status-success-border',
  info: 'bg-status-info-bg text-status-info-text border-status-info-border',
  warning: 'bg-status-warning-bg text-status-warning-text border-status-warning-border',
  danger: 'bg-status-danger-bg text-status-danger-text border-status-danger-border',
  neutral: 'bg-surface-subtle text-ink-secondary border-border-default',
  earth: 'bg-earth-soft text-earth-soil border-border-default',
};

export default function Badge({ children, tone = 'neutral', dot = false, className = '' }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium leading-5',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
