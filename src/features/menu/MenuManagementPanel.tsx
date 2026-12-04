import { useMemo, useState } from 'react';
import lockOwnerIcon from '@/assets/icons/lock-owner.svg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { usePos } from '@/context/PosContext';
import type { MenuCategory, MenuItem } from '@/types/pos';
import { formatRupiah, getCategoryLabel } from '@/utils/format';
import styles from './MenuManagementPanel.module.css';

interface MenuManagementPanelProps {
  variant: 'desktop' | 'mobile';
  onRequireOwner: (pendingAction: () => void) => void;
  onOpenAddMenu: () => void;
  onOpenEditMenu: (item: MenuItem) => void;
}

type MenuFilter = 'all' | MenuCategory;

const FILTERS: Array<{ id: MenuFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'paket', label: 'Menu Paket' },
  { id: 'topping', label: 'Topping Satuan' },
  { id: 'minuman', label: 'Minuman & Lain' },
];

export function MenuManagementPanel({
  variant,
  onRequireOwner,
  onOpenAddMenu,
  onOpenEditMenu,
}: MenuManagementPanelProps) {
  const { state, toggleMenuAvailability, resetSimulation } = usePos();
  const [filter, setFilter] = useState<MenuFilter>('all');

  const isOwner = state.session?.role === 'owner';

  const visibleItems = useMemo(() => {
    if (filter === 'all') return state.menu;
    return state.menu.filter((m) => m.category === filter);
  }, [state.menu, filter]);

  const handleAddClick = () => {
    if (!isOwner) {
      onRequireOwner(onOpenAddMenu);
      return;
    }
    onOpenAddMenu();
  };

  const handleEditClick = (item: MenuItem) => {
    if (!isOwner) {
      onRequireOwner(() => onOpenEditMenu(item));
      return;
    }
    onOpenEditMenu(item);
  };

  const handleToggleClick = (item: MenuItem) => {
    if (!isOwner) {
      onRequireOwner(() => {
        toggleMenuAvailability(item.id);
      });
      return;
    }
    toggleMenuAvailability(item.id);
  };

  return (
    <section
      className={variant === 'desktop' ? styles.desktopPanel : styles.mobilePanel}
      aria-label="Kelola Menu dan Harga"
    >
      <div className={styles.topBar}>
        <div>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>
              {variant === 'desktop'
                ? 'Kelola Menu & Harga (Pemilik)'
                : 'Kelola Menu & Harga'}
            </h2>
            {!isOwner && (
              <Badge tone="amber">
                <img src={lockOwnerIcon} alt="" width={13} height={13} />
                <span>Perlu PIN Pemilik</span>
              </Badge>
            )}
          </div>
          <p className={styles.subtitle}>
            Ketuk Ubah untuk edit menu/harga, atau sakelar nonaktifkan.
          </p>
        </div>

        {variant === 'desktop' && (
          <Button variant="primary" size="sm" onClick={handleAddClick}>
            + Tambah Menu
          </Button>
        )}
      </div>

      <div className={styles.filterBar} role="tablist" aria-label="Filter kategori menu">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className={styles.listCard}>
        {visibleItems.map((item) => (
          <div key={item.id} className={styles.row}>
            <div className={styles.itemInfo}>
              <span
                className={`${styles.itemName} ${!item.available ? styles.itemOut : ''}`}
              >
                {item.name}
              </span>
              <span
                className={`${styles.itemStatus} ${
                  item.available ? styles.statusAvailable : styles.statusEmpty
                } tabular-nums`}
              >
                {formatRupiah(item.price)} ·{' '}
                {item.available ? 'Tersedia' : 'Habis (Nonaktif)'} ·{' '}
                {getCategoryLabel(item.category)}
              </span>
            </div>

            <div className={styles.rowControls}>
              <button
                type="button"
                className={styles.editBtn}
                onClick={() => handleEditClick(item)}
              >
                Ubah
              </button>
              <ToggleSwitch
                checked={item.available}
                onChange={() => handleToggleClick(item)}
                label={`Ubah status tersedia untuk ${item.name}`}
              />
            </div>
          </div>
        ))}
      </div>

      {variant === 'desktop' ? (
        <div className={styles.desktopFooter}>
          <Button variant="secondary" size="md" onClick={resetSimulation}>
            Ulangi simulasi
          </Button>
        </div>
      ) : (
        <div className={styles.mobileAddWrap}>
          <Button variant="primary" size="lg" fullWidth onClick={handleAddClick}>
            + Tambah Menu Baru
          </Button>
        </div>
      )}
    </section>
  );
}
