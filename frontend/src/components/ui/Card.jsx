export default function Card({ children, padding = 'md', subtle = false, className = '', ...props }) {
  const paddingMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  return (
    <div
      className={[
        'rounded-xl border border-border-default',
        subtle ? 'bg-surface-subtle' : 'bg-surface',
        paddingMap[padding] ?? paddingMap.md,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
