import React, { useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { OrderAlertBanner } from '@/components/ui/OrderAlertBanner';
import { usePos } from '@/context/PosContext';
import { DEMO_ACCOUNTS } from '@/data/seed';
import type { UserRole } from '@/types/pos';
import styles from './LoginScreen.module.css';

export function LoginScreen() {
  const { login } = usePos();
  const [role, setRole] = useState<UserRole>('cashier');
  const [username, setUsername] = useState<string>(DEMO_ACCOUNTS.cashier.username);
  const [password, setPassword] = useState<string>(DEMO_ACCOUNTS.cashier.password);
  const [error, setError] = useState<string | null>(null);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
    if (nextRole === 'cashier') {
      setUsername(DEMO_ACCOUNTS.cashier.username);
      setPassword(DEMO_ACCOUNTS.cashier.password);
    } else {
      setUsername(DEMO_ACCOUNTS.owner.username);
      setPassword(DEMO_ACCOUNTS.owner.pin);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const res = login(role, username, password);
    if (!res.ok) {
      setError(res.error ?? 'Gagal masuk ke sistem.');
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.wrapper}>
        <OrderAlertBanner />
        <header className={styles.brandHeader}>
          <BrandLogo size="md" />
          <div>
            <h1 className={styles.brandTitle}>Mie Bakso Mang Ade</h1>
            <p className={styles.brandSubtitle}>Cabang Mugarsari · Kasir &amp; Antrean</p>
          </div>
        </header>

        <section className={styles.card} aria-labelledby="login-heading">
          <h2 id="login-heading" className={styles.cardTitle}>
            Masuk ke Sistem Kasir
          </h2>
          <p className={styles.cardSubtitle}>
            Gunakan akun Pengelola Pesanan atau Pemilik.
          </p>

          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <div className={styles.fieldGroup}>
              <span className={styles.label}>Pilih Peran Akses</span>
              <div className={styles.roleSwitch} role="group" aria-label="Pilih Peran Akses">
                <button
                  type="button"
                  className={`${styles.roleBtn} ${role === 'cashier' ? styles.roleBtnActive : ''}`}
                  onClick={() => handleSelectRole('cashier')}
                >
                  Pengelola Pesanan
                </button>
                <button
                  type="button"
                  className={`${styles.roleBtn} ${role === 'owner' ? styles.roleBtnActive : ''}`}
                  onClick={() => handleSelectRole('owner')}
                >
                  Pemilik
                </button>
              </div>
            </div>

            <label className={styles.fieldGroup}>
              <span className={styles.label}>Username</span>
              <input
                type="text"
                className={styles.input}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError(null);
                }}
                autoComplete="username"
                placeholder="kasir_ade"
              />
            </label>

            <label className={styles.fieldGroup}>
              <span className={styles.label}>
                {role === 'owner' ? 'PIN / Kata Sandi Pemilik' : 'Kata Sandi'}
              </span>
              <input
                type="password"
                className={styles.input}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </label>

            {error && (
              <p className={styles.errorText} role="alert">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Masuk ke Antrean Kasir
            </Button>
          </form>
        </section>

        <aside className={styles.infoCard} aria-label="Pembagian Hak Akses Peran">
          <h3 className={styles.infoTitle}>Pembagian Hak Akses Peran</h3>
          <ul className={styles.infoList}>
            <li>
              Pengelola Pesanan (UC-01..UC-05, UC-08): catat, ubah, perbarui status, &amp;
              pembayaran.
            </li>
            <li>
              Pemilik (UC-06): mewarisi semua fungsi kasir + tambah, ubah harga, &amp;
              nonaktifkan menu.
            </li>
          </ul>
          <p className={styles.demoHint}>
            Demo lokal: <code>kasir_ade / kasir123</code> atau <code>pemilik_ade / 123456</code>
          </p>
        </aside>
      </div>
    </main>
  );
}
