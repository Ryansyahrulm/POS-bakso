import styles from './SkeletonQueue.module.css';

export function SkeletonQueue() {
  return (
    <div className={styles.list} aria-busy="true" aria-label="Memuat antrean pesanan">
      {[0, 1, 2].map((idx) => (
        <div key={idx} className={styles.card}>
          <div className={styles.row}>
            <div className={styles.badge} />
            <div className={styles.titleBlock}>
              <div className={`${styles.line} ${styles.short}`} />
              <div className={`${styles.line} ${styles.xs}`} />
            </div>
            <div className={styles.pill} />
          </div>
          <div className={`${styles.line} ${styles.full}`} />
          <div className={`${styles.line} ${styles.mid}`} />
        </div>
      ))}
    </div>
  );
}
