import warningTriangleIcon from '@/assets/icons/warning-triangle.svg';
import { usePos } from '@/context/PosContext';
import styles from './OrderAlertBanner.module.css';

interface OrderAlertBannerProps {
  onFocusOrder?: (orderId: string) => void;
}

export function OrderAlertBanner({ onFocusOrder }: OrderAlertBannerProps) {
  const { state, dismissAlert, dismissAllAlerts } = usePos();

  if (state.alerts.length === 0) return null;

  return (
    <div className={styles.stack} role="alert" aria-live="assertive">
      {state.alerts.map((alert) => (
        <div key={alert.id} className={styles.banner}>
          <div className={styles.left}>
            <span className={styles.iconBox} aria-hidden="true">
              <img src={warningTriangleIcon} alt="" width={18} height={18} />
            </span>
            <div className={styles.copy}>
              <span className={styles.title}>Perubahan Pesanan · {alert.createdAt}</span>
              <p className={styles.message}>{alert.message}</p>
            </div>
          </div>

          <div className={styles.actions}>
            {onFocusOrder && (
              <button
                type="button"
                className={styles.viewBtn}
                onClick={() => onFocusOrder(alert.orderId)}
              >
                Lihat
              </button>
            )}
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => dismissAlert(alert.id)}
              aria-label="Tutup peringatan"
            >
              Tutup
            </button>
          </div>
        </div>
      ))}

      {state.alerts.length > 1 && (
        <button
          type="button"
          className={styles.clearAllBtn}
          onClick={dismissAllAlerts}
        >
          Tutup semua ({state.alerts.length}) peringatan
        </button>
      )}
    </div>
  );
}
