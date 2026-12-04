import checkCircleGreenIcon from '@/assets/icons/check-circle-green.svg';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { formatOrderCode, formatRupiah } from '@/utils/format';
import type { PaymentSuccessPayload } from './PaymentView';
import styles from './PaymentSuccessView.module.css';

interface PaymentSuccessViewProps {
  open: boolean;
  payload: PaymentSuccessPayload | null;
  onReturnQueue: () => void;
  onViewHistory: () => void;
}

export function PaymentSuccessView({
  open,
  payload,
  onReturnQueue,
  onViewHistory,
}: PaymentSuccessViewProps) {
  const isDesktop = useIsDesktop();

  if (!open || !payload) return null;

  const { kind, order, amountSettled, method, cashReceived, changeAmount } = payload;
  const orderCode = formatOrderCode(order.orderNumber);
  const methodLabel = method === 'cash' ? 'Tunai' : 'QRIS';

  const heading =
    kind === 'addon'
      ? 'Tambahan Lunas & Masuk Tab Tambahan'
      : kind === 'edit-settlement'
        ? amountSettled < 0
          ? 'Kembalian Kelebihan Bayar Dicatat'
          : 'Perubahan Pesanan Tersimpan'
        : 'Pembayaran Berhasil · Diproses';

  const subtitle =
    kind === 'addon'
      ? `Tambahan ${orderCode} otomatis berstatus Diproses di tab Tambahan.`
      : kind === 'edit-settlement'
        ? `Pesanan ${orderCode} diperbarui & alert perubahan dikirim ke semua layar.`
        : `Pesanan ${orderCode} lunas & otomatis masuk antrean berstatus Diproses.`;

  const displayAmount =
    kind === 'edit-settlement'
      ? Math.abs(amountSettled)
      : amountSettled;

  const amountLabel =
    kind === 'edit-settlement'
      ? amountSettled < 0
        ? 'Kembalian ke Pelanggan'
        : amountSettled > 0
          ? 'Selisih Dibayar'
          : 'Selisih Pembayaran'
      : kind === 'addon'
        ? 'Total Tambahan'
        : 'Total Tagihan';

  const primaryCta =
    kind === 'addon'
      ? 'Buka Tab Tambahan'
      : 'Kembali ke Antrean Kasir';

  if (!isDesktop) {
    return (
      <div className={styles.mobileScreen}>
        <header className={styles.mobileHeader}>
          <BrandLogo size="sm" />
          <div>
            <h1 className={styles.mobileTitle}>{heading}</h1>
            <p className={styles.mobileSubtitle}>{subtitle}</p>
          </div>
        </header>

        <div className={styles.mobileBody}>
          <OrderAlertBanner />
          <div className={styles.receiptCard}>
            <div className={styles.checkCircle} aria-hidden="true">
              <img src={checkCircleGreenIcon} alt="" width={28} height={28} />
            </div>
            <h2 className={styles.receiptHeading}>{heading}</h2>
            <p className={styles.receiptMeta}>
              {orderCode} · {order.location} · Metode {methodLabel}
            </p>

            <div className={styles.divider} />

            <div className={styles.rows}>
              <div className={styles.row}>
                <span className={styles.rowLabel}>{amountLabel}</span>
                <span className={`${styles.rowValue} tabular-nums`}>
                  {formatRupiah(displayAmount)}
                </span>
              </div>

              {amountSettled > 0 && method === 'cash' && (
                <>
                  <div className={styles.row}>
                    <span className={styles.rowLabel}>Uang Diterima</span>
                    <span className={`${styles.rowValue} tabular-nums`}>
                      {formatRupiah(cashReceived ?? displayAmount)}
                    </span>
                  </div>
                  <div className={styles.row}>
                    <span className={styles.rowLabelGreen}>Kembalian</span>
                    <span className={`${styles.rowValueGreen} tabular-nums`}>
                      {formatRupiah(changeAmount ?? 0)}
                    </span>
                  </div>
                </>
              )}

              {amountSettled > 0 && method === 'qris' && (
                <div className={styles.row}>
                  <span className={styles.rowLabel}>Status QRIS</span>
                  <span className={styles.rowValueGreen}>Terverifikasi</span>
                </div>
              )}

              <div className={styles.row}>
                <span className={styles.rowLabel}>Total Pesanan Aktif</span>
                <span className={`${styles.rowValue} tabular-nums`}>
                  {formatRupiah(order.totalPaid)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <footer className={styles.mobileFooter}>
          <Button variant="primary" size="lg" fullWidth onClick={onReturnQueue}>
            {primaryCta}
          </Button>
          <Button variant="outline" size="lg" fullWidth onClick={onViewHistory}>
            Lihat di Riwayat Hari Ini
          </Button>
        </footer>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={onReturnQueue} titleId="payment-success-title" maxWidth={520}>
      <div className={styles.dialog}>
        <div>
          <h2 id="payment-success-title" className={styles.dialogTitle}>
            {heading}
          </h2>
          <p className={styles.dialogSubtitle}>{subtitle}</p>
        </div>

        <p className={styles.desktopOrderTag}>
          {orderCode} · {order.location}
          {order.customerLabel ? ` (${order.customerLabel})` : ''}
        </p>

        <div className={`${styles.desktopAmount} tabular-nums`}>
          {formatRupiah(displayAmount, true)}
        </div>

        <div className={styles.rows}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{amountLabel}</span>
            <span className={`${styles.rowValue} tabular-nums`}>
              {formatRupiah(displayAmount, true)}
            </span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>Metode</span>
            <span className={styles.rowValue}>{methodLabel}</span>
          </div>
          {amountSettled > 0 && method === 'cash' && (
            <>
              <div className={styles.row}>
                <span className={styles.rowLabel}>Uang diterima</span>
                <span className={`${styles.rowValue} tabular-nums`}>
                  {formatRupiah(cashReceived ?? displayAmount, true)}
                </span>
              </div>
              <div className={styles.row}>
                <span className={styles.rowLabel}>Kembalian</span>
                <span className={`${styles.rowValue} tabular-nums`}>
                  {formatRupiah(changeAmount ?? 0, true)}
                </span>
              </div>
            </>
          )}
          <div className={styles.row}>
            <span className={styles.rowLabel}>Total Pesanan Terbayar</span>
            <span className={`${styles.rowValue} tabular-nums`}>
              {formatRupiah(order.totalPaid, true)}
            </span>
          </div>
        </div>

        <p className={styles.thanksNote}>
          {kind === 'addon'
            ? 'Tambahan sudah tercatat lunas dan masuk ke tab Tambahan pada daftar pesanan.'
            : kind === 'edit-settlement'
              ? 'Alert perubahan pesanan sudah dikirim ke semua layar dan kartu pesanan ditandai.'
              : 'Pesanan masuk ke antrean dengan status Diproses. Ketuk Sajikan saat hidangan siap.'}
        </p>

        <div className={styles.dialogActions}>
          <Button variant="outline" onClick={onViewHistory}>
            Lihat Riwayat
          </Button>
          <Button variant="primary" onClick={onReturnQueue} className={styles.flexOne}>
            {primaryCta}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
