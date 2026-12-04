import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Order } from '@/types/pos';
import {
  formatOrderCode,
  formatRupiah,
  getOrderItemCount,
  getOrderTotal,
  getStatusLabel,
  summarizeOrderItems,
} from '@/utils/format';
import styles from './OrderCard.module.css';

interface OrderCardProps {
  order: Order;
  onEdit: (orderId: string) => void;
  onAdvanceStatus: (orderId: string) => void;
  onAddAddon: (orderId: string) => void;
}

export function OrderCard({
  order,
  onEdit,
  onAdvanceStatus,
  onAddAddon,
}: OrderCardProps) {
  const initialItems = order.items.filter((i) => i.batch === 'initial');
  const addonItems = order.items.filter((i) => i.batch === 'addon');
  const total = getOrderTotal(order);
  const itemCount = getOrderItemCount(order);

  const badgeTone = order.hasPendingAddon
    ? 'amber'
    : order.isModified
      ? 'brand'
      : order.status === 'served' || order.status === 'completed'
        ? 'green'
        : 'neutral';

  const subtitle = order.customerLabel
    ? `${order.customerLabel} · ${itemCount} porsi`
    : `Masuk ${order.createdAt} · ${itemCount} item`;

  const cardHighlightClass = order.hasPendingAddon
    ? styles.cardHighlightAddon
    : order.isModified
      ? styles.cardHighlightModified
      : '';

  return (
    <article
      className={`${styles.card} ${cardHighlightClass}`}
      data-order-id={order.id}
    >
      <div className={styles.header}>
        <div className={styles.identity}>
          <span
            className={`${styles.orderNumber} ${
              order.hasPendingAddon
                ? styles.orderNumberAmber
                : order.isModified
                  ? styles.orderNumberBrand
                  : ''
            } tabular-nums`}
          >
            {formatOrderCode(order.orderNumber)}
          </span>
          <div className={styles.titleMeta}>
            <h3 className={styles.location}>{order.location}</h3>
            <p className={`${styles.subtitle} tabular-nums`}>{subtitle}</p>
          </div>
        </div>

        <div className={styles.badgeGroup}>
          <Badge tone={badgeTone}>
            {getStatusLabel(order.status, order.hasPendingAddon, order.isModified)}
          </Badge>
        </div>
      </div>

      <div className={styles.itemsBody}>
        {initialItems.map((line) => (
          <p key={line.id} className={styles.lineItem}>
            {line.quantity}× {line.name}
            {line.note ? ` (${line.note})` : ''}
          </p>
        ))}

        {addonItems.length > 0 && (
          <div className={styles.addonBanner}>
            + Tambahan: {summarizeOrderItems(addonItems)}
          </div>
        )}

        {order.isModified && (
          <div className={styles.modifiedBanner}>
            Pesanan Diubah{order.modifiedAt ? ` · ${order.modifiedAt}` : ''}
            {order.modificationNote ? ` · ${order.modificationNote}` : ''}
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <div>
          <span className={styles.totalLabel}>Lunas · Total</span>
          <div className={`${styles.totalValue} tabular-nums`}>
            {formatRupiah(total)}
          </div>
        </div>

        <div className={styles.actions}>
          {order.status === 'preparing' && (
            <>
              <Button variant="outline" size="sm" onClick={() => onEdit(order.id)}>
                Ubah
              </Button>
              <Button variant="dark" size="sm" onClick={() => onAdvanceStatus(order.id)}>
                Sajikan
              </Button>
            </>
          )}

          {order.status === 'served' && (
            <>
              <Button variant="outline" size="sm" onClick={() => onEdit(order.id)}>
                Ubah
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={() => onAdvanceStatus(order.id)}
              >
                Selesai
              </Button>
            </>
          )}

          {order.status === 'completed' && (
            <Button variant="primary" size="sm" onClick={() => onAddAddon(order.id)}>
              + Tambahan
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
