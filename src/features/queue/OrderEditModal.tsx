import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Stepper } from '@/components/ui/Stepper';
import { usePos } from '@/context/PosContext';
import type { Order, OrderLineItem } from '@/types/pos';
import {
  formatOrderCode,
  formatRupiah,
  getItemsTotal,
  getNowClock,
  getStatusLabel,
} from '@/utils/format';
import { AddItemSheet } from './AddItemSheet';
import styles from './OrderEditModal.module.css';

interface OrderEditModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onProceedEditSettlement: (nextItems: OrderLineItem[], newTotal: number) => void;
}

export function OrderEditModal({
  open,
  order,
  onClose,
  onProceedEditSettlement,
}: OrderEditModalProps) {
  const { state, cancelOrder, showToast } = usePos();
  const [stagedItems, setStagedItems] = useState<OrderLineItem[]>([]);
  const [stageSheetOpen, setStageSheetOpen] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  useEffect(() => {
    if (!open || !order) return;
    setStagedItems(order.items);
    setConfirmingCancel(false);
    setStageSheetOpen(false);
  }, [open, order]);

  if (!open || !order) return null;

  const newTotal = getItemsTotal(stagedItems);
  const previousPaid = order.totalPaid;
  const diff = newTotal - previousPaid;

  const handleQtyDelta = (lineId: string, delta: number) => {
    const targetLine = stagedItems.find((i) => i.id === lineId);
    if (!targetLine) return;
    const nextQty = targetLine.quantity + delta;
    if (nextQty <= 0 && stagedItems.length === 1) {
      showToast('Minimal harus ada 1 item. Gunakan Batalkan Pesanan jika batal.', 'warning');
      return;
    }
    setStagedItems((prev) =>
      nextQty <= 0
        ? prev.filter((i) => i.id !== lineId)
        : prev.map((i) => (i.id === lineId ? { ...i, quantity: nextQty } : i)),
    );
  };

  const handleStageAddedItems = (itemsMap: Record<string, number>, note: string) => {
    const clock = getNowClock();
    const toAdd: OrderLineItem[] = [];
    for (const [menuId, qty] of Object.entries(itemsMap)) {
      if (qty <= 0) continue;
      const menuItem = state.menu.find((m) => m.id === menuId);
      if (!menuItem || !menuItem.available) continue;
      toAdd.push({
        id: `staged-${Date.now().toString(36)}-${menuId}`,
        menuItemId: menuItem.id,
        name: menuItem.name,
        unitPrice: menuItem.price,
        quantity: qty,
        note: note || undefined,
        batch: order.items.some((i) => i.batch === 'addon') ? 'addon' : 'initial',
        addedAt: clock,
      });
    }
    if (toAdd.length > 0) {
      setStagedItems((prev) => [...prev, ...toAdd]);
    }
  };

  const handleConfirmCancel = () => {
    cancelOrder(order.id);
    setConfirmingCancel(false);
    onClose();
  };

  return (
    <>
      <Modal open={open} onClose={onClose} titleId="order-edit-title" maxWidth={540}>
        <div className={styles.dialog}>
          <div className={styles.header}>
            <div>
              <h2 id="order-edit-title" className={styles.title}>
                Ubah pesanan {formatOrderCode(order.orderNumber)}
              </h2>
              <p className={styles.subtitle}>
                {order.location}
                {order.customerLabel ? ` · ${order.customerLabel}` : ''} ·{' '}
                {getStatusLabel(order.status, order.hasPendingAddon, order.isModified)}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStageSheetOpen(true)}
            >
              + Tambah Item
            </Button>
          </div>

          <div className={styles.itemsList}>
            {stagedItems.map((line) => (
              <div key={line.id} className={styles.itemRow}>
                <div className={styles.itemMeta}>
                  <div className={styles.itemTitleLine}>
                    <span className={styles.itemName}>{line.name}</span>
                    {line.batch === 'addon' && <Badge tone="amber">Tambahan</Badge>}
                  </div>
                  <span className={styles.itemSub}>
                    {formatRupiah(line.unitPrice)}
                    {line.note ? ` · ${line.note}` : ''}
                  </span>
                </div>

                <Stepper
                  value={line.quantity}
                  min={stagedItems.length === 1 ? 1 : 0}
                  label={line.name}
                  onDecrement={() => handleQtyDelta(line.id, -1)}
                  onIncrement={() => handleQtyDelta(line.id, 1)}
                />
              </div>
            ))}
          </div>

          <div className={styles.diffCard}>
            <div className={styles.diffRow}>
              <span className={styles.diffLabel}>Sudah dibayar sebelumnya</span>
              <span className={`${styles.diffVal} tabular-nums`}>
                {formatRupiah(previousPaid, true)}
              </span>
            </div>
            <div className={styles.diffRow}>
              <span className={styles.diffLabel}>Total baru</span>
              <span className={`${styles.totalAmount} tabular-nums`}>
                {formatRupiah(newTotal, true)}
              </span>
            </div>

            {diff > 0 ? (
              <div className={styles.diffPayBox}>
                <span>Kurang bayar (masuk proses pembayaran)</span>
                <strong className="tabular-nums">+{formatRupiah(diff)}</strong>
              </div>
            ) : diff < 0 ? (
              <div className={styles.diffRefundBox}>
                <span>Uang lebih (otomatis jadi kembalian)</span>
                <strong className="tabular-nums">{formatRupiah(Math.abs(diff))}</strong>
              </div>
            ) : (
              <div className={styles.diffNeutralBox}>
                <span>Total sama · Tanpa selisih bayar</span>
                <strong className="tabular-nums">Rp0</strong>
              </div>
            )}
          </div>

          <p className={styles.helperText}>
            Setelah dikonfirmasi di tahap pembayaran, alert perubahan muncul di semua
            layar kasir dan kartu pesanan ditandai <strong>Pesanan Diubah</strong>.
          </p>

          {confirmingCancel ? (
            <div className={styles.cancelConfirm}>
              <p className={styles.cancelText}>
                Yakin batalkan pesanan {formatOrderCode(order.orderNumber)}?
              </p>
              <div className={styles.footerActions}>
                <Button variant="secondary" onClick={() => setConfirmingCancel(false)}>
                  Kembali
                </Button>
                <Button
                  variant="dangerSoft"
                  onClick={handleConfirmCancel}
                  className={styles.flexOne}
                >
                  Ya, Batalkan Pesanan
                </Button>
              </div>
            </div>
          ) : (
            <div className={styles.footerActions}>
              <Button variant="dangerSoft" onClick={() => setConfirmingCancel(true)}>
                Batalkan Pesanan
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Batal
              </Button>
              <Button
                variant="primary"
                onClick={() => onProceedEditSettlement(stagedItems, newTotal)}
                className={styles.flexOne}
              >
                Lanjut ke Pembayaran
              </Button>
            </div>
          )}
        </div>
      </Modal>

      <AddItemSheet
        open={stageSheetOpen}
        order={order}
        mode="stage-edit"
        baseTotalOverride={newTotal}
        onClose={() => setStageSheetOpen(false)}
        onStageItems={handleStageAddedItems}
      />
    </>
  );
}
