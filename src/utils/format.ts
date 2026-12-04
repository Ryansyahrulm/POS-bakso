import type { MenuCategory, Order, OrderLineItem, OrderStatus } from '@/types/pos';

export function formatRupiah(amount: number, spaced = false): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  const formatted = new Intl.NumberFormat('id-ID').format(safe);
  return spaced ? `Rp ${formatted}` : `Rp${formatted}`;
}

export function formatShortThousands(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) {
    return `+Rp${amount / 1000}rb`;
  }
  return `+${formatRupiah(amount)}`;
}

export function formatOrderCode(num: number): string {
  return `#${String(num).padStart(2, '0')}`;
}

export function formatClock(isoOrHHmm: string): string {
  if (/^\d{2}:\d{2}$/.test(isoOrHHmm)) {
    return isoOrHHmm;
  }
  const parsed = new Date(isoOrHHmm);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrHHmm;
  }
  return parsed
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .replace('.', ':');
}

export function getNowClock(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/\D+/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getItemsTotal(items: OrderLineItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function getOrderTotal(order: Order): number {
  return getItemsTotal(order.items);
}

export function getOrderItemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function summarizeOrderItems(items: OrderLineItem[]): string {
  return items
    .map((item) => {
      const note = item.note ? ` (${item.note})` : '';
      return `${item.quantity}× ${item.name}${note}`;
    })
    .join(', ');
}

export function getStatusLabel(
  status: OrderStatus,
  hasPendingAddon = false,
  isModified = false,
): string {
  switch (status) {
    case 'preparing':
      if (hasPendingAddon) return 'Diproses · Tambahan';
      if (isModified) return 'Diproses · Diubah';
      return 'Diproses';
    case 'served':
      return isModified ? 'Disajikan · Diubah' : 'Disajikan';
    case 'completed':
      return 'Selesai';
    case 'cancelled':
      return 'Dibatalkan';
  }
}

export function getOrderPriorityRank(order: Order): number {
  if (order.status === 'preparing') {
    if (order.hasPendingAddon) return 0;
    if (order.isModified) return 1;
    return 2;
  }
  if (order.status === 'served') {
    return order.isModified ? 3 : 4;
  }
  if (order.status === 'completed') {
    return 5;
  }
  return 6;
}

/**
 * Urutan prioritas kartu pesanan di kasir:
 * 0. Diproses + Tambahan Baru (butuh perhatian dapur segera)
 * 1. Diproses + Diubah (perubahan pesanan aktif)
 * 2. Diproses normal (FIFO antrean masuk)
 * 3. Disajikan + Diubah
 * 4. Disajikan normal (FIFO)
 * 5. Selesai (terbaru di atas agar mudah ditambah pesanan jika perlu)
 */
export function sortOrdersByPriority(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    const rankDiff = getOrderPriorityRank(a) - getOrderPriorityRank(b);
    if (rankDiff !== 0) return rankDiff;

    if (a.status === 'completed' && b.status === 'completed') {
      return b.orderNumber - a.orderNumber;
    }
    return a.orderNumber - b.orderNumber;
  });
}

export function getCategoryLabel(category: MenuCategory): string {
  switch (category) {
    case 'paket':
      return 'Menu Paket';
    case 'topping':
      return 'Topping Satuan';
    case 'minuman':
      return 'Minuman & Lain';
  }
}

export function deriveMenuCode(name: string): string {
  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'MN';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
