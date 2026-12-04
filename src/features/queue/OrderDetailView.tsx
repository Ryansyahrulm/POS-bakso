import { useEffect, useState } from 'react';
import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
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
import styles from './OrderDetailView.module.css';

interface OrderDetailViewProps {
  order: Order;
  onBack: () => void;
  onProceedEditSettlement: (nextItems: OrderLineItem[], newTotal: number) => void;
}

export function OrderDetailView({
  order,
  onBack,
  onProceedEditSettlement,
}: OrderDetailViewProps) {
  const { state, cancelOrder, showToast } = usePos();
  const [stagedItems, setStagedItems] = useState<OrderLineItem[]>(order.items);
  const [stageSheetOpen, setStageSheetOpen] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  useEffect(() => {
    setStagedItems(order.items);
    setConfirmingCancel(false);
  }, [order.id, order.items]);

  const initialItems = stagedItems.filter((i) => i.batch === 'initial');
  const addonItems = stagedItems.filter((i) => i.batch === 'addon');

  const newTotal = getItemsTotal(stagedItems);
  const previousPaid = order.totalPaid;
  const diff = newTotal - previousPaid;
  const totalCount = stagedItems.reduce((sum, i) => sum + i.quantity, 0);

  const handleQtyDelta = (lineId: string, delta: number) => {
    const targetLine = stagedItems.find((i) => i.id === lineId);
    if (!targetLine) return;
    const nextQty = targetLine.quantity + delta;
    if (nextQty <= 0 && stagedItems.length === 1) {
      showToast('Minimal harus ada 1 item. Gunakan Batalkan jika batal.', 'warning');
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
    onBack();
  };

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={onBack}
          aria-label="Kembali ke antrean"
        >
          <img src={chevronLeftIcon} alt="" width={20} height={20} />
        </button>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            Ubah Pesanan {formatOrderCode(order.orderNumber)} · {order.location}
          </h1>
          <p className={styles.subtitle}>
            Masuk {order.createdAt} · Status:{' '}
            {getStatusLabel(order.status, order.hasPendingAddon, order.isModified)}
          </p>
        </div>
      </header>

      <div className={styles.content}>
        <OrderAlertBanner />

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Rincian Item Pesanan</h2>
            <Badge tone="green">Sudah Lunas {formatRupiah(previousPaid)}</Badge>
          </div>

          <div className={styles.lineList}>
            {initialItems.map((line) => (
              <div key={line.id} className={styles.lineRow}>
                <div className={styles.lineMeta}>
                  <span className={styles.lineName}>
                    {line.quantity}× {line.name}
                    {line.note ? ` (${line.note})` : ''}
                  </span>
                  <span className={`${styles.linePrice} tabular-nums`}>
                    {formatRupiah(line.unitPrice * line.quantity)}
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

          {addonItems.length > 0 && (
            <div className={styles.addonSection}>
              <span className={styles.addonSubheading}>Item Tambahan</span>
              {addonItems.map((line) => (
                <div key={line.id} className={styles.lineRow}>
                  <div className={styles.lineMeta}>
                    <span className={styles.lineNameBold}>
                      {line.quantity}× {line.name}
                      {line.note ? ` (${line.note})` : ''}
                    </span>
                    <span className={`${styles.linePrice} tabular-nums`}>
                      {formatRupiah(line.unitPrice * line.quantity)}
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
          )}

          <button
            type="button"
            className={styles.addBtn}
            onClick={() => setStageSheetOpen(true)}
          >
            + Tambah / Ganti Item Menu
          </button>
        </section>

        {/* Differential Settlement Summary */}
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Selisih Pembayaran Ubah Pesanan</h2>
          <div className={styles.diffRows}>
            <div className={styles.diffRow}>
              <span className={styles.diffLabel}>Sudah dibayar sebelumnya</span>
              <span className={`${styles.diffVal} tabular-nums`}>
                {formatRupiah(previousPaid)}
              </span>
            </div>
            <div className={styles.diffRow}>
              <span className={styles.diffLabel}>Total rincian baru ({totalCount} item)</span>
              <span className={`${styles.diffVal} tabular-nums`}>
                {formatRupiah(newTotal)}
              </span>
            </div>
          </div>

          {diff > 0 ? (
            <div className={styles.diffPayBox}>
              <span>Kurang bayar (wajib dibayar)</span>
              <strong className="tabular-nums">+{formatRupiah(diff)}</strong>
            </div>
          ) : diff < 0 ? (
            <div className={styles.diffRefundBox}>
              <span>Lebih bayar (jadi kembalian pelanggan)</span>
              <strong className="tabular-nums">{formatRupiah(Math.abs(diff))}</strong>
            </div>
          ) : (
            <div className={styles.diffNeutralBox}>
              <span>Total sama · Tidak ada selisih pembayaran</span>
              <strong className="tabular-nums">Rp0</strong>
            </div>
          )}

          {confirmingCancel ? (
            <div className={styles.cancelConfirmBox}>
              <p className={styles.cancelConfirmText}>
                Batalkan pesanan {formatOrderCode(order.orderNumber)}? Pesanan akan keluar
                dari antrean.
              </p>
              <div className={styles.actionRow}>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setConfirmingCancel(false)}
                >
                  Kembali
                </Button>
                <Button
                  variant="dangerSoft"
                  size="md"
                  onClick={handleConfirmCancel}
                  className={styles.flexOne}
                >
                  Ya, Batalkan
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="dangerSoft"
              size="md"
              onClick={() => setConfirmingCancel(true)}
            >
              Batalkan Pesanan
            </Button>
          )}
        </section>
      </div>

      <footer className={styles.stickyFooter}>
        <div className={styles.totalSummary}>
          <span className={styles.totalLabel}>
            {diff > 0
              ? 'Kurang bayar'
              : diff < 0
                ? 'Kembalian kelebihan'
                : 'Total diperbarui'}
          </span>
          <span className={`${styles.totalValue} tabular-nums`}>
            {diff > 0
              ? `+${formatRupiah(diff)}`
              : diff < 0
                ? formatRupiah(Math.abs(diff))
                : formatRupiah(newTotal)}
          </span>
        </div>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => onProceedEditSettlement(stagedItems, newTotal)}
        >
          {diff > 0
            ? 'Lanjut Bayar Kekurangan'
            : diff < 0
              ? 'Lanjut Konfirmasi Kembalian'
              : 'Lanjut Simpan Perubahan'}
        </Button>
      </footer>

      <AddItemSheet
        open={stageSheetOpen}
        order={order}
        mode="stage-edit"
        baseTotalOverride={newTotal}
        onClose={() => setStageSheetOpen(false)}
        onStageItems={handleStageAddedItems}
      />
    </div>
  );
}
