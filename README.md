# Syam Florist Katalog

Katalog digital dan pemesanan online Syam Florist (Depok): pelanggan melihat katalog, meminta rekomendasi bunga dari AI, memesan produk (bisa beberapa produk sekaligus) atau desain custom, lalu mengunggah bukti transfer DP. Pemilik toko mengelola pesanan, produk, transaksi manual, dan laporan penjualan dari halaman admin.

| Folder | Isi |
| --- | --- |
| `client/` | Frontend React + Vite + Tailwind |
| `server/` | Backend API Express + Prisma (PostgreSQL Neon) |
| `shared/` | Aturan bisnis yang dipakai bersama frontend dan backend (tanggal, status, laporan) |
| `docs/` | PRD, panduan UI, design system, dan use case diagram (`use-case-diagram.drawio`) |

---

## 1. Menjalankan proyek di komputer (pengembangan)

Kebutuhan: Node.js 20 atau lebih baru dan database PostgreSQL (disarankan [Neon](https://neon.tech), gratis).

### Backend

```bash
cd server
cp .env.example .env      # isi minimal DATABASE_URL, JWT_SECRET, ADMIN_SEED_PASSWORD
npm install
npm run db:deploy         # membuat tabel (prisma migrate deploy)
npm run db:seed           # akun admin, produk contoh, pesanan contoh, data toko
npm run dev               # API di http://localhost:4000 (cek: http://localhost:4000/api/health)
```

Server ini hanya API (data JSON). Situsnya dibuka lewat frontend di bawah.

### Frontend (terminal lain)

```bash
cd client
npm install
npm run dev               # http://localhost:5173 (permintaan /api diteruskan ke backend)
```

Halaman admin: http://localhost:5173/admin/login dengan `ADMIN_SEED_EMAIL` dan `ADMIN_SEED_PASSWORD` dari `server/.env`.

`npm run dev` di folder `server` otomatis menjalankan migrasi, `prisma generate`, dan membuat akun **Superadmin lokal** `superadmin@syamflorist.id` / `syam12345` bila belum ada (hanya di luar production, lihat `server/prisma/dev-accounts.ts`). Jadi setelah `git pull` cukup jalankan `npm run dev`. Superadmin bisa membuka menu **Kelola Staf**.

Jika beranda menampilkan "Gagal terhubung ke server", berarti backend belum berjalan. Jalankan `npm run dev` di folder `server`.

### Layanan model rekomendasi AI (terminal lain, opsional)

Halaman **Rekomendasi** memakai layanan AI tim Gen AI di folder `Gen-AI-main/model` (FastAPI, Python 3.10+). Backend memanggilnya di `AI_SERVICE_URL` (default `http://127.0.0.1:8000`):

1. `POST /predict-need`: model klasifikasi menebak acara dan anggaran. Pertanyaan di luar konteks berhenti di sini.
2. Backend mengambil maksimal 3 produk dari database (acara, stok, anggaran).
3. `POST /generate-reply`: Gemini menulis kalimat pembuka, makna bunga, dan alasan cocok untuk produk itu. Gemini tidak memilih produk. Jika Gemini gagal, produk tetap tampil dengan deskripsi database.

Setiap permintaan beserta hasilnya (acara, produk, teks Gemini) disimpan di tabel `AiQueryLog`.

```bash
cd Gen-AI-main/model
python -m venv .venv
.venv\Scripts\activate             # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt    # sekali saja
copy .env.example .env             # lalu isi GEMINI_API_KEY (dari Google AI Studio)
uvicorn main:app --port 8000       # cek: http://127.0.0.1:8000/health → model_loaded: true
```

Tanpa layanan ini, situs tetap berjalan; halaman Rekomendasi menampilkan "asisten sedang sibuk" beserta produk dari katalog.

### Pengujian

```bash
cd client && npm test     # unit test aturan bisnis
cd server && npm test     # pengujian API; memakai schema sementara sf_test_<waktu> yang dihapus setelah selesai
```

Pengujian tidak pernah mengirim WhatsApp sungguhan; gateway dipalsukan di dalam tes.

---

## 2. Variabel lingkungan

Salin `server/.env.example` (pengembangan) atau `server/.env.production.example` (production). Yang bertanda **wajib** harus diisi agar server mau menyala.

### Backend (`server/.env`)

| Variabel | Keterangan |
| --- | --- |
| `DATABASE_URL` | **Wajib.** Connection string PostgreSQL dari Neon (diawali `postgresql://`). |
| `JWT_SECRET` | **Wajib.** Minimal 32 karakter acak untuk sesi admin. |
| `CLIENT_URL` | Alamat frontend, misalnya `http://localhost:5173` atau domain Vercel. Dipakai untuk CORS, pemeriksaan CSRF, tautan di pesan WhatsApp, dan sitemap. |
| `NODE_ENV` | `development` atau `production`. Di production cookie sesi otomatis `Secure`. |
| `TRUST_PROXY_HOPS` | Jumlah proxy di depan server: `1` untuk Render saja, `2` bila lewat rewrite Vercel. |
| `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `ADMIN_SEED_NAME` | Akun admin yang dibuat saat `npm run db:seed`. |
| `SUPERADMIN_SEED_EMAIL`, `SUPERADMIN_SEED_PASSWORD`, `SUPERADMIN_SEED_NAME` | Opsional. Akun Superadmin (kelola staf). Kosong di lokal = akun bawaan `superadmin@syamflorist.id`; di production wajib diisi password kuat. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Penyimpanan foto. Kosong saat pengembangan = foto disimpan di `server/uploads`. **Wajib di production.** |
| `AI_SERVICE_URL`, `AI_TIMEOUT_MS`, `AI_REPLY_TIMEOUT_MS`, `AI_MAX_RECOMMENDATIONS` | Rekomendasi AI dari layanan `Gen-AI-main/model`. Default `http://127.0.0.1:8000`. Layanan mati = halaman rekomendasi menampilkan pesan "asisten sedang sibuk". `GEMINI_API_KEY` diisi di `Gen-AI-main/model/.env`, bukan di server ini. |
| `WA_GATEWAY_TOKEN`, `WA_GATEWAY_BASE_URL`, `WA_ADMIN_TARGET`, `WA_RETRY_MAX`, `WA_RETRY_DELAY_MS` | Notifikasi WhatsApp lewat Fonnte. `WA_ADMIN_TARGET` = nomor admin berformat `62...`. Token kosong = notifikasi tercatat "Gagal". |
| `PAYMENT_BANK_NAME`, `PAYMENT_ACCOUNT_NUMBER`, `PAYMENT_ACCOUNT_NAME`, `PAYMENT_DP_PERCENT` | Nilai awal rekening dan persen DP, dipakai saat seed pertama. |
| `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_AI_MAX`, `RATE_LIMIT_ORDER_MAX`, `CACHE_TTL_SECONDS` | Batas percobaan login (per 15 menit), rekomendasi AI (per 15 menit), pesanan (per jam), dan lama cache katalog. |

### Frontend (`client/.env`)

| Variabel | Keterangan |
| --- | --- |
| `VITE_API_BASE_URL` | Alamat API. Cukup `/api` (dev diteruskan Vite, production diteruskan rewrite Vercel). |
| `VITE_SITE_URL` | Domain publik situs untuk canonical, Open Graph, dan `robots.txt`. Kosongkan saat pengembangan. |

---

## 3. Deploy ke production

Susunan: frontend di **Vercel**, backend di **Render**, database di **Neon**. Vercel meneruskan `/api/*` dan `/sitemap.xml` ke Render, sehingga browser hanya melihat satu domain dan cookie sesi admin aman (`SameSite=Lax`).

1. **Database (Neon):** buat project/branch production, salin connection string.
2. **Backend (Render):** Dashboard → New → Blueprint → pilih repo ini (memakai `render.yaml`). Isi variabel bertanda `sync: false` sesuai `server/.env.production.example`. Setiap deploy menjalankan `prisma migrate deploy` lebih dulu. Setelah deploy pertama, buka Shell di Render lalu jalankan `npm run db:seed` sekali untuk membuat akun admin dan data toko.
3. **Frontend (Vercel):** Import repo, set **Root Directory** = `client`. Isi `VITE_SITE_URL` (lihat `client/.env.production.example`). Ganti `GANTI-NAMA-BACKEND` di `client/vercel.json` dengan nama service Render Anda, commit, lalu deploy.
4. Samakan `CLIENT_URL` di Render dengan domain Vercel (tanpa garis miring di akhir), lalu redeploy backend.
5. Verifikasi: buka `https://<domain>/api/health`, lakukan satu pesanan uji, login admin, ubah status pembayaran, cek laporan.

Render versi gratis "tidur" setelah 15 menit tanpa pengunjung. Permintaan pertama bisa memakan waktu hingga sekitar 1 menit; selama itu situs menampilkan "Menghubungkan ke server...".

---

## 4. Panduan pemilik toko

Semua dikerjakan dari halaman admin: `https://<domain-anda>/admin/login`.

### Menambah produk
1. Buka menu **Produk** → **Tambah Produk**.
2. Isi nama, kategori, acara yang cocok, harga (kelipatan Rp 1.000, minimal Rp 10.000), dan deskripsi.
3. Unggah foto (JPG, PNG, atau WebP, maksimal 5 MB per foto). Produk yang ditampilkan di katalog wajib punya minimal satu foto.
4. Klik **Simpan**. Produk langsung muncul di katalog dalam waktu kurang dari 1 menit.

Saat stok habis, cukup geser sakelar **Tersedia/Habis** di daftar produk. Produk yang sudah pernah dipesan tidak bisa dihapus; sembunyikan saja dengan membuka **Ubah** produk lalu mematikan **Tampilkan di katalog**.

### Memproses pesanan
1. Pesanan baru muncul di **Dashboard** dan menu **Pesanan**. Tanda "Bukti perlu dicek" berarti pelanggan sudah mengunggah bukti transfer.
2. Buka pesanan, cocokkan foto bukti dengan mutasi rekening, lalu klik **Tandai DP** atau **Tandai Lunas**.
3. Setelah bunga dirangkai, klik **Proses Pesanan**, lalu **Tandai Selesai** saat sudah diambil atau diantar.
4. Untuk pesanan custom, isi **Harga final** terlebih dahulu sebelum menerima pembayaran.

Alur WhatsApp dibuat anti-spam: sistem **tidak** mengirim WhatsApp saat pesanan dibuat atau saat bukti diunggah, karena nomor pemesan belum tentu asli. Setelah mengunggah bukti, pelanggan menekan **Konfirmasi ke WhatsApp Toko** sehingga pelanggan yang menghubungi toko lebih dulu. Pelanggan baru menerima WhatsApp otomatis setelah admin mengubah status pembayaran, atau saat pesanan selesai atau dibatalkan.

Pesanan produk siap jadi yang belum mengunggah bukti transfer dalam **15 menit** dibatalkan otomatis (tercatat oleh "Sistem"). Pesanan custom tidak ikut dibatalkan otomatis karena harganya ditetapkan admin lebih dulu. Bila pelanggan ternyata sudah transfer, buka pesanan itu lalu klik **Menunggu Konfirmasi** untuk membukanya kembali; pesanan yang dibuka kembali tidak akan dibatalkan otomatis lagi.

### Mengirim ulang WhatsApp
Bila kotak **Notifikasi WhatsApp** di detail pesanan menunjukkan "Gagal" (misalnya HP gateway sedang offline), pastikan perangkat di dashboard Fonnte tersambung, lalu klik **Kirim Ulang WhatsApp**. Hanya pesan yang gagal yang dikirim ulang; bila semuanya sudah terkirim, tombol ini mengirim ulang pesan terakhir ke pelanggan. Pesanan online yang belum pernah dikirimi pesan tidak bisa dikirim ulang.

### Mencatat penjualan langsung di toko
Menu **Transaksi** → pilih produk (atau tulis nama produk), jumlah, metode bayar, status pembayaran → **Simpan Transaksi**. Centang "Kirim ringkasan transaksi ke WhatsApp pelanggan" bila pelanggan ingin bukti lewat WhatsApp.

### Mengelola ulasan pelanggan
Pelanggan yang pesanannya sudah **Selesai** bisa menulis ulasan (bintang 1–5 dan komentar) dari halaman **Cek Pesanan**. Satu pesanan hanya bisa diulas sekali. Ulasan baru masuk ke menu **Ulasan** dalam keadaan tersembunyi; nyalakan sakelar **Tampil** agar muncul di beranda. Nama pelanggan di beranda disingkat (misalnya "Nadia P.").

`npm run db:seed` hanya menambahkan ulasan contoh di luar production, supaya situs asli tidak menampilkan ulasan buatan.

### Melihat laporan
Menu **Laporan** → pilih rentang (Hari Ini, 7 Hari, Bulan Ini, dan seterusnya). **Ekspor CSV** menghasilkan file yang bisa dibuka di Excel atau Google Sheets. Pesanan yang dibatalkan tidak dihitung.

### Mengganti rekening pembayaran atau persen DP
Data rekening disimpan di tabel `Setting` (bukan di kode), jadi tidak perlu deploy ulang:

1. Di komputer pengembang, isi `DATABASE_URL` di `server/.env` dengan database production.
2. Jalankan `cd server && npm run db:studio`, buka tabel **Setting**, ubah `bankName`, `accountNo`, `accountName`, atau `dpPercent`, lalu klik **Save**.
3. Halaman pembayaran pelanggan dan pesan WhatsApp memakai rekening baru dalam waktu sekitar 1 menit.

Jangan menjalankan `npm run db:seed` ulang di production hanya untuk mengganti rekening, karena seed juga menambahkan pesanan contoh.
