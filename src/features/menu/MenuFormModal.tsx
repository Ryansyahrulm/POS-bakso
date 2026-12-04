import React, { useEffect, useState } from 'react';
import chevronLeftIcon from '@/assets/icons/chevron-left.svg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { usePos } from '@/context/PosContext';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import type { MenuCategory, MenuItem } from '@/types/pos';
import { formatRupiah, parseRupiahInput } from '@/utils/format';
import styles from './MenuFormModal.module.css';

interface MenuFormModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: MenuCategory; label: string }> = [
  { id: 'paket', label: 'Menu Paket' },
  { id: 'topping', label: 'Topping Satuan' },
  { id: 'minuman', label: 'Minuman & Lain' },
];

export function MenuFormModal({ open, editingItem, onClose }: MenuFormModalProps) {
  const { addMenuItem, updateMenuItem } = usePos();
  const isDesktop = useIsDesktop();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('minuman');
  const [priceText, setPriceText] = useState('');
  const [available, setAvailable] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPriceText(String(editingItem.price));
      setAvailable(editingItem.available);
    } else {
      setName('');
      setCategory('minuman');
      setPriceText('');
      setAvailable(true);
    }
    setError(null);
  }, [open, editingItem]);

  if (!open) return null;

  const isEdit = editingItem !== null;
  const parsedPrice = parseRupiahInput(priceText);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const res = isEdit
      ? updateMenuItem({
          id: editingItem.id,
          name,
          category,
          price: parsedPrice,
          available,
        })
      : addMenuItem({
          name,
          category,
          price: parsedPrice,
          available,
        });

    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan menu.');
      return;
    }
    onClose();
  };

  const handleDeactivateAction = () => {
    if (!editingItem) return;
    const res = updateMenuItem({
      id: editingItem.id,
      name,
      category,
      price: parsedPrice > 0 ? parsedPrice : editingItem.price,
      available: !editingItem.available,
    });
    if (!res.ok) {
      setError(res.error ?? 'Gagal mengubah status menu.');
      return;
    }
    onClose();
  };

  const formFields = (
    <form id="menu-uc06-form" onSubmit={handleSubmit} className={styles.form} noValidate>
      <label className={styles.fieldGroup}>
        <span className={styles.label}>Nama Menu</span>
        <input
          type="text"
          className={styles.input}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          placeholder="Contoh: Es Teh Manis"
          autoFocus
        />
      </label>

      <div className={styles.fieldGroup}>
        <span className={styles.label}>Kategori Menu</span>
        <div className={styles.catGrid} role="group" aria-label="Kategori Menu">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`${styles.catBtn} ${active ? styles.catBtnActive : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Harga Satuan (Rp)</span>
        <div className={styles.priceInputWrap}>
          <span className={styles.pricePrefix}>Rp</span>
          <input
            type="text"
            inputMode="numeric"
            className={styles.priceInput}
            value={priceText}
            onChange={(e) => {
              setPriceText(e.target.value.replace(/\D+/g, ''));
              setError(null);
            }}
            placeholder="4000"
          />
          {parsedPrice > 0 && (
            <span className={`${styles.pricePreview} tabular-nums`}>
              {formatRupiah(parsedPrice)}
            </span>
          )}
        </div>
        <span className={styles.helperText}>
          {isEdit
            ? `Harga sebelumnya: ${formatRupiah(editingItem.price)} · Pesanan lama tetap memakai harga saat pesanan dibuat.`
            : 'Validasi UC-06: nama menu unik (tidak kosong/duplikat) & harga > Rp0.'}
        </span>
      </label>

      <div
        className={`${styles.statusCard} ${
          available ? styles.statusCardGreen : styles.statusCardMuted
        }`}
      >
        <div>
          <span
            className={`${styles.statusTitle} ${
              available ? styles.statusTitleGreen : styles.statusTitleMuted
            }`}
          >
            {isEdit
              ? `Status Menu: ${available ? 'Tersedia' : 'Habis (Nonaktif)'}`
              : `Status Awal: ${available ? 'Tersedia' : 'Habis (Nonaktif)'}`}
          </span>
          <p className={styles.statusSub}>
            {available
              ? 'Tampil aktif di panel Catat Pesanan'
              : 'Disembunyikan dari opsi tambah di Catat Pesanan'}
          </p>
        </div>
        <ToggleSwitch
          checked={available}
          onChange={() => setAvailable((prev) => !prev)}
          label="Status ketersediaan menu"
        />
      </div>

      {error && (
        <p className={styles.errorBox} role="alert">
          {error}
        </p>
      )}

      {!isDesktop && (
        <div className={styles.infoAmber}>
          {isEdit
            ? 'Menu yang pernah dipakai pada transaksi tidak dihapus permanen—gunakan Nonaktifkan agar riwayat tetap utuh.'
            : 'Menu baru otomatis aktif di kategori pilihan pada perangkat kasir Mobile & Desktop.'}
        </div>
      )}
    </form>
  );

  if (!isDesktop) {
    return (
      <div className={styles.mobileScreen}>
        <header className={styles.mobileHeader}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={onClose}
            aria-label="Kembali"
          >
            <img src={chevronLeftIcon} alt="" width={20} height={20} />
          </button>
          <div className={styles.mobileHeaderText}>
            <h1 className={styles.mobileTitle}>
              {isEdit ? 'Ubah Menu & Harga' : 'Tambah Menu Baru'}
            </h1>
            <p className={styles.mobileSubtitle}>
              {isEdit
                ? `Khusus Pemilik · Mengubah ${editingItem.name}`
                : 'Khusus Pemilik · UC-06 Tambah Menu'}
            </p>
          </div>
          <Badge tone="green">Pemilik</Badge>
        </header>

        <div className={styles.mobileBody}>
          <OrderAlertBanner />
          <div className={styles.mobileCard}>{formFields}</div>
        </div>

        <footer className={styles.mobileFooter}>
          <Button type="submit" form="menu-uc06-form" variant="primary" size="lg" fullWidth>
            {isEdit ? 'Simpan Perubahan Menu' : 'Simpan Menu Baru'}
          </Button>
          {isEdit ? (
            <Button
              variant="dangerSoft"
              size="lg"
              fullWidth
              onClick={handleDeactivateAction}
            >
              {editingItem.available ? 'Nonaktifkan Menu (Habis)' : 'Aktifkan Kembali Menu'}
            </Button>
          ) : (
            <Button variant="outline" size="lg" fullWidth onClick={onClose}>
              Batal
            </Button>
          )}
        </footer>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={onClose} titleId="menu-form-title" maxWidth={520}>
      <div className={styles.dialog}>
        <div className={styles.dialogHeader}>
          <h2 id="menu-form-title" className={styles.dialogTitle}>
            {isEdit ? 'Ubah Menu & Harga (UC-06)' : 'Tambah Menu Baru (UC-06)'}
          </h2>
          <Badge tone="green">Khusus Pemilik</Badge>
        </div>

        <p className={styles.dialogSubtitle}>
          {isEdit
            ? `Mengedit item ${editingItem.name}. Pesanan lama tetap memakai harga saat pesanan dibuat.`
            : 'Tambahkan varian menu baru ke daftar kasir Mobile & Desktop.'}
        </p>

        {formFields}

        <div className={styles.dialogActions}>
          {isEdit ? (
            <Button variant="dangerSoft" onClick={handleDeactivateAction}>
              {editingItem.available ? 'Nonaktifkan Menu' : 'Aktifkan Menu'}
            </Button>
          ) : (
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
          )}
          <Button type="submit" form="menu-uc06-form" variant="primary" className={styles.flexOne}>
            {isEdit ? 'Simpan Perubahan' : 'Simpan Menu Baru'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
