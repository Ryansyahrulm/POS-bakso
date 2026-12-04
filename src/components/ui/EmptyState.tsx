import emptyReceiptIcon from '@/assets/icons/empty-receipt.svg';
import { Button } from './Button';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = 'Belum ada pesanan aktif',
  description = 'Pesanan baru yang dicatat akan muncul di sini.',
  actionLabel = '+ Catat Pesanan Pertama',
  onAction,
}: EmptyStateProps) {
  return (
    <div className={styles.card}>
      <div className={styles.iconBox} aria-hidden="true">
        <img src={emptyReceiptIcon} alt="" width={28} height={28} />
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      {onAction && (
        <Button variant="primary" size="lg" onClick={onAction} className={styles.cta}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
