export type UserRole = 'cashier' | 'owner';

export interface UserSession {
  role: UserRole;
  username: string;
  displayName: string;
  ownerVerifiedAt?: string;
}

export type MenuCategory = 'paket' | 'topping' | 'minuman';

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  category: MenuCategory;
  price: number;
  available: boolean;
  updatedAt: string;
}

export type OrderStatus =
  | 'preparing'
  | 'served'
  | 'completed'
  | 'cancelled';

export type ServiceLocation = 'Meja 1' | 'Meja 2' | 'Meja 3' | 'Bawa Pulang';

export type OrderItemBatch = 'initial' | 'addon';

export interface OrderLineItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  note?: string;
  batch: OrderItemBatch;
  addedAt: string;
}

export type PaymentMethod = 'cash' | 'qris';

export type PaymentLogKind =
  | 'initial'
  | 'adjustment_pay'
  | 'adjustment_refund'
  | 'addon';

export interface PaymentLogEntry {
  id: string;
  kind: PaymentLogKind;
  method: PaymentMethod;
  amount: number;
  cashReceived?: number;
  changeAmount?: number;
  qrisVerified?: boolean;
  paidAt: string;
  note?: string;
}

export interface PaymentRecord {
  method: PaymentMethod;
  totalAmount: number;
  cashReceived?: number;
  changeAmount?: number;
  qrisVerified?: boolean;
  paidAt: string;
}

export interface Order {
  id: string;
  orderNumber: number;
  location: ServiceLocation;
  customerLabel: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderLineItem[];
  hasPendingAddon: boolean;
  addonAddedLabel?: string;
  totalPaid: number;
  paymentLog: PaymentLogEntry[];
  payment?: PaymentRecord;
  isModified?: boolean;
  modifiedAt?: string;
  modificationNote?: string;
  completedAt?: string;
}

export interface GlobalAlert {
  id: string;
  orderId: string;
  orderNumber: number;
  location: ServiceLocation;
  customerLabel: string;
  message: string;
  diff: number;
  createdAt: string;
}

export type PaymentIntent =
  | { kind: 'new-order' }
  | {
      kind: 'edit-settlement';
      orderId: string;
      nextItems: OrderLineItem[];
      previousPaid: number;
      newTotal: number;
    }
  | {
      kind: 'addon';
      orderId: string;
      itemsMap: Record<string, number>;
      note?: string;
      addonTotal: number;
    };

export interface OrderDraft {
  location: ServiceLocation;
  customerLabel: string;
  quantities: Record<string, number>;
  flavorNotes: string[];
  customNote: string;
}

export interface PosState {
  version: 2;
  nextOrderNumber: number;
  menu: MenuItem[];
  orders: Order[];
  alerts: GlobalAlert[];
  draft: OrderDraft;
  session: UserSession | null;
}

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  tone: ToastTone;
}
