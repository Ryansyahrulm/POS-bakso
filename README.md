# Kasir Mie Bakso Mang Ade

Aplikasi web kasir dan antrean pesanan untuk Mie Bakso Mang Ade cabang Mugarsari. Seluruh data (menu, antrean, dan riwayat transaksi) disimpan di `localStorage` browser tanpa backend.

## Fitur

- Pencatatan pesanan (pilih meja atau bawa pulang, catatan rasa)
- Antrean pesanan aktif, tambah/ubah item pesanan
- Pembayaran dan struk selesai
- Riwayat transaksi
- Manajemen menu (khusus peran Pemilik)

## Menjalankan Lokal

Pastikan Node.js sudah terpasang, lalu jalankan:

```bash
npm install
npm run dev
```

Perintah lainnya:

- `npm run build` — build produksi ke folder `dist/`
- `npm run preview` — preview hasil build produksi
- `npm run typecheck` — cek tipe TypeScript

## Akun Demo

| Peran | Username | Password / PIN |
| --- | --- | --- |
| Pengelola Pesanan | `kasir_ade` | `kasir123` |
| Pemilik | `pemilik_ade` | `123456` |

## Stack

React 19, TypeScript, Vite, CSS Modules.
