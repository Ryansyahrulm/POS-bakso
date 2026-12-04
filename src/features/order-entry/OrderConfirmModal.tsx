import { useMemo } from 'react';
import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { usePos } from '@/context/PosContext';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { formatOrderCode, formatRupiah } from '@/utils/format';
import styles from './OrderConfirmModal.module.css';

interface OrderConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onProceedToPayment: () => void;
}

export function OrderConfirmModal({
  open,
  onClose,
  onProceedToPayment,
}: OrderConfirmModalProps) {
  const { state } = usePos();
  const isDesktop = useIsDesktop();

  const selectedLines = useMemo(() => {
    const noteParts = [...state.draft.flavorNotes];
    if (state.draft.customNote.trim()) {
      noteParts.push(state.draft.customNote.trim());
    }
    const combinedNote = noteParts.join(', ');

    return Object.entries(state.draft.quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const menuItem = state.menu.find((m) => m.id === id);
        if (!menuItem || !menuItem.available) return null;
        return {
          id: menuItem.id,
          name: menuItem.name,
          quantity: qty,
          subtotal: menuItem.price * qty,
          note:
            menuItem.category === 'paket'
              ? combinedNote || 'Standar'
              : 'Pelengkap',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [state.draft, state.menu]);

  if (!open) return null;

  const totalAmount = selectedLines.reduce((sum, l) => sum + l.subtotal, 0);
  const orderCode = formatOrderCode(state.nextOrderNumber);

  const innerContent = (
    <div className={styles.content}>
      <div className={styles.summaryCard}>
        <div className={styles.cardTop}>
          <div className={styles.orderHead}>
            <span className={`${styles.orderBadge} tabular-nums`}>{orderCode}</span>
            <div>
              <h2 className={styles.locationTitle}>{state.draft.location}</h2>
              {state.draft.customerLabel.trim() && (
                <p className={styles.markerText}>
                  Penanda: {state.draft.customerLabel.trim()}
                </p>
              )}
            </div>
          </div>
          <Badge tone="amber">Cek Ulang</Badge>
        </div>

        <div className={styles.lines}>
          {selectedLines.map((line) => (
            <div key={line.id} className={styles.lineRow}>
              <div>
                <p className={styles.lineName}>
                  {line.quantity}× {line.name}
                </p>
                <p className={styles.lineNote}>{line.note}</p>
              </div>
              <span className={`${styles.lineSubtotal} tabular-nums`}>
                {formatRupiah(line.subtotal)}
              </span>
            </div>
          ))}
        </div>

        <div className={styles.totalRow}>
          <span className={styles.totalLabel}>Total Terkonfirmasi</span>
          <span className={`${styles.totalValue} tabular-nums`}>
            {formatRupiah(totalAmount)}
          </span>
        </div>
        <p className={styles.priceHint}>
          Harga merujuk papan menu Mie Baso Mang Ade. Setelah dibayar, pesanan langsung
          berstatus Diproses.
        </p>
      </div>

      <div className={styles.tipBox}>
        <h3 className={styles.tipTitle}>Tips Konfirmasi Singkat</h3>
        <p className={styles.tipText}>
          Bacakan ulang jumlah porsi, catatan rasa, dan total{' '}
          <strong className="tabular-nums">{formatRupiah(totalAmount)}</strong> sebelum lanjut
          ke pembayaran.
        </p>
      </div>
    </div>
  );

  if (!isDesktop) {
    return (
      <div className={styles.mobileScreen}>
        <header className={styles.mobileHeader}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={onClose}
            aria-label="Kembali ubah pesanan"
          >
            <img src={chevronLeftIcon} alt="" width={20} height={20} />
          </button>
          <div>
            <h1 className={styles.mobileTitle}>Konfirmasi Pesanan {orderCode}</h1>
            <p className={styles.mobileSubtitle}>Cocokkan rincian bersama pelanggan</p>
          </div>
        </header>

        <div className={styles.mobileBody}>
          <OrderAlertBanner />
          {innerContent}
        </div>

        <footer className={styles.mobileFooter}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={selectedLines.length === 0}
            onClick={onProceedToPayment}
          >
            Simpan &amp; Bayar
          </Button>
          <Button variant="outline" size="lg" fullWidth onClick={onClose}>
            Kembali Ubah Pesanan
          </Button>
        </footer>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={onClose} titleId="confirm-order-title" maxWidth={520}>
      <div className={styles.dialog}>
        <div>
          <h2 id="confirm-order-title" className={styles.dialogTitle}>
            Tinjau pesanan {orderCode}
          </h2>
          <p className={styles.dialogSubtitle}>
            Periksa jumlah menu sebelum lanjut ke pembayaran. Setelah dibayar, status
            otomatis Diproses.
          </p>
        </div>

        {innerContent}

        <div className={styles.dialogActions}>
          <Button variant="secondary" onClick={onClose}>
            Kembali
          </Button>
          <Button
            variant="primary"
            disabled={selectedLines.length === 0}
            onClick={onProceedToPayment}
            className={styles.flexOne}
          >
            Simpan &amp; Bayar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
