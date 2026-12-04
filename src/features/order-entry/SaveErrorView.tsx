import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import warningTriangleIcon from '@/assets/icons/warning-triangle.svg';
import { Button } from '@/components/ui/Button';
import { usePos } from '@/context/PosContext';
import { formatOrderCode } from '@/utils/format';
import styles from './SaveErrorView.module.css';

interface SaveErrorViewProps {
  onBack: () => void;
  onRecovered: () => void;
}

export function SaveErrorView({ onBack, onRecovered }: SaveErrorViewProps) {
  const { state, retryPersist } = usePos();

  const handleRetry = () => {
    const ok = retryPersist();
    if (ok) {
      onRecovered();
    }
  };

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={onBack}
          aria-label="Kembali"
        >
          <img src={chevronLeftIcon} alt="" width={20} height={20} />
        </button>
        <div>
          <h1 className={styles.title}>Gagal Menyimpan</h1>
          <p className={styles.subtitle}>Periksa ruang penyimpanan lokal perangkat</p>
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.card}>
          <div className={styles.iconBox} aria-hidden="true">
            <img src={warningTriangleIcon} alt="" width={28} height={28} />
          </div>
          <h2 className={styles.cardTitle}>
            Catatan {formatOrderCode(state.nextOrderNumber)} belum tersimpan
          </h2>
          <p className={styles.cardDesc}>
            Terjadi kendala saat menulis data ke localStorage perangkat.
          </p>
          <p className={styles.cardSafe}>
            Tenang, rincian di layar tetap aman tersimpan di memori sementara.
          </p>
          <Button variant="primary" size="lg" fullWidth onClick={handleRetry}>
            Coba Simpan Ulang
          </Button>
        </div>
      </div>
    </div>
  );
}
