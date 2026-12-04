import { usePos } from '@/context/PosContext';
import styles from './ToastContainer.module.css';

export function ToastContainer() {
  const { toasts, dismissToast } = usePos();

  if (toasts.length === 0) return null;

  return (
    <div className={styles.container} role="status" aria-live="polite">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          className={`${styles.toast} ${styles[toast.tone]}`}
          onClick={() => dismissToast(toast.id)}
        >
          <span className={styles.dot} aria-hidden="true" />
          <span>{toast.message}</span>
        </button>
      ))}
    </div>
  );
}
