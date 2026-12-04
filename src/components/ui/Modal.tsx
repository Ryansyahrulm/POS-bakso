import React, { useEffect } from 'react';
import styles from './Modal.module.css';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  children: React.ReactNode;
  variant?: 'dialog' | 'sheet';
  maxWidth?: number;
}

export function Modal({
  open,
  onClose,
  titleId,
  children,
  variant = 'dialog',
  maxWidth = 520,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`${styles.backdrop} ${variant === 'sheet' ? styles.sheetBackdrop : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${styles.panel} ${variant === 'sheet' ? styles.sheetPanel : ''}`}
        style={{ maxWidth: `${maxWidth}px` }}
      >
        {variant === 'sheet' && <div className={styles.sheetHandle} aria-hidden="true" />}
        {children}
      </div>
    </div>
  );
}
