import styles from './Stepper.module.css';

interface StepperProps {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disabled?: boolean;
  min?: number;
  label: string;
}

export function Stepper({
  value,
  onDecrement,
  onIncrement,
  disabled = false,
  min = 0,
  label,
}: StepperProps) {
  const canDecrement = !disabled && value > min;
  const plusVariant = disabled ? styles.plusDisabled : value > 0 ? styles.plusActive : styles.plusIdle;

  return (
    <div className={styles.stepper} aria-label={label}>
      <button
        type="button"
        className={`${styles.btn} ${styles.minus}`}
        onClick={onDecrement}
        disabled={!canDecrement}
        aria-label={`Kurangi ${label}`}
      >
        −
      </button>
      <span className={`${styles.count} tabular-nums`}>{value}</span>
      <button
        type="button"
        className={`${styles.btn} ${plusVariant}`}
        onClick={onIncrement}
        disabled={disabled}
        aria-label={`Tambah ${label}`}
      >
        +
      </button>
    </div>
  );
}
