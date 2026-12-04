import type { MenuItem, Order, OrderDraft, PosState } from '@/types/pos';

export const DEMO_ACCOUNTS = {
  cashier: {
    username: 'kasir_ade',
    password: 'kasir123',
    displayName: 'Pengelola Pesanan',
  },
  owner: {
    username: 'pemilik_ade',
    pin: '123456',
    displayName: 'Pemilik (Mang Ade)',
  },
} as const;

export const FLAVOR_NOTE_PRESETS = [
  'Pedas Sedang',
  'Tanpa Seledri',
  'Kuah Dipisah',
  'Tanpa Bawang',
] as const;

export const SERVICE_LOCATIONS = [
  'Meja 1',
  'Meja 2',
  'Meja 3',
  'Bawa Pulang',
] as const;

export function createInitialMenu(): MenuItem[] {
  const ts = '2026-12-05T11:00:00+07:00';
  return [
    {
      id: 'mb-biasa',
      code: 'MB',
      name: 'Mie Bakso Biasa',
      category: 'paket',
      price: 10000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'mb-ceker',
      code: 'MC',
      name: 'Mie Bakso + Ceker',
      category: 'paket',
      price: 12000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'mb-tulang',
      code: 'MT',
      name: 'Mie Bakso + Tulang',
      category: 'paket',
      price: 13000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'mb-jumbo',
      code: 'MJ',
      name: 'Mie Bakso Jumbo',
      category: 'paket',
      price: 15000,
      available: false,
      updatedAt: ts,
    },
    {
      id: 'mb-anak',
      code: 'MA',
      name: 'Mie Bakso Porsi Anak',
      category: 'paket',
      price: 7000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-bakso-kecil',
      code: 'BK',
      name: 'Bakso Kecil (2)',
      category: 'topping',
      price: 3000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-ekstra-bakso',
      code: 'EB',
      name: 'Ekstra Bakso (3 butir)',
      category: 'topping',
      price: 5000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-ceker',
      code: 'CK',
      name: 'Ceker Satuan (2 potong)',
      category: 'topping',
      price: 2000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-tulang',
      code: 'TL',
      name: 'Tulang Sapi Satuan',
      category: 'topping',
      price: 3000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-tetelan',
      code: 'TT',
      name: 'Tetelan Sapi',
      category: 'topping',
      price: 3000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'tp-cilok',
      code: 'CL',
      name: 'Cilok Kuah',
      category: 'topping',
      price: 5000,
      available: true,
      updatedAt: ts,
    },
    {
      id: 'mn-kerupuk',
      code: 'KR',
      name: 'Kerupuk / Sukro',
      category: 'minuman',
      price: 2000,
      available: true,
      updatedAt: ts,
    },
  ];
}

export function createInitialOrders(): Order[] {
  return [
    {
      id: 'ord-01',
      orderNumber: 1,
      location: 'Meja 2',
      customerLabel: '',
      createdAt: '12:10',
      status: 'preparing',
      hasPendingAddon: true,
      addonAddedLabel: '+2 menit',
      totalPaid: 37000,
      items: [
        {
          id: 'oi-01-1',
          menuItemId: 'mb-biasa',
          name: 'Mie Bakso Biasa',
          unitPrice: 10000,
          quantity: 1,
          note: 'Standar',
          batch: 'initial',
          addedAt: '12:10',
        },
        {
          id: 'oi-01-2',
          menuItemId: 'mb-tulang',
          name: 'Mie Bakso + Tulang',
          unitPrice: 13000,
          quantity: 1,
          batch: 'initial',
          addedAt: '12:10',
        },
        {
          id: 'oi-01-3',
          menuItemId: 'mb-ceker',
          name: 'Mie Bakso + Ceker',
          unitPrice: 12000,
          quantity: 1,
          note: 'Pedas',
          batch: 'addon',
          addedAt: '12:12',
        },
        {
          id: 'oi-01-4',
          menuItemId: 'mn-kerupuk',
          name: 'Kerupuk / Sukro',
          unitPrice: 2000,
          quantity: 1,
          batch: 'addon',
          addedAt: '12:12',
        },
      ],
      payment: {
        method: 'cash',
        totalAmount: 37000,
        cashReceived: 50000,
        changeAmount: 13000,
        paidAt: '12:10',
      },
      paymentLog: [
        {
          id: 'pl-01-1',
          kind: 'initial',
          method: 'cash',
          amount: 23000,
          cashReceived: 25000,
          changeAmount: 2000,
          paidAt: '12:10',
        },
        {
          id: 'pl-01-2',
          kind: 'addon',
          method: 'cash',
          amount: 14000,
          cashReceived: 15000,
          changeAmount: 1000,
          paidAt: '12:12',
          note: 'Tambahan awal',
        },
      ],
    },
    {
      id: 'ord-02',
      orderNumber: 2,
      location: 'Bawa Pulang',
      customerLabel: 'Jaket biru',
      createdAt: '12:12',
      status: 'preparing',
      hasPendingAddon: false,
      totalPaid: 20000,
      items: [
        {
          id: 'oi-02-1',
          menuItemId: 'mb-biasa',
          name: 'Mie Bakso Biasa',
          unitPrice: 10000,
          quantity: 2,
          note: '1 pedas, 1 tanpa seledri',
          batch: 'initial',
          addedAt: '12:12',
        },
      ],
      payment: {
        method: 'cash',
        totalAmount: 20000,
        cashReceived: 20000,
        changeAmount: 0,
        paidAt: '12:12',
      },
      paymentLog: [
        {
          id: 'pl-02-1',
          kind: 'initial',
          method: 'cash',
          amount: 20000,
          cashReceived: 20000,
          changeAmount: 0,
          paidAt: '12:12',
        },
      ],
    },
    {
      id: 'ord-03',
      orderNumber: 3,
      location: 'Bawa Pulang',
      customerLabel: 'Hoodie Merah',
      createdAt: '12:14',
      status: 'served',
      hasPendingAddon: false,
      totalPaid: 30000,
      items: [
        {
          id: 'oi-03-1',
          menuItemId: 'mb-biasa',
          name: 'Mie Bakso Biasa',
          unitPrice: 10000,
          quantity: 3,
          note: '2 pedas, 1 tanpa seledri',
          batch: 'initial',
          addedAt: '12:14',
        },
      ],
      payment: {
        method: 'qris',
        totalAmount: 30000,
        qrisVerified: true,
        paidAt: '12:14',
      },
      paymentLog: [
        {
          id: 'pl-03-1',
          kind: 'initial',
          method: 'qris',
          amount: 30000,
          qrisVerified: true,
          paidAt: '12:14',
        },
      ],
    },
    {
      id: 'ord-00',
      orderNumber: 0,
      location: 'Meja 1',
      customerLabel: '',
      createdAt: '11:55',
      status: 'completed',
      completedAt: '12:05',
      hasPendingAddon: false,
      totalPaid: 22000,
      items: [
        {
          id: 'oi-00-1',
          menuItemId: 'mb-biasa',
          name: 'Mie Bakso Biasa',
          unitPrice: 10000,
          quantity: 1,
          batch: 'initial',
          addedAt: '11:50',
        },
        {
          id: 'oi-00-2',
          menuItemId: 'mb-ceker',
          name: 'Mie Bakso + Ceker',
          unitPrice: 12000,
          quantity: 1,
          batch: 'initial',
          addedAt: '11:50',
        },
      ],
      payment: {
        method: 'qris',
        totalAmount: 22000,
        qrisVerified: true,
        paidAt: '11:55',
      },
      paymentLog: [
        {
          id: 'pl-00-1',
          kind: 'initial',
          method: 'qris',
          amount: 22000,
          qrisVerified: true,
          paidAt: '11:55',
        },
      ],
    },
  ];
}

export function createEmptyDraft(): OrderDraft {
  return {
    location: 'Meja 2',
    customerLabel: '',
    quantities: {},
    flavorNotes: [],
    customNote: '',
  };
}

export function createInitialPosState(): PosState {
  return {
    version: 2,
    nextOrderNumber: 4,
    menu: createInitialMenu(),
    orders: createInitialOrders(),
    alerts: [],
    draft: createEmptyDraft(),
    session: null,
  };
}
