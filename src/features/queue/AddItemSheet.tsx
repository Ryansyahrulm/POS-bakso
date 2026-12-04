import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Stepper } from '@/components/ui/Stepper';
import { usePos } from '@/context/PosContext';
import type { MenuCategory, Order } from '@/types/pos';
import { formatOrderCode, formatRupiah, getOrderTotal } from '@/utils/format';
import styles from './AddItemSheet.module.css';

export type AddItemSheetMode = 'stage-edit' | 'addon-completed';

interface AddItemSheetProps {
  open: boolean;
  order: Order | null;
  mode: AddItemSheetMode;
  baseTotalOverride?: number;
  onClose: () => void;
  onStageItems?: (itemsMap: Record<string, number>, note: string) => void;
  onProceedAddonPayment?: (
    itemsMap: Record<string, number>,
    note: string,
    addonTotal: number,
  ) => void;
}

const CATEGORIES: Array<{ id: MenuCategory; label: string }> = [
  { id: 'topping', label: 'Topping Satuan' },
  { id: 'paket', label: 'Menu Paket' },
  { id: 'minuman', label: 'Minuman & Lain' },
];

export function AddItemSheet({
  open,
  order,
  mode,
  baseTotalOverride,
  onClose,
  onStageItems,
  onProceedAddonPayment,
}: AddItemSheetProps) {
  const { state } = usePos();
  const [category, setCategory] = useState<MenuCategory>('topping');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');

  const filteredMenu = useMemo(
    () => state.menu.filter((item) => item.category === category),
    [state.menu, category],
  );

  const summary = useMemo(() => {
    let addedCount = 0;
    let addedSubtotal = 0;
    for (const [id, qty] of Object.entries(quantities)) {
      if (qty <= 0) continue;
      const menuItem = state.menu.find((m) => m.id === id);
      if (!menuItem || !menuItem.available) continue;
      addedCount += qty;
      addedSubtotal += menuItem.price * qty;
    }
    return { addedCount, addedSubtotal };
  }, [quantities, state.menu]);

  if (!order) return null;

  const baseTotal = baseTotalOverride ?? getOrderTotal(order);
  const newTotal = baseTotal + summary.addedSubtotal;

  const setQty = (id: string, next: number) => {
    setQuantities((prev) => {
      const clamped = Math.max(0, Math.min(99, next));
      if (clamped === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: clamped };
    });
  };

  const resetAndClose = () => {
    setQuantities({});
    setNote('');
    onClose();
  };

  const handleConfirm = () => {
    if (summary.addedCount === 0) return;
    const payload = { ...quantities };
    const cleanNote = note.trim();
    setQuantities({});
    setNote('');

    if (mode === 'stage-edit' && onStageItems) {
      onStageItems(payload, cleanNote);
      onClose();
      return;
    }
    if (mode === 'addon-completed' && onProceedAddonPayment) {
      onProceedAddonPayment(payload, cleanNote, summary.addedSubtotal);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      titleId="add-item-title"
      variant="sheet"
      maxWidth={520}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <div>
            <h2 id="add-item-title" className={styles.title}>
              Tambah ke Pesanan {formatOrderCode(order.orderNumber)}
            </h2>
            <p className={styles.subtitle}>
              {mode === 'addon-completed'
                ? `${order.location} · Setelah dibayar, masuk tab Tambahan (Diproses)`
                : `${order.location} · Item masuk ke daftar perubahan pesanan`}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={resetAndClose}>
            Tutup
          </Button>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Kategori menu">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className={styles.listCard}>
          {filteredMenu.length === 0 ? (
            <p className={styles.emptyCategory}>Belum ada menu di kategori ini.</p>
          ) : (
            filteredMenu.map((item) => {
              const qty = quantities[item.id] ?? 0;
              return (
                <div key={item.id} className={styles.row}>
                  <div className={styles.itemInfo}>
                    <span
                      className={`${styles.itemName} ${
                        !item.available ? styles.itemDisabled : ''
                      }`}
                    >
                      {item.name}
                    </span>
                    <span
                      className={`${styles.itemPrice} ${
                        !item.available ? styles.itemPriceMuted : ''
                      } tabular-nums`}
                    >
                      {formatRupiah(item.price)}
                    </span>
                  </div>

                  {!item.available ? (
                    <Badge tone="red">Habis</Badge>
                  ) : (
                    <Stepper
                      value={qty}
                      label={item.name}
                      onDecrement={() => setQty(item.id, qty - 1)}
                      onIncrement={() => setQty(item.id, qty + 1)}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        <label className={styles.noteField}>
          <span className={styles.noteLabel}>Catatan tambahan (opsional)</span>
          <input
            type="text"
            className={styles.noteInput}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Misal: Pedas, tanpa seledri"
          />
        </label>

        <div className={styles.summaryBanner}>
          <span className={styles.addedAmount}>
            Tambahan +{formatRupiah(summary.addedSubtotal)}
          </span>
          <span className={`${styles.newTotal} tabular-nums`}>
            Total baru {formatRupiah(newTotal)}
          </span>
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={summary.addedCount === 0}
          onClick={handleConfirm}
        >
          {summary.addedCount === 0
            ? 'Pilih item tambahan'
            : mode === 'addon-completed'
              ? `Lanjut Bayar Tambahan (${summary.addedCount} item)`
              : `Tambahkan ${summary.addedCount} Item ke Revisi`}
        </Button>
      </div>
    </Modal>
  );
}
