# Logbook Checkpoint 1: Syam Florist

**Periode:** 12 – 15 November 2026 (Pengumpulan Project Plan)
**Fokus:** Perancangan sistem (use case, activity diagram, ERD), implementasi database, dan backend awal v0.1

---

## A. Teks siap tempel ke kolom "Deskripsi Aktivitas"

> Salin dari sini. Panjang ±1.500 karakter (syarat minimal 100 karakter).

```
Pada 12–14 November 2026, saya bersama dua anggota tim full stack menyusun use case diagram, activity diagram, dan Entity Relationship Diagram (ERD) untuk website katalog dan pemesanan online Syam Florist. Selama dua hari terakhir, saya berkoordinasi langsung dengan kedua anggota tim agar rancangan sistem sesuai dengan kebutuhan yang kami peroleh dari wawancara dengan pemilik UMKM sebelumnya. Sesuai target pada project plan, alur sistem website kini sudah jelas, mulai dari pelanggan melihat katalog, membuat pesanan, dan mengunggah bukti pembayaran, sampai admin memverifikasi pembayaran dan menyelesaikan pesanan.

Sebagai backend developer, setelah ERD selesai saya melanjutkan dengan merancang database menggunakan PostgreSQL. Saya memakai Neon, platform basis data cloud yang sepenuhnya kompatibel dengan PostgreSQL, sehingga database bisa diakses seluruh anggota tim tanpa instalasi lokal. Rancangan ERD saya terjemahkan menjadi skema Prisma berisi 10 tabel (User, Product, Order, OrderItem, PaymentProof, OrderStatusLog, WhatsappLog, Review, AiQueryLog, dan Setting) beserta 11 enum, relasi, dan indeks. Skema tersebut saya terapkan ke Neon melalui migrasi Prisma. Pembuatan database berjalan lancar tanpa kendala berarti.

Setelah database siap, saya mengimplementasikannya pada backend awal (folder syam v.01) yang dibangun dengan Express dan TypeScript. Hasilnya, 21 endpoint REST API sudah berjalan, meliputi katalog produk dengan filter kategori dan acara, pembuatan pesanan produk maupun custom, pengecekan status pesanan dengan kode dan nomor WhatsApp, login admin dengan JWT, pengelolaan produk, serta pengubahan status pembayaran dan pesanan. Aturan bisnis dari hasil wawancara juga sudah diterapkan, antara lain kode pesanan unik, batas tanggal pengambilan H+1 untuk produk dan H+2 untuk custom, harga yang selalu diambil dari database, serta riwayat setiap perubahan status. Database juga sudah diisi data awal berupa akun admin, data toko, 11 produk, dan contoh pesanan. Satu catatan: role Superadmin yang ada di diagram belum diterapkan pada skema dan dijadwalkan pada checkpoint berikutnya.

Berikutnya, saya akan menambahkan fitur unggah foto produk dan bukti transfer, notifikasi WhatsApp, rekomendasi bunga berbasis AI, role Superadmin, serta menghubungkan API dengan frontend yang dikerjakan anggota tim lain. Bukti: tautan repositori GitHub (folder syam v.01), use case diagram, activity diagram, ERD, dan screenshot tabel database di Neon.
```

---

## B. Bukti pendukung

### Link (kolom "Bukti Pendukung (Link)")

| # | Isi | Link |
| --- | --- | --- |
| 1 | Repositori kode (folder `syam v.01`) | `https://github.com/Asah-2026-Capstone/syam_florist/tree/main/syam%20v.01` *(aktif setelah di-push)* |
| 2 | Skema database | `.../syam%20v.01/prisma/schema.prisma` |
| 3 | Migrasi SQL | `.../syam%20v.01/prisma/migrations/20261113000000_init/migration.sql` |
| 4 | Diagram (bila diunggah ke Google Drive / draw.io) | link berbagi publik |

### Gambar (kolom "Bukti Pendukung (Gambar)", maks. 10 gambar, 5 MB per gambar)

Urutan yang disarankan:

1. **Use case diagram** — ekspor `docs/use-case-diagram.drawio` (folder docs di root repo) ke PNG
2. **Activity diagram** — ekspor `docs/activity-diagram.drawio` (folder docs di root repo) ke PNG
3. **ERD** — ekspor `docs/erd.drawio` (folder docs di root repo) ke PNG
4. Screenshot **struktur folder** `syam v.01` di VS Code
5. Screenshot **Prisma Studio** (`npm run db:studio`) yang menampilkan tabel Product terisi seed
6. Screenshot terminal `npm run db:deploy` + `npm run db:seed` berhasil
7. Screenshot respons `GET /api/health` → `{ "status": "ok" }`
8. Screenshot `POST /api/orders` berhasil (kode pesanan `SF-...` muncul)
9. Screenshot login admin `POST /api/admin/auth/login` berhasil
10. Screenshot validasi error (misalnya tanggal kurang dari H+1) untuk menunjukkan aturan bisnis

Cara ekspor diagram: buka file `.drawio` di [app.diagrams.net](https://app.diagrams.net) atau ekstensi Draw.io di VS Code → **File → Export as → PNG** (zoom 200%, centang *Border*).

---

## C. Ringkasan rancangan (untuk presentasi / lampiran)

### 1. Use case diagram

| Aktor | Use case utama |
| --- | --- |
| Pelanggan (tanpa akun) | Melihat katalog & detail produk, meminta rekomendasi AI, membuat pesanan (siap jadi / custom), mengunggah bukti pembayaran, mengecek status pesanan, menghubungi toko via WhatsApp |
| Admin | Login/logout, melihat dashboard, mengelola pesanan, memverifikasi bukti bayar, memperbarui status pembayaran & pesanan, menetapkan harga custom, mengelola produk, mencatat transaksi manual, melihat & mengekspor laporan |
| Superadmin | Seluruh akses Admin + mengelola staf |
| Sistem eksternal | Layanan Rekomendasi AI, WhatsApp Gateway |

### 2. Activity diagram (alur utama)

Pelanggan membuka website → melihat katalog (opsional: rekomendasi AI) → memilih produk / custom → mengisi data & jadwal →
**sistem** memvalidasi data dan ketersediaan → menyimpan pesanan *Menunggu Pembayaran* + menampilkan kode & instruksi transfer →
pelanggan mengunggah bukti → **admin** memeriksa bukti → menandai DP / Lunas → memproses pesanan → menandai Selesai →
sistem memperbarui laporan dan mengirim notifikasi WhatsApp.

### 3. ERD dan implementasinya di v0.1

| Tabel | Relasi | Status v0.1 |
| --- | --- | --- |
| User | berdiri sendiri | ✅ dipakai login |
| Product | 1–N OrderItem, 1–N Order | ✅ CRUD admin + katalog |
| Order | 1–N OrderItem, PaymentProof, OrderStatusLog, WhatsappLog; 1–1 Review | ✅ buat, cek, ubah status |
| OrderItem | N–1 Order (cascade), N–1 Product (set null) | ✅ multi-produk |
| OrderStatusLog | N–1 Order (cascade) | ✅ setiap perubahan status |
| PaymentProof | N–1 Order (cascade) | ⏳ tabel siap, endpoint unggah di checkpoint 2 |
| WhatsappLog | N–1 Order (set null) | ⏳ checkpoint 2 |
| Review | 1–1 Order | ⏳ checkpoint 3 |
| AiQueryLog | berdiri sendiri | ⏳ checkpoint 2 |
| Setting | berdiri sendiri | ✅ rekening & persen DP |

---

## D. Rencana 3 checkpoint

| Checkpoint | Target | Status |
| --- | --- | --- |
| **1** (s.d. 15 Nov 2026) | Use case, activity diagram, ERD; database + migrasi + seed; backend v0.1 (auth, produk, pesanan, status) | ✅ Sekarang |
| **2** | Unggah foto produk & bukti transfer (Cloudinary), notifikasi WhatsApp (Fonnte), rekomendasi AI (Gemini), role Superadmin & kelola staf, integrasi API dengan frontend | ⏳ |
| **3** | Dashboard & laporan penjualan + ekspor CSV, transaksi manual, ulasan, keamanan (rate limit, CSRF), pengujian otomatis, deployment (Render + Vercel) | ⏳ |
