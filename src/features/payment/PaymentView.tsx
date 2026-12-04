import { useEffect, useMemo, useState } from 'react';
import checkCircleGreenIcon from '@/assets/icons/check-circle-green.svg';
import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import qrGridAccentIcon from '@/assets/icons/qr-grid-accent.svg';
import qrGridIcon from '@/assets/icons/qr-grid.svg';
import walletIcon from '@/assets/icons/wallet.svg';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { usePos } from '@/context/PosContext';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import type { Order, PaymentIntent, PaymentMethod } from '@/types/pos';
import {
  formatOrderCode,
  formatRupiah,
  parseRupiahInput,
} from '@/utils/format';
import styles from './PaymentView.module.css';

export interface PaymentSuccessPayload {
  kind: PaymentIntent['kind'];
  order: Order;
  amountSettled: number;
  method: PaymentMethod;
  cashReceived?: number;
  changeAmount?: number;
}

interface PaymentViewProps {
  open: boolean;
  intent: PaymentIntent | null;
  onClose: () => void;
  onSuccess: (payload: PaymentSuccessPayload) => void;
}

export function PaymentView({ open, intent, onClose, onSuccess }: PaymentViewProps) {
  const {
    state,
    createPaidOrderFromDraft,
    settleOrderModification,
    settleOrderAddon,
    showToast,
  } = usePos();
  const isDesktop = useIsDesktop();
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [customCashText, setCustomCashText] = useState<string>('');
  const [qrisVerified, setQrisVerified] = useState<boolean>(false);

  const summary = useMemo(() => {
    if (!intent) return null;

    if (intent.kind === 'new-order') {
      const noteParts = [...state.draft.flavorNotes];
      if (state.draft.customNote.trim()) noteParts.push(state.draft.customNote.trim());
      const lines = Object.entries(state.draft.quantities)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => {
          const item = state.menu.find((m) => m.id === id);
          if (!item || !item.available) return null;
          return {
            key: item.id,
            label: `${qty}x ${item.name}`,
            amount: item.price * qty,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      const total = lines.reduce((s, l) => s + l.amount, 0);
      return {
        title: `Pembayaran Pesanan ${formatOrderCode(state.nextOrderNumber)}`,
        orderTag: `${formatOrderCode(state.nextOrderNumber)} · ${state.draft.location}${
          state.draft.customerLabel.trim() ? ` (${state.draft.customerLabel.trim()})` : ''
        }`,
        subtitle: 'Setelah dibayar, pesanan langsung masuk antrean berstatus Diproses.',
        amountDue: total,
        diffMode: 'pay' as const,
        lines,
        ctaLabel: 'Bayar & Proses Pesanan',
      };
    }

    const order = state.orders.find((o) => o.id === intent.orderId);
    if (!order) return null;
    const orderCode = formatOrderCode(order.orderNumber);

    if (intent.kind === 'edit-settlement') {
      const diff = intent.newTotal - intent.previousPaid;
      const lines = intent.nextItems.map((line) => ({
        key: line.id,
        label: `${line.quantity}x ${line.name}${line.batch === 'addon' ? ' (Tambahan)' : ''}`,
        amount: line.unitPrice * line.quantity,
      }));
      return {
        title: `Penyesuaian Bayar ${orderCode}`,
        orderTag: `${orderCode} · ${order.location}${
          order.customerLabel ? ` (${order.customerLabel})` : ''
        }`,
        subtitle:
          diff > 0
            ? `Total bertambah dari ${formatRupiah(intent.previousPaid)} menjadi ${formatRupiah(intent.newTotal)}.`
            : diff < 0
              ? `Total berkurang dari ${formatRupiah(intent.previousPaid)} menjadi ${formatRupiah(intent.newTotal)}.`
              : 'Rincian diperbarui tanpa perubahan total tagihan.',
        amountDue: diff,
        diffMode: diff > 0 ? ('pay' as const) : diff < 0 ? ('refund' as const) : ('even' as const),
        lines,
        ctaLabel:
          diff > 0
            ? 'Bayar Selisih & Simpan'
            : diff < 0
              ? 'Konfirmasi Kembalian & Simpan'
              : 'Simpan Perubahan Pesanan',
      };
    }

    // intent.kind === 'addon'
    const lines = Object.entries(intent.itemsMap)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = state.menu.find((m) => m.id === id);
        if (!item) return null;
        return {
          key: item.id,
          label: `${qty}x ${item.name} (Tambahan)`,
          amount: item.price * qty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      title: `Bayar Tambahan ${orderCode}`,
      orderTag: `${orderCode} · ${order.location}`,
      subtitle: 'Setelah dibayar, pesanan masuk tab Tambahan dengan status Diproses.',
      amountDue: intent.addonTotal,
      diffMode: 'pay' as const,
      lines,
      ctaLabel: 'Bayar Tambahan & Proses',
    };
  }, [intent, state.draft, state.menu, state.nextOrderNumber, state.orders]);

  const positiveDue = summary && summary.amountDue > 0 ? summary.amountDue : 0;

  useEffect(() => {
    if (!open || !intent || !summary) return;
    setMethod('cash');
    const defaultCash =
      positiveDue === 0
        ? 0
        : positiveDue <= 50000
          ? 50000
          : positiveDue <= 100000
            ? 100000
            : positiveDue;
    setCashReceived(defaultCash);
    setCustomCashText('');
    setQrisVerified(false);
  }, [open, intent, positiveDue]);

  if (!open || !intent || !summary) return null;

  const isPaymentNeeded = summary.diffMode === 'pay' && positiveDue > 0;
  const changeAmount = Math.max(0, cashReceived - positiveDue);
  const isCashValid = !isPaymentNeeded || cashReceived >= positiveDue;
  const canComplete = !isPaymentNeeded
    ? true
    : method === 'cash'
      ? isCashValid
      : qrisVerified;

  const handleSelectQuickCash = (amount: number) => {
    setCashReceived(amount);
    setCustomCashText('');
  };

  const handleCustomCashChange = (raw: string) => {
    setCustomCashText(raw);
    setCashReceived(parseRupiahInput(raw));
  };

  const handleSubmit = () => {
    if (intent.kind === 'new-order') {
      const res = createPaidOrderFromDraft({
        method,
        cashReceived: method === 'cash' ? cashReceived : undefined,
        qrisVerified: method === 'qris' ? qrisVerified : undefined,
      });
      if (!res.ok || !res.data) {
        if (res.error) showToast(res.error, 'warning');
        return;
      }
      onSuccess({
        kind: 'new-order',
        order: res.data,
        amountSettled: positiveDue,
        method,
        cashReceived: method === 'cash' ? cashReceived : undefined,
        changeAmount: method === 'cash' ? changeAmount : undefined,
      });
      return;
    }

    if (intent.kind === 'edit-settlement') {
      const res = settleOrderModification({
        orderId: intent.orderId,
        nextItems: intent.nextItems,
        method: summary.diffMode === 'refund' ? 'cash' : method,
        cashReceived: method === 'cash' ? cashReceived : undefined,
        qrisVerified: method === 'qris' ? qrisVerified : undefined,
      });
      if (!res.ok || !res.data) {
        if (res.error) showToast(res.error, 'warning');
        return;
      }
      onSuccess({
        kind: 'edit-settlement',
        order: res.data,
        amountSettled: summary.amountDue,
        method: summary.diffMode === 'refund' ? 'cash' : method,
        cashReceived:
          summary.diffMode === 'pay' && method === 'cash' ? cashReceived : undefined,
        changeAmount:
          summary.diffMode === 'pay' && method === 'cash'
            ? changeAmount
            : summary.diffMode === 'refund'
              ? Math.abs(summary.amountDue)
              : 0,
      });
      return;
    }

    const res = settleOrderAddon({
      orderId: intent.orderId,
      itemsMap: intent.itemsMap,
      note: intent.note,
      method,
      cashReceived: method === 'cash' ? cashReceived : undefined,
      qrisVerified: method === 'qris' ? qrisVerified : undefined,
    });
    if (!res.ok || !res.data) {
      if (res.error) showToast(res.error, 'warning');
      return;
    }
    onSuccess({
      kind: 'addon',
      order: res.data,
      amountSettled: positiveDue,
      method,
      cashReceived: method === 'cash' ? cashReceived : undefined,
      changeAmount: method === 'cash' ? changeAmount : undefined,
    });
  };

  const paymentBody = (
    <div className={styles.body}>
      {/* Rincian Final */}
      <section className={styles.breakdownCard}>
        <div className={styles.breakdownHeader}>
          <span className={styles.breakdownTitle}>
            {intent.kind === 'edit-settlement'
              ? 'Rincian Setelah Diubah'
              : intent.kind === 'addon'
                ? 'Rincian Item Tambahan'
                : `Rincian Pesanan (${summary.lines.length} baris)`}
          </span>
          <span className={`${styles.breakdownTotal} tabular-nums`}>
            {summary.diffMode === 'refund'
              ? `Kembali ${formatRupiah(Math.abs(summary.amountDue))}`
              : formatRupiah(positiveDue)}
          </span>
        </div>
        <div className={styles.breakdownItems}>
          {summary.lines.map((line) => (
            <div key={line.key} className={styles.breakdownRow}>
              <span className={styles.breakdownName}>{line.label}</span>
              <span className={`${styles.breakdownPrice} tabular-nums`}>
                {formatRupiah(line.amount)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {summary.diffMode === 'refund' ? (
        <section className={styles.refundHeroCard}>
          <span className={styles.refundTitle}>Kelebihan Bayar · Kembalian Pelanggan</span>
          <strong className={`${styles.refundValue} tabular-nums`}>
            {formatRupiah(Math.abs(summary.amountDue), true)}
          </strong>
          <p className={styles.refundNote}>
            Total rincian baru lebih kecil dari pembayaran sebelumnya. Berikan kembalian{' '}
            <strong className="tabular-nums">
              {formatRupiah(Math.abs(summary.amountDue))}
            </strong>{' '}
            kepada pelanggan.
          </p>
        </section>
      ) : summary.diffMode === 'even' ? (
        <section className={styles.evenCard}>
          <span className={styles.evenTitle}>Selisih Pembayaran Rp0</span>
          <p className={styles.evenNote}>
            Total pesanan baru sama dengan yang sudah dibayar. Klik simpan untuk
            memperbarui rincian dan mengirim alert perubahan.
          </p>
        </section>
      ) : (
        <>
          {/* Method Switch */}
          <div className={styles.methodTabs} role="tablist" aria-label="Metode pembayaran">
            <button
              type="button"
              role="tab"
              aria-selected={method === 'cash'}
              className={`${styles.methodTab} ${
                method === 'cash' ? styles.methodTabActive : ''
              }`}
              onClick={() => setMethod('cash')}
            >
              <img src={walletIcon} alt="" width={18} height={18} />
              <span>Tunai</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={method === 'qris'}
              className={`${styles.methodTab} ${
                method === 'qris' ? styles.methodTabActive : ''
              }`}
              onClick={() => setMethod('qris')}
            >
              <img src={qrGridIcon} alt="" width={18} height={18} />
              <span>QRIS</span>
            </button>
          </div>

          {method === 'cash' ? (
            <section className={styles.methodCard}>
              <div className={styles.methodTopRow}>
                <span className={styles.methodHeading}>Uang Diterima</span>
                <span className={`${styles.receivedReadout} tabular-nums`}>
                  {formatRupiah(cashReceived, true)}
                </span>
              </div>

              <div className={styles.quickCashGrid}>
                <button
                  type="button"
                  className={`${styles.cashChip} ${
                    cashReceived === positiveDue && !customCashText
                      ? styles.cashChipActive
                      : ''
                  }`}
                  onClick={() => handleSelectQuickCash(positiveDue)}
                >
                  {isDesktop ? 'Tunai pas' : 'Uang Pas'}
                </button>
                <button
                  type="button"
                  className={`${styles.cashChip} ${
                    cashReceived === 50000 && !customCashText ? styles.cashChipActive : ''
                  }`}
                  onClick={() => handleSelectQuickCash(50000)}
                >
                  Rp50.000
                </button>
                <button
                  type="button"
                  className={`${styles.cashChip} ${
                    cashReceived === 100000 && !customCashText ? styles.cashChipActive : ''
                  }`}
                  onClick={() => handleSelectQuickCash(100000)}
                >
                  Rp100.000
                </button>
              </div>

              <label className={styles.customCashField}>
                <span className={styles.customCashLabel}>Atau ketik nominal lain (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className={styles.customCashInput}
                  value={customCashText}
                  onChange={(e) => handleCustomCashChange(e.target.value)}
                  placeholder={`Minimal ${formatRupiah(positiveDue)}`}
                />
              </label>

              {isCashValid ? (
                <div className={styles.changeBox}>
                  <span className={styles.changeLabel}>Kembalian Pelanggan</span>
                  <span className={`${styles.changeValue} tabular-nums`}>
                    {formatRupiah(changeAmount)}
                  </span>
                </div>
              ) : (
                <div className={styles.shortageBox}>
                  <span>Nominal kurang {formatRupiah(positiveDue - cashReceived)}</span>
                </div>
              )}
            </section>
          ) : (
            <section className={styles.methodCard}>
              <div className={styles.qrisHeader}>
                <img src={qrGridAccentIcon} alt="" width={18} height={18} />
                <h3 className={styles.qrisTitle}>Pencocokan Bukti QRIS</h3>
              </div>

              <ol className={styles.qrisSteps}>
                <li>Minta pelanggan memindai QRIS cetak warung.</li>
                <li>
                  Periksa layar HP pelanggan: nominal{' '}
                  <strong className="tabular-nums">{formatRupiah(positiveDue)}</strong> atas
                  nama <strong>Mie Baso Mang Ade</strong>.
                </li>
                <li>Centang konfirmasi di bawah setelah dana masuk.</li>
              </ol>

              <button
                type="button"
                role="checkbox"
                aria-checked={qrisVerified}
                className={`${styles.qrisCheckBtn} ${
                  qrisVerified ? styles.qrisCheckBtnActive : ''
                }`}
                onClick={() => setQrisVerified((prev) => !prev)}
              >
                <span className={styles.qrisCheckIcon}>
                  {qrisVerified ? (
                    <img src={checkCircleGreenIcon} alt="" width={18} height={18} />
                  ) : (
                    <span className={styles.qrisEmptyCircle} />
                  )}
                </span>
                <span>Nominal {formatRupiah(positiveDue)} sudah diverifikasi</span>
              </button>
            </section>
          )}
        </>
      )}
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
            aria-label="Kembali"
          >
            <img src={chevronLeftIcon} alt="" width={20} height={20} />
          </button>
          <div>
            <h1 className={styles.mobileTitle}>{summary.title}</h1>
            <p className={styles.mobileSubtitle}>{summary.orderTag}</p>
          </div>
        </header>

        <div className={styles.mobileContent}>
          <OrderAlertBanner />
          {paymentBody}
        </div>

        <footer className={styles.mobileFooter}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!canComplete}
            onClick={handleSubmit}
          >
            {summary.ctaLabel}
          </Button>
        </footer>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={onClose} titleId="payment-dialog-title" maxWidth={520}>
      <div className={styles.dialog}>
        <div>
          <h2 id="payment-dialog-title" className={styles.dialogTitle}>
            {summary.title}
          </h2>
          <p className={styles.dialogSubtitle}>{summary.subtitle}</p>
        </div>

        <div className={styles.desktopHero}>
          <span className={styles.desktopOrderTag}>{summary.orderTag}</span>
          <span className={styles.desktopTotalLabel}>
            {summary.diffMode === 'refund'
              ? 'Kembalian kelebihan bayar'
              : intent.kind === 'edit-settlement'
                ? 'Selisih yang harus dibayar'
                : 'Total tagihan'}
          </span>
          <span
            className={`${styles.desktopTotalAmount} ${
              summary.diffMode === 'refund' ? styles.desktopRefundAmount : ''
            } tabular-nums`}
          >
            {summary.diffMode === 'refund'
              ? formatRupiah(Math.abs(summary.amountDue), true)
              : formatRupiah(positiveDue, true)}
          </span>
        </div>

        {paymentBody}

        <div className={styles.dialogActions}>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            disabled={!canComplete}
            onClick={handleSubmit}
            className={styles.flexOne}
          >
            {summary.ctaLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
