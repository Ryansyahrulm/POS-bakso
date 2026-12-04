import { useMemo } from 'react';
import plusWhiteIcon from '@/assets/icons/plus-white.svg';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonQueue } from '@/components/ui/SkeletonQueue';
import { usePos } from '@/context/PosContext';
import { sortOrdersByPriority } from '@/utils/format';
import { OrderCard } from './OrderCard';
import styles from './OrderQueuePanel.module.css';

export type QueueFilter = 'all' | 'addon' | 'preparing' | 'served' | 'completed';

interface OrderQueuePanelProps {
  variant: 'desktop' | 'mobile';
  filter: QueueFilter;
  onFilterChange: (next: QueueFilter) => void;
  onEditOrder: (orderId: string) => void;
  onAdvanceStatus: (orderId: string) => void;
  onAddAddon: (orderId: string) => void;
  onCreateNewOrder?: () => void;
}

export function OrderQueuePanel({
  variant,
  filter,
  onFilterChange,
  onEditOrder,
  onAdvanceStatus,
  onAddAddon,
  onCreateNewOrder,
}: OrderQueuePanelProps) {
  const { state, isResetting, resetSimulation } = usePos();

  const visibleOrders = useMemo(
    () => sortOrdersByPriority(state.orders.filter((o) => o.status !== 'cancelled')),
    [state.orders],
  );

  const counts = useMemo(
    () => ({
      all: visibleOrders.length,
      addon: visibleOrders.filter((o) => o.hasPendingAddon).length,
      preparing: visibleOrders.filter((o) => o.status === 'preparing').length,
      served: visibleOrders.filter((o) => o.status === 'served').length,
      completed: visibleOrders.filter((o) => o.status === 'completed').length,
    }),
    [visibleOrders],
  );

  const filteredOrders = useMemo(() => {
    switch (filter) {
      case 'addon':
        return visibleOrders.filter((o) => o.hasPendingAddon);
      case 'preparing':
        return visibleOrders.filter((o) => o.status === 'preparing');
      case 'served':
        return visibleOrders.filter((o) => o.status === 'served');
      case 'completed':
        return visibleOrders.filter((o) => o.status === 'completed');
      default:
        return visibleOrders;
    }
  }, [visibleOrders, filter]);

  const filterOptions: Array<{ id: QueueFilter; label: string; count: number }> = [
    { id: 'all', label: 'Semua', count: counts.all },
    { id: 'addon', label: 'Tambahan', count: counts.addon },
    { id: 'preparing', label: 'Diproses', count: counts.preparing },
    { id: 'served', label: 'Disajikan', count: counts.served },
    { id: 'completed', label: 'Selesai', count: counts.completed },
  ];

  return (
    <section
      className={variant === 'desktop' ? styles.desktopPanel : styles.mobilePanel}
      aria-label="Antrean Pesanan Aktif"
    >
      {variant === 'desktop' && (
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Daftar Pesanan</h2>
          <span className={`${styles.panelCount} tabular-nums`}>
            {counts.preparing + counts.served} aktif · {counts.completed} selesai
          </span>
        </div>
      )}

      <div className={styles.filterBar} role="tablist" aria-label="Filter status antrean">
        {filterOptions.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
              onClick={() => onFilterChange(opt.id)}
            >
              <span>{opt.label}</span>
              {opt.count > 0 && <span className="tabular-nums">{opt.count}</span>}
            </button>
          );
        })}
      </div>

      <div className={styles.listArea}>
        {isResetting ? (
          <SkeletonQueue />
        ) : visibleOrders.length === 0 ? (
          <EmptyState
            onAction={
              onCreateNewOrder ??
              (() => {
                const input = document.getElementById('draft-customer-input');
                input?.focus();
              })
            }
          />
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            title="Tidak ada pesanan di filter ini"
            description="Coba pilih tab Semua untuk melihat pesanan lainnya."
            actionLabel="Tampilkan Semua"
            onAction={() => onFilterChange('all')}
          />
        ) : (
          filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onEdit={onEditOrder}
              onAdvanceStatus={onAdvanceStatus}
              onAddAddon={onAddAddon}
            />
          ))
        )}
      </div>

      {variant === 'desktop' ? (
        <div className={styles.desktopFooter}>
          <Button variant="secondary" size="md" onClick={resetSimulation}>
            Ulangi simulasi
          </Button>
        </div>
      ) : (
        <div className={styles.mobileFooter}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={onCreateNewOrder}
            className={styles.ctaButton}
          >
            <img src={plusWhiteIcon} alt="" width={20} height={20} />
            <span>Catat Pesanan Baru</span>
          </Button>
          <button
            type="button"
            className={styles.mobileResetLink}
            onClick={resetSimulation}
          >
            Ulangi simulasi data awal
          </button>
        </div>
      )}
    </section>
  );
}
