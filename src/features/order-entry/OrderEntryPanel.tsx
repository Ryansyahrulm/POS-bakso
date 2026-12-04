import { useMemo, useState } from 'react';
import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { Stepper } from '@/components/ui/Stepper';
import { usePos } from '@/context/PosContext';
import { FLAVOR_NOTE_PRESETS, SERVICE_LOCATIONS } from '@/data/seed';
import type { MenuItem } from '@/types/pos';
import {
  formatOrderCode,
  formatRupiah,
  formatShortThousands,
} from '@/utils/format';
import styles from './OrderEntryPanel.module.css';

interface OrderEntryPanelProps {
  variant: 'desktop' | 'mobile';
  onBack?: () => void;
  onReviewOrder: () => void;
}

export function OrderEntryPanel({
  variant,
  onBack,
  onReviewOrder,
}: OrderEntryPanelProps) {
  const { state, updateDraft, setDraftItemQuantity, toggleDraftFlavorNote, resetDraft } =
    usePos();
  const [desktopExtraOpen, setDesktopExtraOpen] = useState(false);

  const paketMenu = useMemo(
    () => state.menu.filter((m) => m.category === 'paket'),
    [state.menu],
  );
  const toppingMenu = useMemo(
    () => state.menu.filter((m) => m.category === 'topping'),
    [state.menu],
  );
  const otherMenu = useMemo(
    () => state.menu.filter((m) => m.category === 'minuman'),
    [state.menu],
  );

  const draftSummary = useMemo(() => {
    let paketCount = 0;
    let extraCount = 0;
    let totalAmount = 0;
    for (const [id, qty] of Object.entries(state.draft.quantities)) {
      if (qty <= 0) continue;
      const item = state.menu.find((m) => m.id === id);
      if (!item || !item.available) continue;
      totalAmount += item.price * qty;
      if (item.category === 'paket') {
        paketCount += qty;
      } else {
        extraCount += qty;
      }
    }
    return {
      paketCount,
      extraCount,
      totalCount: paketCount + extraCount,
      totalAmount,
    };
  }, [state.draft.quantities, state.menu]);

  const orderCode = formatOrderCode(state.nextOrderNumber);

  const renderPackageRow = (item: MenuItem) => {
    const qty = state.draft.quantities[item.id] ?? 0;
    const isOut = !item.available;
    return (
      <div key={item.id} className={styles.menuRow}>
        <div className={styles.menuLeft}>
          <span
            className={`${styles.codeBox} ${qty > 0 ? styles.codeBoxActive : ''}`}
            aria-hidden="true"
          >
            {item.code}
          </span>
          <div className={styles.menuInfo}>
            <span className={`${styles.menuName} ${isOut ? styles.menuOut : ''}`}>
              {item.name}
            </span>
            <span
              className={`${styles.menuPrice} ${isOut ? styles.menuPriceOut : ''} tabular-nums`}
            >
              {formatRupiah(item.price)}
            </span>
          </div>
        </div>

        <div className={styles.menuRight}>
          {isOut && <Badge tone="red">Habis</Badge>}
          <Stepper
            value={qty}
            disabled={isOut}
            label={item.name}
            onDecrement={() => setDraftItemQuantity(item.id, qty - 1)}
            onIncrement={() => setDraftItemQuantity(item.id, qty + 1)}
          />
        </div>
      </div>
    );
  };

  return (
    <section
      className={variant === 'desktop' ? styles.desktopPanel : styles.mobileScreen}
      aria-label={`Catat Pesanan Baru ${orderCode}`}
    >
      {variant === 'mobile' ? (
        <header className={styles.mobileHeader}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={onBack}
            aria-label="Kembali ke antrean"
          >
            <img src={chevronLeftIcon} alt="" width={20} height={20} />
          </button>
          <div>
            <h1 className={styles.mobileTitle}>Catat Pesanan {orderCode}</h1>
            <p className={styles.mobileSubtitle}>
              Isi nama pembeli, menu paket, topping &amp; catatan
            </p>
          </div>
        </header>
      ) : (
        <div className={styles.desktopHeader}>
          <h2 className={styles.desktopTitle}>
            Catat Pesanan Baru {orderCode}
          </h2>
          {draftSummary.totalCount > 0 && (
            <button type="button" className={styles.clearDraftBtn} onClick={resetDraft}>
              Bersihkan
            </button>
          )}
        </div>
      )}

      <div className={styles.body}>
        {variant === 'mobile' && <OrderAlertBanner />}
        {/* 1. Nama Pembeli & Penanda */}
        <div className={styles.sectionBlock}>
          <label htmlFor="draft-customer-input" className={styles.sectionLabelAccent}>
            1. Nama Pembeli &amp; Penanda (Opsional Meja)
          </label>
          <input
            id="draft-customer-input"
            type="text"
            className={styles.customerInput}
            value={state.draft.customerLabel}
            onChange={(e) => updateDraft({ customerLabel: e.target.value })}
            placeholder="Nama pembeli: mis. Mas Budi (baju biru)"
          />
          <div className={styles.locationRow} role="group" aria-label="Pilih lokasi meja">
            {SERVICE_LOCATIONS.map((loc) => {
              const active = state.draft.location === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  className={`${styles.locationPill} ${active ? styles.locationPillActive : ''
                    }`}
                  onClick={() => updateDraft({ location: loc })}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Menu Paket Mie Bakso */}
        <div className={styles.sectionBlock}>
          <span className={styles.sectionLabel}>2. Pilih Menu Paket Mie Bakso</span>
          <div className={styles.menuCard}>{paketMenu.map(renderPackageRow)}</div>
        </div>

        {/* 3. Topping Bakso Satuan & Minuman */}
        <div className={styles.sectionBlock}>
          <div className={styles.sectionRow}>
            <span className={styles.sectionLabelAccent}>
              3. Topping Satuan &amp; Minuman ({toppingMenu.length + otherMenu.length})
            </span>
            {variant === 'desktop' && (
              <button
                type="button"
                className={styles.expandToggle}
                onClick={() => setDesktopExtraOpen((prev) => !prev)}
              >
                {desktopExtraOpen
                  ? 'Sembunyikan'
                  : draftSummary.extraCount > 0
                    ? `Dipilih ${draftSummary.extraCount} · Tampilkan`
                    : 'Tambah Topping / Minuman'}
              </button>
            )}
          </div>

          {(variant === 'mobile' || desktopExtraOpen || draftSummary.extraCount > 0) && (
            <>
              <div className={styles.toppingGrid}>
                {toppingMenu.map((item) => {
                  const qty = state.draft.quantities[item.id] ?? 0;
                  const isOut = !item.available;
                  return (
                    <div
                      key={item.id}
                      className={`${styles.toppingTile} ${qty > 0 ? styles.toppingTileSelected : ''
                        } ${isOut ? styles.toppingTileOut : ''}`}
                    >
                      <button
                        type="button"
                        disabled={isOut}
                        className={styles.toppingTapArea}
                        onClick={() => setDraftItemQuantity(item.id, qty + 1)}
                      >
                        <span className={styles.toppingTitle}>
                          {item.name}{' '}
                          <span className={styles.toppingPrice}>
                            {formatShortThousands(item.price)}
                          </span>
                        </span>
                        <span
                          className={`${styles.toppingHint} ${qty > 0 ? styles.toppingHintSelected : ''
                            }`}
                        >
                          {isOut
                            ? 'Habis'
                            : qty > 0
                              ? `Dipilih: ${qty} porsi`
                              : 'Ketuk untuk tambah'}
                        </span>
                      </button>

                      {qty > 0 && (
                        <button
                          type="button"
                          className={styles.toppingMinusBtn}
                          onClick={() => setDraftItemQuantity(item.id, qty - 1)}
                          aria-label={`Kurangi ${item.name}`}
                        >
                          −
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {otherMenu.length > 0 && (
                <div className={styles.menuCard}>{otherMenu.map(renderPackageRow)}</div>
              )}
            </>
          )}
        </div>

        {/* 4. Catatan Rasa Ringkas */}
        <div className={styles.sectionBlock}>
          <span className={styles.sectionLabel}>4. Catatan Rasa Ringkas (Opsional)</span>
          <div className={styles.notesRow}>
            {FLAVOR_NOTE_PRESETS.map((note) => {
              const selected = state.draft.flavorNotes.includes(note);
              return (
                <button
                  key={note}
                  type="button"
                  className={`${styles.noteChip} ${selected ? styles.noteChipActive : ''}`}
                  onClick={() => toggleDraftFlavorNote(note)}
                >
                  {note}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            className={styles.customNoteInput}
            value={state.draft.customNote}
            onChange={(e) => updateDraft({ customNote: e.target.value })}
            placeholder="Catatan tambahan (opsional), misal: kuah banyak"
          />
        </div>
      </div>

      {/* Sticky Summary Footer */}
      <footer className={variant === 'desktop' ? styles.desktopFooter : styles.mobileFooter}>
        <div className={styles.summaryRow}>
          <div>
            <span className={styles.summaryLabel}>
              {variant === 'desktop'
                ? 'Total sementara · IDR'
                : `${draftSummary.paketCount} paket + ${draftSummary.extraCount} tambahan`}
            </span>
            {variant === 'desktop' && (
              <span className={`${styles.portionMeta} tabular-nums`}>
                Jumlah porsi <strong>{draftSummary.totalCount}</strong>
              </span>
            )}
          </div>
          <span
            className={`${variant === 'desktop' ? styles.desktopTotal : styles.mobileTotal
              } tabular-nums`}
          >
            {formatRupiah(draftSummary.totalAmount)}
          </span>
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={draftSummary.totalCount === 0}
          onClick={onReviewOrder}
        >
          {variant === 'desktop'
            ? 'Tinjau & Konfirmasi Pesanan'
            : 'Tinjau & Konfirmasi'}
        </Button>
      </footer>
    </section>
  );
}
