import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createEmptyDraft,
  createInitialMenu,
  createInitialOrders,
  DEMO_ACCOUNTS,
} from '@/data/seed';
import type {
  GlobalAlert,
  MenuCategory,
  MenuItem,
  Order,
  OrderDraft,
  OrderLineItem,
  OrderStatus,
  PaymentLogEntry,
  PaymentMethod,
  PosState,
  ToastMessage,
  ToastTone,
  UserRole,
  UserSession,
} from '@/types/pos';
import {
  deriveMenuCode,
  formatOrderCode,
  formatRupiah,
  getItemsTotal,
  getNowClock,
} from '@/utils/format';
import { loadPosState, savePosState, STORAGE_KEY } from '@/utils/storage';

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface AddMenuInput {
  name: string;
  category: MenuCategory;
  price: number;
  available: boolean;
}

export interface UpdateMenuInput {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  available: boolean;
}

export interface PaymentAuthInput {
  method: PaymentMethod;
  cashReceived?: number;
  qrisVerified?: boolean;
}

export interface SettleModificationInput extends PaymentAuthInput {
  orderId: string;
  nextItems: OrderLineItem[];
}

export interface SettleAddonInput extends PaymentAuthInput {
  orderId: string;
  itemsMap: Record<string, number>;
  note?: string;
}

interface PosContextValue {
  state: PosState;
  toasts: ToastMessage[];
  storageError: string | null;
  isResetting: boolean;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  dismissAlert: (id: string) => void;
  dismissAllAlerts: () => void;
  retryPersist: () => boolean;
  clearStorageError: () => void;
  login: (role: UserRole, username: string, secret: string) => ActionResult<UserSession>;
  verifyOwnerPin: (pin: string) => ActionResult<UserSession>;
  switchToCashier: () => void;
  logout: () => void;
  updateDraft: (patch: Partial<OrderDraft>) => void;
  setDraftItemQuantity: (menuItemId: string, quantity: number) => void;
  toggleDraftFlavorNote: (note: string) => void;
  resetDraft: () => void;
  createPaidOrderFromDraft: (input: PaymentAuthInput) => ActionResult<Order>;
  advanceOrderStatus: (orderId: string) => ActionResult<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => ActionResult;
  settleOrderModification: (input: SettleModificationInput) => ActionResult<Order>;
  settleOrderAddon: (input: SettleAddonInput) => ActionResult<Order>;
  cancelOrder: (orderId: string) => ActionResult;
  addMenuItem: (input: AddMenuInput) => ActionResult<MenuItem>;
  updateMenuItem: (input: UpdateMenuInput) => ActionResult<MenuItem>;
  toggleMenuAvailability: (menuId: string) => ActionResult<MenuItem>;
  resetSimulation: () => void;
}

const PosContext = createContext<PosContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function validatePaymentInput(
  amountDue: number,
  input: PaymentAuthInput,
): { ok: true; change: number } | { ok: false; error: string } {
  if (amountDue <= 0) {
    return { ok: true, change: 0 };
  }
  if (input.method === 'cash') {
    const received = input.cashReceived ?? 0;
    if (received < amountDue) {
      return {
        ok: false,
        error: 'Nominal uang diterima kurang dari jumlah yang harus dibayar.',
      };
    }
    return { ok: true, change: received - amountDue };
  }
  if (!input.qrisVerified) {
    return { ok: false, error: 'Centang konfirmasi bukti nominal QRIS terlebih dahulu.' };
  }
  return { ok: true, change: 0 };
}

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PosState>(() => loadPosState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3400);
    },
    [dismissToast],
  );

  const commitState = useCallback(
    (updater: (prev: PosState) => PosState): boolean => {
      let savedOk = true;
      setState((prev) => {
        const next = updater(prev);
        const result = savePosState(next);
        if (!result.ok) {
          savedOk = false;
          setStorageError(result.error);
        } else {
          setStorageError(null);
        }
        return next;
      });
      return savedOk;
    },
    [],
  );

  useEffect(() => {
    const res = savePosState(state);
    if (!res.ok) {
      setStorageError(res.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cross-tab synchronization so alerts and orders update across all open tabs
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setState(loadPosState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const dismissAlert = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        alerts: prev.alerts.filter((a) => a.id !== id),
      }));
    },
    [commitState],
  );

  const dismissAllAlerts = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      alerts: [],
    }));
  }, [commitState]);

  const retryPersist = useCallback(() => {
    const res = savePosState(state);
    if (res.ok) {
      setStorageError(null);
      showToast('Data berhasil disimpan ke perangkat.', 'success');
      return true;
    }
    setStorageError(res.error);
    return false;
  }, [state, showToast]);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const login = useCallback(
    (role: UserRole, username: string, secret: string): ActionResult<UserSession> => {
      const cleanUser = username.trim();
      const cleanSecret = secret.trim();

      if (!cleanUser || !cleanSecret) {
        return { ok: false, error: 'Username dan kata sandi wajib diisi.' };
      }

      if (role === 'cashier') {
        if (
          cleanUser !== DEMO_ACCOUNTS.cashier.username ||
          cleanSecret !== DEMO_ACCOUNTS.cashier.password
        ) {
          return {
            ok: false,
            error: 'Username atau kata sandi Pengelola Pesanan salah (coba kasir_ade / kasir123).',
          };
        }
        const session: UserSession = {
          role: 'cashier',
          username: DEMO_ACCOUNTS.cashier.username,
          displayName: DEMO_ACCOUNTS.cashier.displayName,
        };
        commitState((prev) => ({ ...prev, session }));
        showToast('Masuk sebagai Pengelola Pesanan.', 'success');
        return { ok: true, data: session };
      }

      if (
        cleanUser !== DEMO_ACCOUNTS.owner.username ||
        cleanSecret !== DEMO_ACCOUNTS.owner.pin
      ) {
        return {
          ok: false,
          error: 'Username atau PIN Pemilik tidak cocok (coba pemilik_ade / 123456).',
        };
      }

      const session: UserSession = {
        role: 'owner',
        username: DEMO_ACCOUNTS.owner.username,
        displayName: DEMO_ACCOUNTS.owner.displayName,
        ownerVerifiedAt: getNowClock(),
      };
      commitState((prev) => ({ ...prev, session }));
      showToast('Akses Pemilik terverifikasi.', 'success');
      return { ok: true, data: session };
    },
    [commitState, showToast],
  );

  const verifyOwnerPin = useCallback(
    (pin: string): ActionResult<UserSession> => {
      const cleanPin = pin.trim();
      if (cleanPin !== DEMO_ACCOUNTS.owner.pin) {
        return {
          ok: false,
          error: 'PIN Pemilik salah. Gunakan 123456 untuk mode demo.',
        };
      }
      const session: UserSession = {
        role: 'owner',
        username: DEMO_ACCOUNTS.owner.username,
        displayName: DEMO_ACCOUNTS.owner.displayName,
        ownerVerifiedAt: getNowClock(),
      };
      commitState((prev) => ({ ...prev, session }));
      showToast('Akses Pemilik (UC-06) dibuka.', 'success');
      return { ok: true, data: session };
    },
    [commitState, showToast],
  );

  const switchToCashier = useCallback(() => {
    const session: UserSession = {
      role: 'cashier',
      username: DEMO_ACCOUNTS.cashier.username,
      displayName: DEMO_ACCOUNTS.cashier.displayName,
    };
    commitState((prev) => ({ ...prev, session }));
    showToast('Beralih ke peran Pengelola Pesanan.', 'info');
  }, [commitState, showToast]);

  const logout = useCallback(() => {
    commitState((prev) => ({ ...prev, session: null }));
    showToast('Keluar dari sesi kasir.', 'info');
  }, [commitState, showToast]);

  const updateDraft = useCallback(
    (patch: Partial<OrderDraft>) => {
      commitState((prev) => ({
        ...prev,
        draft: { ...prev.draft, ...patch },
      }));
    },
    [commitState],
  );

  const setDraftItemQuantity = useCallback(
    (menuItemId: string, quantity: number) => {
      const menuItem = state.menu.find((m) => m.id === menuItemId);
      if (menuItem && !menuItem.available && quantity > 0) {
        return;
      }
      commitState((prev) => {
        const nextQty = Math.max(0, Math.min(99, quantity));
        const quantities = { ...prev.draft.quantities };
        if (nextQty === 0) {
          delete quantities[menuItemId];
        } else {
          quantities[menuItemId] = nextQty;
        }
        return {
          ...prev,
          draft: { ...prev.draft, quantities },
        };
      });
    },
    [state.menu, commitState],
  );

  const toggleDraftFlavorNote = useCallback(
    (note: string) => {
      commitState((prev) => {
        const exists = prev.draft.flavorNotes.includes(note);
        const flavorNotes = exists
          ? prev.draft.flavorNotes.filter((n) => n !== note)
          : [...prev.draft.flavorNotes, note];
        return {
          ...prev,
          draft: { ...prev.draft, flavorNotes },
        };
      });
    },
    [commitState],
  );

  const resetDraft = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      draft: createEmptyDraft(),
    }));
  }, [commitState]);

  const createPaidOrderFromDraft = useCallback(
    (input: PaymentAuthInput): ActionResult<Order> => {
      const entries = Object.entries(state.draft.quantities).filter(([, qty]) => qty > 0);
      if (entries.length === 0) {
        return { ok: false, error: 'Pilih minimal satu menu sebelum menyimpan pesanan.' };
      }

      const noteParts = [...state.draft.flavorNotes];
      if (state.draft.customNote.trim()) {
        noteParts.push(state.draft.customNote.trim());
      }
      const combinedNote = noteParts.join(', ');
      const clock = getNowClock();

      const lineItems: OrderLineItem[] = [];
      for (const [menuId, qty] of entries) {
        const menuItem = state.menu.find((m) => m.id === menuId);
        if (!menuItem || !menuItem.available) continue;
        lineItems.push({
          id: makeId('oi'),
          menuItemId: menuItem.id,
          name: menuItem.name,
          unitPrice: menuItem.price,
          quantity: qty,
          note: menuItem.category === 'paket' && combinedNote ? combinedNote : undefined,
          batch: 'initial',
          addedAt: clock,
        });
      }

      if (lineItems.length === 0) {
        return { ok: false, error: 'Menu yang dipilih sedang habis.' };
      }

      const totalAmount = getItemsTotal(lineItems);
      const valid = validatePaymentInput(totalAmount, input);
      if (!valid.ok) {
        return { ok: false, error: valid.error };
      }

      const initialLog: PaymentLogEntry = {
        id: makeId('pl'),
        kind: 'initial',
        method: input.method,
        amount: totalAmount,
        cashReceived: input.method === 'cash' ? input.cashReceived : undefined,
        changeAmount: input.method === 'cash' ? valid.change : undefined,
        qrisVerified: input.method === 'qris' ? true : undefined,
        paidAt: clock,
      };

      const createdOrder: Order = {
        id: makeId('ord'),
        orderNumber: state.nextOrderNumber,
        location: state.draft.location,
        customerLabel: state.draft.customerLabel.trim(),
        createdAt: clock,
        status: 'preparing',
        items: lineItems,
        hasPendingAddon: false,
        totalPaid: totalAmount,
        paymentLog: [initialLog],
        payment: {
          method: input.method,
          totalAmount,
          cashReceived: input.method === 'cash' ? input.cashReceived : undefined,
          changeAmount: input.method === 'cash' ? valid.change : undefined,
          qrisVerified: input.method === 'qris' ? true : undefined,
          paidAt: clock,
        },
      };

      const saved = commitState((prev) => ({
        ...prev,
        nextOrderNumber: prev.nextOrderNumber + 1,
        orders: [createdOrder, ...prev.orders],
        draft: createEmptyDraft(),
      }));

      if (!saved) {
        return { ok: false, error: 'Gagal menyimpan pesanan ke penyimpanan lokal.' };
      }

      showToast(
        `Pesanan ${formatOrderCode(createdOrder.orderNumber)} lunas & langsung Diproses.`,
        'success',
      );
      return { ok: true, data: createdOrder };
    },
    [state.draft, state.menu, state.nextOrderNumber, commitState, showToast],
  );

  const advanceOrderStatus = useCallback(
    (orderId: string): ActionResult<Order> => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };

      if (target.status !== 'preparing' && target.status !== 'served') {
        return { ok: false, error: 'Status pesanan sudah final.' };
      }

      const nextStatus: OrderStatus =
        target.status === 'preparing' ? 'served' : 'completed';
      const clock = getNowClock();

      const updated: Order = {
        ...target,
        status: nextStatus,
        hasPendingAddon: false,
        completedAt: nextStatus === 'completed' ? clock : target.completedAt,
      };

      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? updated : o)),
      }));

      showToast(
        nextStatus === 'served'
          ? `Pesanan ${formatOrderCode(target.orderNumber)} berstatus Disajikan.`
          : `Pesanan ${formatOrderCode(target.orderNumber)} Selesai.`,
        'success',
      );
      return { ok: true, data: updated };
    },
    [state.orders, commitState, showToast],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus): ActionResult => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };

      const clock = getNowClock();
      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            status,
            hasPendingAddon: status === 'preparing' ? order.hasPendingAddon : false,
            completedAt: status === 'completed' ? clock : order.completedAt,
          };
        }),
      }));
      return { ok: true };
    },
    [state.orders, commitState],
  );

  const settleOrderModification = useCallback(
    (input: SettleModificationInput): ActionResult<Order> => {
      const target = state.orders.find((o) => o.id === input.orderId);
      if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };
      if (target.status === 'completed' || target.status === 'cancelled') {
        return {
          ok: false,
          error: 'Pesanan selesai tidak menggunakan ubah; gunakan + Tambahan.',
        };
      }
      if (input.nextItems.length === 0) {
        return { ok: false, error: 'Minimal harus ada 1 item dalam pesanan.' };
      }

      const newTotal = getItemsTotal(input.nextItems);
      const previousPaid = target.totalPaid;
      const diff = newTotal - previousPaid;
      const clock = getNowClock();

      let logEntry: PaymentLogEntry | null = null;
      let modNote = 'Rincian diperbarui';

      if (diff > 0) {
        const valid = validatePaymentInput(diff, input);
        if (!valid.ok) {
          return { ok: false, error: valid.error };
        }
        logEntry = {
          id: makeId('pl'),
          kind: 'adjustment_pay',
          method: input.method,
          amount: diff,
          cashReceived: input.method === 'cash' ? input.cashReceived : undefined,
          changeAmount: input.method === 'cash' ? valid.change : undefined,
          qrisVerified: input.method === 'qris' ? true : undefined,
          paidAt: clock,
          note: `Kurang bayar ${formatRupiah(diff)}`,
        };
        modNote = `Kurang bayar +${formatRupiah(diff)} lunas`;
      } else if (diff < 0) {
        const refundAmount = Math.abs(diff);
        logEntry = {
          id: makeId('pl'),
          kind: 'adjustment_refund',
          method: 'cash',
          amount: refundAmount,
          paidAt: clock,
          note: `Kembalian kelebihan ${formatRupiah(refundAmount)}`,
        };
        modNote = `Kelebihan bayar · Kembalian ${formatRupiah(refundAmount)}`;
      }

      const updatedOrder: Order = {
        ...target,
        items: input.nextItems,
        totalPaid: newTotal,
        isModified: true,
        modifiedAt: clock,
        modificationNote: modNote,
        paymentLog: logEntry ? [...target.paymentLog, logEntry] : target.paymentLog,
        payment: target.payment
          ? {
              ...target.payment,
              totalAmount: newTotal,
              paidAt: clock,
            }
          : {
              method: input.method,
              totalAmount: newTotal,
              paidAt: clock,
            },
      };

      const labelPart = target.customerLabel
        ? `${target.location} · ${target.customerLabel}`
        : target.location;
      const newAlert: GlobalAlert = {
        id: makeId('alert'),
        orderId: target.id,
        orderNumber: target.orderNumber,
        location: target.location,
        customerLabel: target.customerLabel,
        diff,
        createdAt: clock,
        message: `Pesanan ${formatOrderCode(target.orderNumber)} (${labelPart}) diubah — ${modNote}.`,
      };

      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === target.id ? updatedOrder : o)),
        alerts: [newAlert, ...prev.alerts.filter((a) => a.orderId !== target.id)].slice(0, 5),
      }));

      showToast(
        `Pesanan ${formatOrderCode(target.orderNumber)} diubah.`,
        'warning',
      );
      return { ok: true, data: updatedOrder };
    },
    [state.orders, commitState, showToast],
  );

  const settleOrderAddon = useCallback(
    (input: SettleAddonInput): ActionResult<Order> => {
      const target = state.orders.find((o) => o.id === input.orderId);
      if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };

      const entries = Object.entries(input.itemsMap).filter(([, qty]) => qty > 0);
      if (entries.length === 0) {
        return { ok: false, error: 'Pilih minimal 1 item tambahan.' };
      }

      const clock = getNowClock();
      const addedLines: OrderLineItem[] = [];
      for (const [menuId, qty] of entries) {
        const menuItem = state.menu.find((m) => m.id === menuId);
        if (!menuItem || !menuItem.available) continue;
        addedLines.push({
          id: makeId('oi'),
          menuItemId: menuItem.id,
          name: menuItem.name,
          unitPrice: menuItem.price,
          quantity: qty,
          note: input.note?.trim() ? input.note.trim() : undefined,
          batch: 'addon',
          addedAt: clock,
        });
      }

      if (addedLines.length === 0) {
        return { ok: false, error: 'Item tambahan yang dipilih sedang habis.' };
      }

      const addonTotal = getItemsTotal(addedLines);
      const valid = validatePaymentInput(addonTotal, input);
      if (!valid.ok) {
        return { ok: false, error: valid.error };
      }

      const addonLog: PaymentLogEntry = {
        id: makeId('pl'),
        kind: 'addon',
        method: input.method,
        amount: addonTotal,
        cashReceived: input.method === 'cash' ? input.cashReceived : undefined,
        changeAmount: input.method === 'cash' ? valid.change : undefined,
        qrisVerified: input.method === 'qris' ? true : undefined,
        paidAt: clock,
        note: `Tambahan ${addedLines.reduce((s, l) => s + l.quantity, 0)} item`,
      };

      const nextTotalPaid = target.totalPaid + addonTotal;
      const updatedOrder: Order = {
        ...target,
        status: 'preparing',
        items: [...target.items, ...addedLines],
        hasPendingAddon: true,
        addonAddedLabel: 'Baru saja',
        totalPaid: nextTotalPaid,
        paymentLog: [...target.paymentLog, addonLog],
        payment: target.payment
          ? {
              ...target.payment,
              totalAmount: nextTotalPaid,
              paidAt: clock,
            }
          : {
              method: input.method,
              totalAmount: nextTotalPaid,
              paidAt: clock,
            },
      };

      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === target.id ? updatedOrder : o)),
      }));

      showToast(
        `Tambahan ${formatOrderCode(target.orderNumber)} lunas & masuk tab Tambahan.`,
        'success',
      );
      return { ok: true, data: updatedOrder };
    },
    [state.orders, state.menu, commitState, showToast],
  );

  const cancelOrder = useCallback(
    (orderId: string): ActionResult => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: 'Pesanan tidak ditemukan.' };

      commitState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId
            ? { ...order, status: 'cancelled', hasPendingAddon: false }
            : order,
        ),
        alerts: prev.alerts.filter((a) => a.orderId !== orderId),
      }));

      showToast(`Pesanan ${formatOrderCode(target.orderNumber)} dibatalkan.`, 'warning');
      return { ok: true };
    },
    [state.orders, commitState, showToast],
  );

  const addMenuItem = useCallback(
    (input: AddMenuInput): ActionResult<MenuItem> => {
      if (state.session?.role !== 'owner') {
        return { ok: false, error: 'Khusus Pemilik: Verifikasi PIN diperlukan (UC-06).' };
      }
      const cleanName = input.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama menu tidak boleh kosong.' };
      }
      const duplicate = state.menu.some(
        (m) => m.name.trim().toLowerCase() === cleanName.toLowerCase(),
      );
      if (duplicate) {
        return { ok: false, error: 'Nama menu sudah terdaftar di daftar menu.' };
      }
      if (!Number.isFinite(input.price) || input.price <= 0) {
        return { ok: false, error: 'Harga satuan harus lebih dari Rp0.' };
      }

      const newItem: MenuItem = {
        id: makeId('menu'),
        code: deriveMenuCode(cleanName),
        name: cleanName,
        category: input.category,
        price: Math.round(input.price),
        available: input.available,
        updatedAt: new Date().toISOString(),
      };

      commitState((prev) => ({
        ...prev,
        menu: [...prev.menu, newItem],
      }));
      showToast(`Menu "${newItem.name}" berhasil ditambahkan.`, 'success');
      return { ok: true, data: newItem };
    },
    [state.session?.role, state.menu, commitState, showToast],
  );

  const updateMenuItem = useCallback(
    (input: UpdateMenuInput): ActionResult<MenuItem> => {
      if (state.session?.role !== 'owner') {
        return { ok: false, error: 'Khusus Pemilik: Verifikasi PIN diperlukan (UC-06).' };
      }
      const existing = state.menu.find((m) => m.id === input.id);
      if (!existing) {
        return { ok: false, error: 'Menu tidak ditemukan.' };
      }
      const cleanName = input.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama menu tidak boleh kosong.' };
      }
      const duplicate = state.menu.some(
        (m) => m.id !== input.id && m.name.trim().toLowerCase() === cleanName.toLowerCase(),
      );
      if (duplicate) {
        return { ok: false, error: 'Nama menu sudah digunakan item lain.' };
      }
      if (!Number.isFinite(input.price) || input.price <= 0) {
        return { ok: false, error: 'Harga satuan harus lebih dari Rp0.' };
      }

      const updated: MenuItem = {
        ...existing,
        code: deriveMenuCode(cleanName),
        name: cleanName,
        category: input.category,
        price: Math.round(input.price),
        available: input.available,
        updatedAt: new Date().toISOString(),
      };

      commitState((prev) => {
        const nextQuantities = { ...prev.draft.quantities };
        if (!updated.available) {
          delete nextQuantities[updated.id];
        }
        return {
          ...prev,
          menu: prev.menu.map((m) => (m.id === updated.id ? updated : m)),
          draft: { ...prev.draft, quantities: nextQuantities },
        };
      });
      showToast(`Perubahan menu "${updated.name}" disimpan.`, 'success');
      return { ok: true, data: updated };
    },
    [state.session?.role, state.menu, commitState, showToast],
  );

  const toggleMenuAvailability = useCallback(
    (menuId: string): ActionResult<MenuItem> => {
      if (state.session?.role !== 'owner') {
        return { ok: false, error: 'Khusus Pemilik: Verifikasi PIN diperlukan (UC-06).' };
      }
      const existing = state.menu.find((m) => m.id === menuId);
      if (!existing) {
        return { ok: false, error: 'Menu tidak ditemukan.' };
      }
      const updated: MenuItem = {
        ...existing,
        available: !existing.available,
        updatedAt: new Date().toISOString(),
      };

      commitState((prev) => {
        const nextQuantities = { ...prev.draft.quantities };
        if (!updated.available) {
          delete nextQuantities[updated.id];
        }
        return {
          ...prev,
          menu: prev.menu.map((m) => (m.id === updated.id ? updated : m)),
          draft: { ...prev.draft, quantities: nextQuantities },
        };
      });

      showToast(
        updated.available
          ? `"${updated.name}" kembali tersedia.`
          : `"${updated.name}" ditandai habis.`,
        updated.available ? 'success' : 'warning',
      );
      return { ok: true, data: updated };
    },
    [state.session?.role, state.menu, commitState, showToast],
  );

  const resetSimulation = useCallback(() => {
    setIsResetting(true);
    commitState((prev) => ({
      version: 2,
      nextOrderNumber: 4,
      menu: createInitialMenu(),
      orders: createInitialOrders(),
      alerts: [],
      draft: createEmptyDraft(),
      session: prev.session,
    }));
    window.setTimeout(() => {
      setIsResetting(false);
      showToast('Simulasi antrean & menu direset ke awal.', 'info');
    }, 280);
  }, [commitState, showToast]);

  const value = useMemo<PosContextValue>(
    () => ({
      state,
      toasts,
      storageError,
      isResetting,
      showToast,
      dismissToast,
      dismissAlert,
      dismissAllAlerts,
      retryPersist,
      clearStorageError,
      login,
      verifyOwnerPin,
      switchToCashier,
      logout,
      updateDraft,
      setDraftItemQuantity,
      toggleDraftFlavorNote,
      resetDraft,
      createPaidOrderFromDraft,
      advanceOrderStatus,
      updateOrderStatus,
      settleOrderModification,
      settleOrderAddon,
      cancelOrder,
      addMenuItem,
      updateMenuItem,
      toggleMenuAvailability,
      resetSimulation,
    }),
    [
      state,
      toasts,
      storageError,
      isResetting,
      showToast,
      dismissToast,
      dismissAlert,
      dismissAllAlerts,
      retryPersist,
      clearStorageError,
      login,
      verifyOwnerPin,
      switchToCashier,
      logout,
      updateDraft,
      setDraftItemQuantity,
      toggleDraftFlavorNote,
      resetDraft,
      createPaidOrderFromDraft,
      advanceOrderStatus,
      updateOrderStatus,
      settleOrderModification,
      settleOrderAddon,
      cancelOrder,
      addMenuItem,
      updateMenuItem,
      toggleMenuAvailability,
      resetSimulation,
    ],
  );

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos(): PosContextValue {
  const ctx = useContext(PosContext);
  if (!ctx) {
    throw new Error('usePos must be used within a PosProvider');
  }
  return ctx;
}
