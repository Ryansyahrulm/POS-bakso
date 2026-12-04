import { useMemo, useState } from 'react';
import navAntreanActiveIcon from '@/assets/icons/nav-antrean-active.svg';
import navAntreanIcon from '@/assets/icons/nav-antrean.svg';
import navMenuActiveIcon from '@/assets/icons/nav-menu-active.svg';
import navMenuIcon from '@/assets/icons/nav-menu.svg';
import navRiwayatActiveIcon from '@/assets/icons/nav-riwayat-active.svg';
import navRiwayatIcon from '@/assets/icons/nav-riwayat.svg';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { usePos } from '@/context/PosContext';
import { AuthModal, type AuthModalIntent } from '@/features/auth/AuthModal';
import { HistoryPanel } from '@/features/history/HistoryPanel';
import { MenuFormModal } from '@/features/menu/MenuFormModal';
import { MenuManagementPanel } from '@/features/menu/MenuManagementPanel';
import { OrderConfirmModal } from '@/features/order-entry/OrderConfirmModal';
import { OrderEntryPanel } from '@/features/order-entry/OrderEntryPanel';
import { SaveErrorView } from '@/features/order-entry/SaveErrorView';
import { PaymentSuccessView } from '@/features/payment/PaymentSuccessView';
import {
  PaymentView,
  type PaymentSuccessPayload,
} from '@/features/payment/PaymentView';
import { AddItemSheet } from '@/features/queue/AddItemSheet';
import { OrderDetailView } from '@/features/queue/OrderDetailView';
import { OrderEditModal } from '@/features/queue/OrderEditModal';
import {
  OrderQueuePanel,
  type QueueFilter,
} from '@/features/queue/OrderQueuePanel';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import type { MenuItem, OrderLineItem, PaymentIntent } from '@/types/pos';
import styles from './AppShell.module.css';

type DesktopTab = 'cashier' | 'management';
type MobileTab = 'antrean' | 'menu' | 'riwayat';
type MobileSubView = 'main' | 'order-entry' | 'order-detail' | 'save-error';

export function AppShell() {
  const { state, advanceOrderStatus, clearStorageError } = usePos();
  const isDesktop = useIsDesktop();

  const [desktopTab, setDesktopTab] = useState<DesktopTab>('cashier');
  const [mobileTab, setMobileTab] = useState<MobileTab>('antrean');
  const [mobileSubView, setMobileSubView] = useState<MobileSubView>('main');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [desktopEditOpen, setDesktopEditOpen] = useState(false);
  const [addonSheetOrderId, setAddonSheetOrderId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntent | null>(null);
  const [successPayload, setSuccessPayload] = useState<PaymentSuccessPayload | null>(
    null,
  );

  const [menuFormOpen, setMenuFormOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);

  const [authModal, setAuthModal] = useState<{
    open: boolean;
    intent: AuthModalIntent;
    pendingAction: (() => void) | null;
  }>({
    open: false,
    intent: 'switch-role',
    pendingAction: null,
  });

  const isOwner = state.session?.role === 'owner';

  const selectedOrder = useMemo(
    () => state.orders.find((o) => o.id === selectedOrderId) ?? null,
    [state.orders, selectedOrderId],
  );

  const addonTargetOrder = useMemo(
    () => state.orders.find((o) => o.id === addonSheetOrderId) ?? null,
    [state.orders, addonSheetOrderId],
  );

  const openRoleSwitcher = () => {
    setAuthModal({
      open: true,
      intent: 'switch-role',
      pendingAction: null,
    });
  };

  const requireOwnerAccess = (pendingAction: () => void) => {
    setAuthModal({
      open: true,
      intent: 'owner-gate',
      pendingAction,
    });
  };

  const handleEditOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    if (isDesktop) {
      setDesktopEditOpen(true);
    } else {
      setMobileSubView('order-detail');
    }
  };

  const handleAdvanceStatus = (orderId: string) => {
    advanceOrderStatus(orderId);
  };

  const handleAddAddon = (orderId: string) => {
    setAddonSheetOrderId(orderId);
  };

  const handleFocusOrderFromAlert = (orderId: string) => {
    setDesktopTab('cashier');
    setMobileTab('antrean');
    setMobileSubView('main');
    setQueueFilter('all');
    setSelectedOrderId(orderId);
    window.setTimeout(() => {
      const el = document.querySelector(`[data-order-id="${orderId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleProceedNewOrderPayment = () => {
    setConfirmOpen(false);
    setPaymentIntent({ kind: 'new-order' });
  };

  const handleProceedEditSettlement = (
    orderId: string,
    nextItems: OrderLineItem[],
    newTotal: number,
  ) => {
    const ord = state.orders.find((o) => o.id === orderId);
    if (!ord) return;
    setDesktopEditOpen(false);
    setMobileSubView('main');
    setPaymentIntent({
      kind: 'edit-settlement',
      orderId,
      nextItems,
      previousPaid: ord.totalPaid,
      newTotal,
    });
  };

  const handleProceedAddonPayment = (
    orderId: string,
    itemsMap: Record<string, number>,
    note: string,
    addonTotal: number,
  ) => {
    setAddonSheetOrderId(null);
    setPaymentIntent({
      kind: 'addon',
      orderId,
      itemsMap,
      note,
      addonTotal,
    });
  };

  const handleOpenAddMenu = () => {
    setEditingMenuItem(null);
    setMenuFormOpen(true);
  };

  const handleOpenEditMenu = (item: MenuItem) => {
    setEditingMenuItem(item);
    setMenuFormOpen(true);
  };

  const handleDesktopTabChange = (next: DesktopTab) => {
    setDesktopTab(next);
    setMobileTab(next === 'cashier' ? 'antrean' : 'menu');
    setMobileSubView('main');
  };

  const handleMobileTabChange = (next: MobileTab) => {
    setMobileTab(next);
    setMobileSubView('main');
    setDesktopTab(next === 'antrean' ? 'cashier' : 'management');
  };

  const handleCloseSuccess = () => {
    const kind = successPayload?.kind;
    setSuccessPayload(null);
    setSelectedOrderId(null);
    setDesktopTab('cashier');
    setMobileTab('antrean');
    setMobileSubView('main');
    if (kind === 'addon') {
      setQueueFilter('addon');
    } else {
      setQueueFilter('all');
    }
  };

  const handleViewHistoryFromSuccess = () => {
    setSuccessPayload(null);
    setSelectedOrderId(null);
    setDesktopTab('management');
    setMobileTab('riwayat');
    setMobileSubView('main');
  };

  const mobileHeaderTitle =
    mobileTab === 'antrean'
      ? 'Mie Bakso Mang Ade'
      : mobileTab === 'menu'
        ? 'Kelola Menu & Harga'
        : 'Riwayat Hari Ini';

  const mobileHeaderSubtitle =
    mobileTab === 'antrean'
      ? 'Cabang Mugarsari · Tunai & QRIS'
      : mobileTab === 'menu'
        ? 'Khusus Pemilik · Aktif di layar Catat'
        : 'Cabang Mugarsari · Rekap transaksi selesai';

  const renderMobileFullScreen = () => {
    if (successPayload) {
      return (
        <PaymentSuccessView
          open={true}
          payload={successPayload}
          onReturnQueue={handleCloseSuccess}
          onViewHistory={handleViewHistoryFromSuccess}
        />
      );
    }

    if (paymentIntent) {
      return (
        <PaymentView
          open={true}
          intent={paymentIntent}
          onClose={() => setPaymentIntent(null)}
          onSuccess={(payload) => {
            setPaymentIntent(null);
            setSuccessPayload(payload);
          }}
        />
      );
    }

    if (confirmOpen) {
      return (
        <OrderConfirmModal
          open={true}
          onClose={() => setConfirmOpen(false)}
          onProceedToPayment={handleProceedNewOrderPayment}
        />
      );
    }

    if (menuFormOpen) {
      return (
        <MenuFormModal
          open={true}
          editingItem={editingMenuItem}
          onClose={() => {
            setMenuFormOpen(false);
            setEditingMenuItem(null);
          }}
        />
      );
    }

    if (mobileSubView === 'save-error') {
      return (
        <SaveErrorView
          onBack={() => {
            clearStorageError();
            setMobileSubView('order-entry');
          }}
          onRecovered={() => {
            clearStorageError();
            setMobileSubView('main');
            setMobileTab('antrean');
          }}
        />
      );
    }

    if (mobileSubView === 'order-entry') {
      return (
        <OrderEntryPanel
          variant="mobile"
          onBack={() => setMobileSubView('main')}
          onReviewOrder={() => setConfirmOpen(true)}
        />
      );
    }

    if (mobileSubView === 'order-detail' && selectedOrder) {
      return (
        <OrderDetailView
          order={selectedOrder}
          onBack={() => {
            setMobileSubView('main');
            setSelectedOrderId(null);
          }}
          onProceedEditSettlement={(nextItems, newTotal) =>
            handleProceedEditSettlement(selectedOrder.id, nextItems, newTotal)
          }
        />
      );
    }

    return null;
  };

  if (!isDesktop) {
    const subScreen = renderMobileFullScreen();
    if (subScreen) {
      return (
        <>
          {subScreen}
          <AuthModal
            open={authModal.open}
            intent={authModal.intent}
            onClose={() =>
              setAuthModal((prev) => ({ ...prev, open: false, pendingAction: null }))
            }
            onOwnerVerified={() => {
              const fn = authModal.pendingAction;
              if (fn) fn();
            }}
          />
        </>
      );
    }

    return (
      <div className={styles.mobileApp}>
        <header className={styles.mobileHeader}>
          <div className={styles.mobileBrand}>
            <BrandLogo size="sm" />
            <div className={styles.mobileTitleWrap}>
              <h1 className={styles.mobileTitle}>{mobileHeaderTitle}</h1>
              <p className={styles.mobileSubtitle}>{mobileHeaderSubtitle}</p>
            </div>
          </div>

          <div className={styles.mobileHeaderActions}>
            {mobileTab === 'antrean' ? (
              <button
                type="button"
                className={`${styles.mobileRoleBadge} ${
                  isOwner ? styles.mobileRoleOwner : styles.mobileRoleOpen
                }`}
                onClick={openRoleSwitcher}
                title="Klik untuk ganti peran atau keluar"
              >
                {isOwner ? 'Pemilik' : 'Buka'}
              </button>
            ) : mobileTab === 'menu' ? (
              <button
                type="button"
                className={`${styles.mobileRoleBadge} ${
                  isOwner ? styles.mobileRoleOwner : styles.mobileRoleCashier
                }`}
                onClick={openRoleSwitcher}
              >
                {isOwner ? 'Pemilik' : 'Kasir'}
              </button>
            ) : null}
          </div>
        </header>

        <main className={styles.mobileMain}>
          <div className={styles.mobileAlertWrap}>
            <OrderAlertBanner onFocusOrder={handleFocusOrderFromAlert} />
          </div>

          {mobileTab === 'antrean' && (
            <OrderQueuePanel
              variant="mobile"
              filter={queueFilter}
              onFilterChange={setQueueFilter}
              onEditOrder={handleEditOrder}
              onAdvanceStatus={handleAdvanceStatus}
              onAddAddon={handleAddAddon}
              onCreateNewOrder={() => setMobileSubView('order-entry')}
            />
          )}

          {mobileTab === 'menu' && (
            <MenuManagementPanel
              variant="mobile"
              onRequireOwner={requireOwnerAccess}
              onOpenAddMenu={handleOpenAddMenu}
              onOpenEditMenu={handleOpenEditMenu}
            />
          )}

          {mobileTab === 'riwayat' && <HistoryPanel variant="mobile" />}
        </main>

        <nav className={styles.bottomNav} aria-label="Navigasi utama">
          <button
            type="button"
            className={styles.bottomNavItem}
            onClick={() => handleMobileTabChange('antrean')}
            aria-current={mobileTab === 'antrean' ? 'page' : undefined}
          >
            <span
              className={`${styles.bottomNavPill} ${
                mobileTab === 'antrean' ? styles.bottomNavPillActive : ''
              }`}
            >
              <img
                src={mobileTab === 'antrean' ? navAntreanActiveIcon : navAntreanIcon}
                alt=""
                width={20}
                height={20}
              />
            </span>
            <span
              className={`${styles.bottomNavLabel} ${
                mobileTab === 'antrean' ? styles.bottomNavLabelActive : ''
              }`}
            >
              Antrean
            </span>
          </button>

          <button
            type="button"
            className={styles.bottomNavItem}
            onClick={() => handleMobileTabChange('menu')}
            aria-current={mobileTab === 'menu' ? 'page' : undefined}
          >
            <span
              className={`${styles.bottomNavPill} ${
                mobileTab === 'menu' ? styles.bottomNavPillActive : ''
              }`}
            >
              <img
                src={mobileTab === 'menu' ? navMenuActiveIcon : navMenuIcon}
                alt=""
                width={20}
                height={20}
              />
            </span>
            <span
              className={`${styles.bottomNavLabel} ${
                mobileTab === 'menu' ? styles.bottomNavLabelActive : ''
              }`}
            >
              Menu
            </span>
          </button>

          <button
            type="button"
            className={styles.bottomNavItem}
            onClick={() => handleMobileTabChange('riwayat')}
            aria-current={mobileTab === 'riwayat' ? 'page' : undefined}
          >
            <span
              className={`${styles.bottomNavPill} ${
                mobileTab === 'riwayat' ? styles.bottomNavPillActive : ''
              }`}
            >
              <img
                src={mobileTab === 'riwayat' ? navRiwayatActiveIcon : navRiwayatIcon}
                alt=""
                width={20}
                height={20}
              />
            </span>
            <span
              className={`${styles.bottomNavLabel} ${
                mobileTab === 'riwayat' ? styles.bottomNavLabelActive : ''
              }`}
            >
              Riwayat
            </span>
          </button>
        </nav>

        <AddItemSheet
          open={addonSheetOrderId !== null}
          order={addonTargetOrder}
          mode="addon-completed"
          onClose={() => setAddonSheetOrderId(null)}
          onProceedAddonPayment={(itemsMap, note, addonTotal) => {
            if (addonTargetOrder) {
              handleProceedAddonPayment(addonTargetOrder.id, itemsMap, note, addonTotal);
            }
          }}
        />

        <AuthModal
          open={authModal.open}
          intent={authModal.intent}
          onClose={() =>
            setAuthModal((prev) => ({ ...prev, open: false, pendingAction: null }))
          }
          onOwnerVerified={() => {
            const fn = authModal.pendingAction;
            if (fn) fn();
          }}
        />
      </div>
    );
  }

  return (
    <div className={styles.desktopApp}>
      <header className={styles.desktopHeader}>
        <div className={styles.desktopHeaderInner}>
          <div className={styles.desktopBrand}>
            <BrandLogo size="sm" />
            <div>
              <h1 className={styles.desktopTitle}>Mie Bakso Mang Ade</h1>
              <p className={styles.desktopSubtitle}>
                {desktopTab === 'cashier'
                  ? 'Cabang Mugarsari · Kasir Web 2-Panel'
                  : 'Cabang Mugarsari · Stok Menu & Riwayat'}
              </p>
            </div>
          </div>

          <div className={styles.desktopControls}>
            <button
              type="button"
              className={`${styles.rolePill} ${
                isOwner ? styles.rolePillOwner : styles.rolePillCashier
              }`}
              onClick={openRoleSwitcher}
            >
              {isOwner
                ? 'Akses: Pemilik (Terverifikasi)'
                : 'Peran: Pengelola Pesanan'}
            </button>

            <nav className={styles.desktopNav} aria-label="Mode tampilan desktop">
              <button
                type="button"
                className={`${styles.navTab} ${
                  desktopTab === 'cashier' ? styles.navTabActive : ''
                }`}
                onClick={() => handleDesktopTabChange('cashier')}
              >
                Antrean &amp; Kasir
              </button>
              <button
                type="button"
                className={`${styles.navTab} ${
                  desktopTab === 'management' ? styles.navTabActive : ''
                }`}
                onClick={() => handleDesktopTabChange('management')}
              >
                Stok Menu &amp; Riwayat
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className={styles.desktopMain}>
        <div className={styles.desktopAlertWrap}>
          <OrderAlertBanner onFocusOrder={handleFocusOrderFromAlert} />
        </div>

        {desktopTab === 'cashier' ? (
          <div className={styles.twoPanelGrid}>
            <OrderQueuePanel
              variant="desktop"
              filter={queueFilter}
              onFilterChange={setQueueFilter}
              onEditOrder={handleEditOrder}
              onAdvanceStatus={handleAdvanceStatus}
              onAddAddon={handleAddAddon}
            />
            <OrderEntryPanel
              variant="desktop"
              onReviewOrder={() => setConfirmOpen(true)}
            />
          </div>
        ) : (
          <div className={styles.twoPanelGrid}>
            <MenuManagementPanel
              variant="desktop"
              onRequireOwner={requireOwnerAccess}
              onOpenAddMenu={handleOpenAddMenu}
              onOpenEditMenu={handleOpenEditMenu}
            />
            <HistoryPanel variant="desktop" />
          </div>
        )}
      </main>

      {/* Desktop Modals */}
      <AuthModal
        open={authModal.open}
        intent={authModal.intent}
        onClose={() =>
          setAuthModal((prev) => ({ ...prev, open: false, pendingAction: null }))
        }
        onOwnerVerified={() => {
          const fn = authModal.pendingAction;
          if (fn) fn();
        }}
      />

      <OrderConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onProceedToPayment={handleProceedNewOrderPayment}
      />

      <OrderEditModal
        open={desktopEditOpen}
        order={selectedOrder}
        onClose={() => setDesktopEditOpen(false)}
        onProceedEditSettlement={(nextItems, newTotal) => {
          if (selectedOrder) {
            handleProceedEditSettlement(selectedOrder.id, nextItems, newTotal);
          }
        }}
      />

      <AddItemSheet
        open={addonSheetOrderId !== null}
        order={addonTargetOrder}
        mode="addon-completed"
        onClose={() => setAddonSheetOrderId(null)}
        onProceedAddonPayment={(itemsMap, note, addonTotal) => {
          if (addonTargetOrder) {
            handleProceedAddonPayment(addonTargetOrder.id, itemsMap, note, addonTotal);
          }
        }}
      />

      <PaymentView
        open={paymentIntent !== null}
        intent={paymentIntent}
        onClose={() => setPaymentIntent(null)}
        onSuccess={(payload) => {
          setPaymentIntent(null);
          setSuccessPayload(payload);
        }}
      />

      <PaymentSuccessView
        open={successPayload !== null}
        payload={successPayload}
        onReturnQueue={handleCloseSuccess}
        onViewHistory={handleViewHistoryFromSuccess}
      />

      <MenuFormModal
        open={menuFormOpen}
        editingItem={editingMenuItem}
        onClose={() => {
          setMenuFormOpen(false);
          setEditingMenuItem(null);
        }}
      />
    </div>
  );
}
