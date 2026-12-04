import React, { useEffect, useState } from 'react';
import lockOwnerIcon from '@/assets/icons/lock-owner.svg';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { usePos } from '@/context/PosContext';
import { DEMO_ACCOUNTS } from '@/data/seed';
import styles from './AuthModal.module.css';

export type AuthModalIntent = 'switch-role' | 'owner-gate';

interface AuthModalProps {
  open: boolean;
  intent: AuthModalIntent;
  onClose: () => void;
  onOwnerVerified?: () => void;
}

export function AuthModal({
  open,
  intent,
  onClose,
  onOwnerVerified,
}: AuthModalProps) {
  const { state, verifyOwnerPin, switchToCashier, logout } = usePos();
  const [mode, setMode] = useState<'cashier' | 'owner'>('owner');
  const [username, setUsername] = useState<string>(DEMO_ACCOUNTS.owner.username);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (intent === 'owner-gate') {
      setMode('owner');
      setUsername(DEMO_ACCOUNTS.owner.username);
      setPin('');
      setError(null);
    } else {
      const currentIsOwner = state.session?.role === 'owner';
      setMode(currentIsOwner ? 'cashier' : 'owner');
      setUsername(
        currentIsOwner ? DEMO_ACCOUNTS.cashier.username : DEMO_ACCOUNTS.owner.username,
      );
      setPin('');
      setError(null);
    }
  }, [open, intent, state.session?.role]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === 'cashier') {
      switchToCashier();
      onClose();
      return;
    }

    const res = verifyOwnerPin(pin);
    if (!res.ok) {
      setError(res.error ?? 'PIN Pemilik salah.');
      return;
    }
    onClose();
    if (onOwnerVerified) {
      onOwnerVerified();
    }
  };

  return (
    <Modal open={open} onClose={onClose} titleId="auth-modal-title" maxWidth={520}>
      <div className={styles.container}>
        <div className={styles.headerRow}>
          {intent === 'owner-gate' && (
            <div className={styles.lockBox} aria-hidden="true">
              <img src={lockOwnerIcon} alt="" width={20} height={20} />
            </div>
          )}
          <div>
            <h2 id="auth-modal-title" className={styles.title}>
              {intent === 'owner-gate'
                ? 'Verifikasi Akses Pemilik'
                : 'Masuk Sistem Kasir & Akses Pemilik'}
            </h2>
            <p className={styles.subtitle}>
              {intent === 'owner-gate'
                ? 'Khusus UC-06 · Kelola Menu & Harga'
                : 'Autentikasi peran Pengelola Pesanan dan verifikasi khusus Pemilik (UC-06).'}
            </p>
          </div>
        </div>

        {intent === 'switch-role' && (
          <div className={styles.tabRow} role="group" aria-label="Pilih Peran">
            <button
              type="button"
              className={`${styles.tabBtn} ${mode === 'cashier' ? styles.tabBtnActive : ''}`}
              onClick={() => {
                setMode('cashier');
                setUsername(DEMO_ACCOUNTS.cashier.username);
                setError(null);
              }}
            >
              Login Pengelola Pesanan
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${mode === 'owner' ? styles.tabBtnActive : ''}`}
              onClick={() => {
                setMode('owner');
                setUsername(DEMO_ACCOUNTS.owner.username);
                setError(null);
              }}
            >
              Verifikasi PIN Pemilik (UC-06)
            </button>
          </div>
        )}

        {intent === 'owner-gate' && (
          <p className={styles.gateDesc}>
            Akun saat ini adalah Pengelola Pesanan ({state.session?.username ?? 'kasir_ade'}).
            Masukkan PIN / kata sandi Pemilik untuk menambah menu, mengubah harga, atau
            menonaktifkan menu.
          </p>
        )}

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {intent === 'switch-role' && (
            <label className={styles.fieldGroup}>
              <span className={styles.label}>Username</span>
              <input
                type="text"
                className={styles.input}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                readOnly
              />
            </label>
          )}

          {mode === 'owner' ? (
            <label className={styles.fieldGroup}>
              <span className={styles.label}>
                {intent === 'owner-gate'
                  ? 'PIN / Kata Sandi Pemilik'
                  : 'Kata Sandi / PIN Pemilik'}
              </span>
              <input
                type="password"
                inputMode="numeric"
                className={styles.input}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError(null);
                }}
                placeholder="Masukkan PIN Pemilik (demo: 123456)"
                autoFocus
              />
              <span className={styles.helperText}>
                Pegawai tetap bisa catat/bayar pesanan; ubah menu &amp; harga membutuhkan
                verifikasi Pemilik. Demo PIN: <strong>123456</strong>
              </span>
            </label>
          ) : (
            <p className={styles.helperText}>
              Mode Pengelola Pesanan mengunci fitur tambah/ubah harga di tab Stok Menu &amp;
              Riwayat agar hanya pemilik yang dapat mengubah katalog menu.
            </p>
          )}

          {error && (
            <p className={styles.errorBox} role="alert">
              {error}
            </p>
          )}

          {intent === 'switch-role' && (
            <div className={styles.securityNote}>
              Catatan Keamanan: Sesi tab Stok Menu &amp; Riwayat mengunci fitur Tambah/Ubah
              Harga ketika dibuka oleh kasir pegawai.
            </div>
          )}

          <div className={styles.actions}>
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="primary" className={styles.primaryAction}>
              {mode === 'cashier'
                ? 'Aktifkan Mode Kasir'
                : intent === 'owner-gate'
                  ? 'Verifikasi & Buka'
                  : 'Masuk & Buka Akses Pemilik'}
            </Button>
          </div>
        </form>

        {intent === 'switch-role' && state.session && (
          <div className={styles.logoutRow}>
            <span className={styles.sessionMeta}>
              Sesi aktif: <strong>{state.session.username}</strong>
            </span>
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={() => {
                onClose();
                logout();
              }}
            >
              Keluar Sesi
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
