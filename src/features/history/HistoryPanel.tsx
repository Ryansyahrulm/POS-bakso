import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { usePos } from '@/context/PosContext';
import {
  formatOrderCode,
  formatRupiah,
  getStatusLabel,
  summarizeOrderItems,
} from '@/utils/format';
import styles from './HistoryPanel.module.css';

interface HistoryPanelProps {
  variant: 'desktop' | 'mobile';
}

type HistoryFilter = 'all' | 'cash' | 'qris';

export function HistoryPanel({ variant }: HistoryPanelProps) {
  const { state } = usePos();
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const paidOrders = useMemo(
    () =>
      state.orders.filter(
        (o) => o.status !== 'cancelled' && o.paymentLog.length > 0,
      ),
    [state.orders],
  );

  const totals = useMemo(() => {
    let cashSum = 0;
    let cashTx = 0;
    let qrisSum = 0;
    let qrisTx = 0;

    for (const order of paidOrders) {
      let hasCash = false;
      let hasQris = false;
      for (const entry of order.paymentLog) {
        const signed =
          entry.kind === 'adjustment_refund' ? -entry.amount : entry.amount;
        if (entry.method === 'cash') {
          cashSum += signed;
          hasCash = true;
        } else {
          qrisSum += signed;
          hasQris = true;
        }
      }
      if (hasCash) cashTx += 1;
      if (hasQris) qrisTx += 1;
    }

    return {
      totalSum: cashSum + qrisSum,
      totalCount: paidOrders.length,
      cashSum: Math.max(0, cashSum),
      cashCount: cashTx,
      qrisSum: Math.max(0, qrisSum),
      qrisCount: qrisTx,
    };
  }, [paidOrders]);

  const filtered = useMemo(() => {
    if (filter === 'all') return paidOrders;
    return paidOrders.filter((o) =>
      o.paymentLog.some((entry) => entry.method === filter),
    );
  }, [paidOrders, filter]);

  const filterButtons: Array<{ id: HistoryFilter; label: string; count: number }> = [
    { id: 'all', label: 'Semua', count: totals.totalCount },
    { id: 'cash', label: 'Tunai', count: totals.cashCount },
    { id: 'qris', label: 'QRIS', count: totals.qrisCount },
  ];

  return (
    <section
      className={variant === 'desktop' ? styles.desktopPanel : styles.mobilePanel}
      aria-label="Riwayat Transaksi Hari Ini"
    >
      {variant === 'desktop' && (
        <h2 className={styles.panelTitle}>Riwayat Transaksi Hari Ini</h2>
      )}

      {/* Summary Dark Card */}
      <div className={styles.summaryCard}>
        <div>
          <span className={styles.summaryLabel}>
            Total Transaksi Lunas Hari Ini ({totals.totalCount} Pesanan)
          </span>
          <div className={`${styles.summaryTotal} tabular-nums`}>
            {formatRupiah(totals.totalSum)}
          </div>
          {variant === 'mobile' && (
            <p className={`${styles.mobileBreakdown} tabular-nums`}>
              Tunai {formatRupiah(totals.cashSum)} ({totals.cashCount}) · QRIS{' '}
              {formatRupiah(totals.qrisSum)} ({totals.qrisCount})
            </p>
          )}
        </div>

        {variant === 'desktop' && (
          <div className={styles.desktopBreakdown}>
            <div className={styles.breakdownRow}>
              <span className={styles.breakdownKey}>Tunai</span>
              <span className={`${styles.breakdownVal} tabular-nums`}>
                {formatRupiah(totals.cashSum, true)}
              </span>
            </div>
            <div className={styles.breakdownRow}>
              <span className={styles.breakdownKey}>QRIS</span>
              <span className={`${styles.breakdownVal} tabular-nums`}>
                {formatRupiah(totals.qrisSum, true)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Filter Pills */}
      <div className={styles.filterBar} role="tablist" aria-label="Filter metode pembayaran">
        {filterButtons.map((btn) => {
          const active = filter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`${styles.filterPill} ${active ? styles.filterPillActive : ''}`}
              onClick={() => setFilter(btn.id)}
            >
              {btn.label} ({btn.count})
            </button>
          );
        })}
      </div>

      {/* Transaction List */}
      <div className={styles.list}>
        {filtered.length === 0 ? (
          <div className={styles.emptyCard}>
            <p className={styles.emptyText}>
              Belum ada transaksi lunas untuk filter ini.
            </p>
          </div>
        ) : (
          filtered.map((order) => {
            const latestPay = order.paymentLog[order.paymentLog.length - 1];
            const methodLabel =
              latestPay?.method === 'qris' ? 'QRIS' : 'Tunai';
            return (
              <article key={order.id} className={styles.txCard}>
                <div className={styles.txTop}>
                  <h3 className={styles.txTitle}>
                    {formatOrderCode(order.orderNumber)} · {order.location}
                  </h3>
                  <div className={styles.badgeRow}>
                    {order.isModified && <Badge tone="brand">Diubah</Badge>}
                    <Badge tone={order.status === 'completed' ? 'green' : 'amber'}>
                      {getStatusLabel(order.status, order.hasPendingAddon)} · Lunas
                    </Badge>
                  </div>
                </div>

                <p className={`${styles.txMeta} tabular-nums`}>
                  {latestPay?.paidAt ?? order.createdAt} · {methodLabel}
                  {order.modificationNote ? ` · ${order.modificationNote}` : ''}
                </p>

                <div className={styles.txBottom}>
                  <p className={styles.txItems}>{summarizeOrderItems(order.items)}</p>
                  <span className={`${styles.txAmount} tabular-nums`}>
                    {formatRupiah(order.totalPaid)}
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
