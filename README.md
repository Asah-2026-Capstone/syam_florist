# Syam Florist Katalog

Katalog digital dan pemesanan online Syam Florist (Depok).

- `client/`: React + Vite (frontend)
- `server/`: Express + Prisma (backend API)
- `shared/`: aturan bisnis yang dipakai bersama frontend dan backend

## Cara menjalankan (pengembangan)

### 1. Backend

```bash
cd server
cp .env.example .env      # lalu isi DATABASE_URL dari Neon, JWT_SECRET, dan ADMIN_SEED_PASSWORD
npm install
npm run db:deploy         # membuat tabel di database (prisma migrate deploy)
npm run db:seed           # akun admin, produk contoh, pesanan contoh, data toko
npm run dev               # API di http://localhost:4000 (cek: http://localhost:4000/api/health)
```

Server ini hanya API (data JSON). Situsnya dibuka lewat frontend di langkah 2.

### 2. Frontend (terminal lain)

```bash
cd client
npm install
npm run dev               # http://localhost:5173 (permintaan /api diteruskan ke backend)
```

Login admin: buka http://localhost:5173/admin/login dengan `ADMIN_SEED_EMAIL` dan `ADMIN_SEED_PASSWORD` dari `server/.env`.

## Pengujian

```bash
cd client && npm test     # unit test aturan bisnis
cd server && npm test     # pengujian API; memakai schema sementara sf_test_<waktu> yang dihapus setelah selesai
```
