'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function Modal({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose?.();
  };

  const handleBackdropClick = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    if (clickedOutside) {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={handleClose}
      onClick={handleBackdropClick}
      className={[
        'm-auto w-[calc(100%-2rem)] rounded-2xl border border-border-default bg-surface p-0 text-ink-primary shadow-lg',
        maxWidth,
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border-default px-6 py-4">
        <div>
          <h1 id={titleId} className="text-lg font-semibold text-ink-primary">
            {title}
          </h1>
          {description && (
            <p id={descId} className="mt-1 text-sm text-ink-secondary">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup dialog"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  danger = false,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} maxWidth="max-w-md">
      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        <Button variant="secondary" onClick={onClose} disabled={loading} autoFocus>
          {cancelLabel}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
