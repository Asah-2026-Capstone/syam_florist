# Spesifikasi Pesanan Custom (v2)

Status: **draf untuk disetujui tim**. Menggantikan alur custom lama (satu form panjang, data custom berupa teks di tabel `Order`).

Dokumen ini menyesuaikan usulan alur custom dengan kode yang sudah ada. Nama kolom, enum, dan endpoint mengikuti gaya kode sekarang (kolom camelCase Inggris, nilai enum huruf besar, prefix `/api`).

## Keputusan

| Hal | Keputusan |
| --- | --- |
| Campur custom + katalog dalam satu pesanan | **Belum.** Satu pesanan berisi produk katalog saja atau custom saja. Tabel `CustomItem` sudah dibuat bisa banyak item per pesanan, jadi keranjang campuran bisa ditambah di tahap berikutnya. |
| Batas bayar setelah harga custom dikirim | 15 menit, sama dengan pesanan katalog. |
| Bentuk rangkaian (bulat, memanjang, box, keranjang) | Dihapus. Bentuk mengikuti jenis rangkaian. |
| Dekorasi Acara | Tetap tampil sebagai pilihan, tetapi langsung diarahkan ke WhatsApp toko. Tidak lewat wizard. |
| Ongkir | Berlaku untuk **semua** pesanan yang diantar (katalog dan custom). Diisi admin. |
| Persentase DP | Mengikuti `Setting.dpPercent` (sekarang 50%), tidak ditulis mati di kode. |
| Tipe uang | `Int` (rupiah), sama dengan kolom harga yang sudah ada. |

## Alur pelanggan

Halaman baru `/pesan/custom` berupa wizard 3 langkah, dengan indikator langkah di atas. Pilihan disimpan di `sessionStorage`, jadi tetap ada kalau halaman ditutup atau dimuat ulang. Langkah aktif ada di URL (`?langkah=1|2|3`), supaya tombol kembali di browser berjalan wajar.

Tautan "Custom" yang sekarang ada (`/pesan?jenis=custom`, tombol di beranda/katalog) diarahkan ke `/pesan/custom`.

### Langkah 1: Jenis dan ukuran

- **Jenis** (wajib): Buket bunga, Buket uang, Bunga meja, Papan bunga, Standing flower, Dekorasi acara.
  - Hanya **Buket bunga** yang lewat langkah 2. Buket uang, bunga meja, papan, dan standing flower dari langkah 1 langsung ke langkah 3 (indikator menampilkan 2 langkah). Bunga dipilihkan florist; pelanggan boleh menulis keinginannya di langkah 3.
  - Buket uang: Kecil ±10–20 lembar, Sedang ±25–50, Besar ±60–100. Tarif = jasa rangkai.
  - Memilih **Dekorasi acara** menampilkan kotak "Dekorasi kami hitung langsung bersama Anda" dengan tombol **Chat WhatsApp** (`wa.me/{nomor toko}` dengan teks awal). Tombol Lanjut tidak muncul.
- **Ukuran** (wajib): Kecil / Sedang / Besar. Tiap kartu menampilkan keterangan jumlah dan **"mulai Rp X"** dari tabel tarif.
  - Buket dan bunga meja: Kecil ±5–7 tangkai, Sedang ±10–15, Besar ±20–25.
  - Papan dan standing: keterangan berupa ukuran fisik (diisi di kolom `hint` tabel tarif).
- **Acara** (opsional): chip memakai enum `Occasion` yang sudah ada (Wisuda, Sidang, Pernikahan, Ulang tahun, Duka, Grand opening, Lainnya).
- Tombol **Lanjut** aktif bila jenis dan ukuran terisi.

### Langkah 2: Bunga dan warna

Tata letak desktop dua kolom: pilihan di kiri; pratinjau dan perkiraan harga di kanan (sticky). Mobile satu kolom, dengan pratinjau **di atas** daftar bunga.

- **Bunga** (wajib, minimal 1): grid kartu (ilustrasi, nama, makna) dari tabel `Flower`. Ketuk untuk memilih, ketuk lagi untuk membatalkan. Kartu terpilih memakai `border-primary` dan tanda centang.
- **Bunga lain** (opsional): teks bebas, maks. 100 karakter. Contoh: "eucalyptus, gerbera".
- **Warna** (wajib, 1–3): chip dari tabel `Color`. Urutan pilih = prioritas, warna pertama diberi label **Utama**. Memilih warna ke-4 ditolak dengan pesan "Maksimal 3 warna".
- **Pratinjau rangkaian** (bentuk lengkung): ilustrasi bunga dan warna terpilih, diperbarui setiap pilihan berubah. Di bawahnya daftar bunga terpilih dan teks "Ilustrasi hanya gambaran. Florist kami akan menyesuaikan dengan bunga segar yang tersedia."
- **Perkiraan harga**: kartu berisi rentang, misalnya "Rp 400.000 – Rp 550.000", lalu "Harga final dikirim admin lewat WhatsApp sebelum Anda membayar. Belum termasuk ongkir."

### Langkah 3: Detail dan ringkasan

Isian menyesuaikan jenis rangkaian. Semua opsional kecuali isian uang pada buket uang.

- **Foto referensi** (semua jenis): maks. 3 gambar, JPG/PNG/WebP, maks. 5 MB per file. Memakai endpoint unggah yang sudah ada (`POST /api/uploads/references`, Cloudinary).
- **Buket uang**: pecahan (Rp 2.000–100.000, wajib), jumlah lembar (5–200, wajib), asal uang (wajib: *uang dari pelanggan* = harga hanya jasa; *disediakan toko* = nilai uang ditambahkan ke perkiraan), campur bunga segar (ya/tidak, + teks bunga yang diinginkan).
- **Bunga meja, papan, standing**: tidak ada pilihan bunga/warna; dipilihkan florist sesuai acara. Keinginan khusus lewat catatan atau foto referensi. Bunga/warna yang tersisa dari draf buket bunga tidak ikut dikirim dan diabaikan server.
- **Wrapping** (buket bunga & buket uang): Kertas krem / Kertas putih / Sesuai foto referensi / Terserah florist. Memilih "Sesuai foto referensi" tanpa foto memunculkan pengingat untuk mengunggah foto.
- **Warna pita** (buket bunga & buket uang): satu warna dari tabel `Color`, disimpan sebagai nama (`ribbonColor`).
- **Kartu ucapan**: maks. 150 karakter. Labelnya "Tulisan di papan" untuk papan dan "Tulisan ucapan" untuk standing flower (tanpa pita/wrapping).
- **Catatan untuk florist**: maks. 500 karakter.

**Ringkasan** menampilkan jenis, ukuran, acara, bunga, warna (warna utama ditandai), dan perkiraan harga. Ada tautan "Ubah bunga atau warna" yang kembali ke langkah 2 (jenis selain buket bunga: "Ubah jenis atau ukuran" ke langkah 1).

**Kotak info "Cara bayar pesanan custom":**

1. Kirim pesanan tanpa bayar dulu.
2. Admin mengirim harga final lewat WhatsApp.
3. Bayar DP dalam 15 menit setelah harga dikirim.

Tombol **Lanjut isi data** membuka halaman Isi Data Pesanan.

### Langkah 4: Isi data pesanan

Memakai halaman `/pesan` yang sudah ada. Untuk pesanan custom:

- Bagian "Jenis Pesanan" diganti kartu ringkas item custom dengan tautan "Ubah".
- Bagian "Ucapan & Referensi" disembunyikan, karena kartu ucapan dan foto sudah diisi di langkah 3.
- Form tetap: nama, nomor WhatsApp, tanggal (minimal H+2, aturan yang sudah ada), jam, metode penerimaan (alamat wajib bila diantar).
- Ringkasan menampilkan **perkiraan** berupa rentang dan teks "DP dihitung setelah harga final dikirim admin". Bila diantar: "Ongkir dikonfirmasi admin."
- Tombol tetap **Kirim Pesanan**.

Validasi backend: data wajib lengkap, nomor WA valid lalu dinormalisasi ke `62…`, jadwal tidak di masa lalu dan memenuhi H+2, bunga dan warna masih aktif, jenis bukan Dekorasi acara. Semua harga dan estimasi dihitung ulang di backend; angka dari frontend diabaikan.

### Langkah 5: Pesanan terkirim, menunggu harga

Halaman sukses yang sudah ada (`/pesan/sukses/:kode`) menampilkan versi custom:

- Kode pesanan dan tombol salin.
- Teks "Belum perlu bayar. Kami cek dulu ketersediaan bunganya."
- Timeline: **Pesanan terkirim** (selesai, dengan waktu) → **Admin mengirim harga final** (aktif) → **Bayar DP dalam 15 menit** → **Florist mulai merangkai**.
- Ringkasan item dengan perkiraan total.
- Tombol **Cek status pesanan**.
- Teks "Harga tidak cocok? Balas pesan WhatsApp admin untuk menyesuaikan atau membatalkan."

Tidak ada hitung mundur dan tidak ada pembatalan otomatis pada tahap ini.

### Langkah 6: Bayar setelah harga final

WhatsApp ke pelanggan berisi harga final, ongkir, nominal DP, dan tautan `/pesan/sukses/:kode`. Halaman itu sudah dipakai untuk pembayaran pesanan katalog (hitung mundur, rekening, unggah bukti), jadi tinggal dipakai ulang:

- Hitung mundur dari `paymentDeadline` yang dikirim server (bukan jam perangkat).
- Rekening tujuan, nominal DP dan nominal lunas, unggah bukti transfer, tombol konfirmasi ke WhatsApp toko.
- Bila `paymentDeadline` lewat tanpa bukti, pesanan dibatalkan otomatis oleh job yang sudah ada (`expireUnpaidOrders`, tiap menit).

Langkah selanjutnya (verifikasi bukti, diproses, selesai) sama dengan pesanan katalog.

## Ongkir (semua pesanan diantar)

- Kolom baru `Order.shippingFee` (default 0). `totalPrice` = harga barang + `shippingFee`.
- **DP dihitung dari harga barang saja**, tanpa ongkir. Dengan begitu pesanan katalog tetap bisa dibayar DP langsung saat checkout, sebelum ongkir diketahui. Ongkir ikut dibayar saat pelunasan.
- Pesanan katalog: admin mengisi ongkir di detail pesanan (`PATCH /api/admin/orders/:id/shipping-fee`). Pelanggan mendapat WhatsApp berisi ongkir dan total baru.
- Pesanan custom: ongkir diisi bersamaan dengan harga final.
- Pesanan yang diantar dengan ongkir belum diisi diberi tanda "Ongkir belum diisi" di daftar pesanan admin.

## Alur admin

- **Daftar pesanan**: filter status "Menunggu harga"; pesanan menunggu harga selalu paling atas. Dashboard menampilkan jumlahnya sebagai kartu.
- **Detail pesanan custom** menampilkan jenis, ukuran, acara, bunga, bunga lain, warna (sesuai urutan), foto referensi, wrapping, kartu ucapan, catatan, dan perkiraan harga.
- **Form harga final** (hanya saat `MENUNGGU_HARGA`):
  - Harga final per item custom (wajib, > 0).
  - Ongkir (wajib diisi bila diantar, boleh 0).
  - Catatan untuk pelanggan. **Wajib** bila harga final di luar rentang perkiraan.
  - Tombol **Kirim Harga Final**: simpan harga, hitung ulang `totalPrice`, set `paymentStatus = MENUNGGU_PEMBAYARAN`, `priceSentAt = now()`, `paymentDeadline = now() + 15 menit`, lalu kirim WhatsApp lewat Fonnte.
- **Batalkan pesanan**: pilih alasan (Bunga tidak tersedia / Pelanggan menolak harga / Lainnya), lalu kirim WhatsApp pembatalan.

### Pesan WhatsApp

Harga final dikirim:

```
Halo {nama}, harga final pesanan custom {kode} sudah kami tetapkan.
Harga: Rp {hargaBarang}
Ongkir: Rp {ongkir}            ← hanya bila diantar
Total: Rp {total}
DP {dpPercent}%: Rp {dp}
{catatanAdmin}                 ← bila ada
Silakan bayar DP dalam 15 menit lewat tautan ini: {urlPembayaran}
Balas pesan ini jika ingin menyesuaikan atau membatalkan.
```

Ongkir pesanan katalog diisi:

```
Halo {nama}, ongkir pesanan {kode} ke alamat Anda Rp {ongkir}.
Total pesanan menjadi Rp {total}. Ongkir dibayar bersama pelunasan.
```

Pesanan dibatalkan admin:

```
Halo {nama}, mohon maaf, pesanan {kode} kami batalkan. Alasan: {alasan}.
```

Pesan lain (DP diterima, pesanan selesai) memakai pesan yang sudah ada di `wa-messages.ts`.

## Status

`PaymentStatus` ditambah `MENUNGGU_HARGA`:

```
MENUNGGU_HARGA      → pesanan custom, sebelum harga final dikirim
MENUNGGU_PEMBAYARAN → harga pasti, hitung mundur berjalan
DP
LUNAS
```

`OrderStatus` tetap. Kolom baru `cancelReason` (enum `CancelReason`: `WAKTU_HABIS`, `DIBATALKAN_ADMIN`, `HARGA_DITOLAK`, `BUNGA_TIDAK_TERSEDIA`) diisi saat pesanan menjadi `DIBATALKAN`.

Aturan transisi tambahan, di luar aturan yang sudah ada di `shared/order-rules.ts`:

- `MENUNGGU_HARGA` hanya bisa berubah lewat **Kirim Harga Final** (→ `MENUNGGU_PEMBAYARAN`) atau **Batalkan** (→ `DIBATALKAN`). Tombol ubah status pembayaran biasa tidak boleh memakainya.
- Status lain tidak boleh kembali ke `MENUNGGU_HARGA`.
- `MENUNGGU_PEMBAYARAN` lewat batas tanpa bukti → `DIBATALKAN` (`WAKTU_HABIS`), oleh job.
- Aturan lama tetap berlaku: maju langsung boleh; mundur boleh dengan alasan wajib (untuk koreksi salah klik admin).

## Perubahan data (Prisma)

```prisma
enum PaymentStatus { MENUNGGU_HARGA MENUNGGU_PEMBAYARAN DP LUNAS }
enum CancelReason  { WAKTU_HABIS DIBATALKAN_ADMIN HARGA_DITOLAK BUNGA_TIDAK_TERSEDIA }
enum CustomKind    { BUKET BUNGA_MEJA PAPAN STANDING }
enum CustomSize    { KECIL SEDANG BESAR }
enum Wrapping      { KERTAS_KREM KERTAS_PUTIH TERSERAH_FLORIST }

model Order {
  // ... kolom yang sudah ada
  shippingFee     Int           @default(0)
  priceSentAt     DateTime?
  paymentDeadline DateTime?     // katalog: createdAt + 15 menit; custom: priceSentAt + 15 menit
  cancelReason    CancelReason?
  customItems     CustomItem[]
}

model CustomItem {
  id            String     @id @default(cuid())
  orderId       String
  order         Order      @relation(fields: [orderId], references: [id], onDelete: Cascade)
  kind          CustomKind
  size          CustomSize
  occasion      Occasion?
  otherFlowers  String?    @db.VarChar(100)
  wrapping      Wrapping?
  cardMessage   String?    @db.VarChar(150)
  floristNote   String?    @db.VarChar(500)
  estimateMin   Int
  estimateMax   Int
  finalPrice    Int?
  adminNote     String?    @db.Text
  flowers       CustomItemFlower[]
  colors        CustomItemColor[]
  photos        CustomItemPhoto[]
  @@index([orderId])
}

model CustomItemFlower {
  customItemId String
  flowerId     String
  // + relasi
  @@id([customItemId, flowerId])
}

model CustomItemColor {
  customItemId String
  colorId      String
  rank         Int       // 1 = utama, maks. 3
  @@id([customItemId, colorId])
  @@unique([customItemId, rank])
}

model CustomItemPhoto {
  id           String @id @default(cuid())
  customItemId String
  url          String
}

model Flower {
  id              String  @id @default(cuid())
  name            String  @unique
  meaning         String
  illustrationKey String? // kunci ilustrasi SVG di frontend (mawar, lili, ...); kosong = ilustrasi umum
  surcharge       Int     @default(0)   // tambahan harga bunga premium
  sortOrder       Int     @default(0)
  isActive        Boolean @default(true)
}

model Color {
  id        String  @id @default(cuid())
  name      String  @unique
  hex       String
  sortOrder Int     @default(0)
  isActive  Boolean @default(true)
}

model CustomRate {
  kind      CustomKind
  size      CustomSize
  basePrice Int
  maxFactor Float   @default(1.35)
  hint      String  // "±10–15 tangkai", "120 × 180 cm"
  @@id([kind, size])
}
```

`illustrationKey` dipakai karena ilustrasi bunga sekarang berupa SVG di kode (`components/order/flowers.tsx`), bukan file gambar.

**Migrasi data lama:**

- Pesanan custom dengan `totalPrice = 0` yang belum dibatalkan menjadi `MENUNGGU_HARGA`.
- Isi `customBaseCategory`/`customFlowerType`/`customColor`/`customShape` dipindah ke satu `CustomItem` (bunga dan warna lama disimpan sebagai teks di `otherFlowers` dan `floristNote`).
- `paymentDeadline` pesanan katalog yang masih berjalan diisi `createdAt + 15 menit`.
- Kolom custom lama di `Order` dihapus di migrasi terpisah setelah semuanya berjalan.

## Rumus perkiraan harga

Ditulis sekali di `shared/custom-estimate.ts` dan dipakai frontend (tampilan) serta backend (saat pesanan dibuat):

```
estimateMin = CustomRate[kind][size].basePrice + Σ surcharge bunga terpilih
estimateMax = estimateMin × maxFactor
keduanya dibulatkan ke kelipatan Rp 25.000 (min ke bawah, maks ke atas)
```

"Bunga lain" (teks bebas) tidak memengaruhi perkiraan.

**Tarif awal (sementara, menunggu angka dari pemilik toko):**

| Jenis | Kecil | Sedang | Besar |
| --- | --- | --- | --- |
| Buket bunga | Rp 200.000 | Rp 325.000 | Rp 550.000 |
| Bunga meja | Rp 350.000 | Rp 500.000 | Rp 750.000 |
| Papan bunga | Rp 650.000 | Rp 850.000 | Rp 1.100.000 |
| Standing flower | Rp 900.000 | Rp 1.150.000 | Rp 1.500.000 |

Tambahan bunga premium: Anggrek Rp 75.000, Tulip Rp 50.000, Hortensia Rp 50.000, Lili Rp 25.000; bunga lain Rp 0. `maxFactor` = 1,35.

## Endpoint API

Publik:

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/custom/options` | Bunga dan warna aktif serta tabel tarif. Di-cache singkat. |
| POST | `/api/orders` | Sudah ada. Diperluas: `type: 'CUSTOM'` menerima `customItem` (kind, size, occasion, flowerIds, colorIds berurutan, otherFlowers, wrapping, cardMessage, floristNote, photoUrls). Backend menghitung estimasi. |
| GET | `/api/orders/:code` | Sudah ada (ringkasan tanpa data pribadi). Ditambah `paymentDeadline`, estimasi, harga final, ongkir. |
| POST | `/api/orders/:code/proofs` | Sudah ada. Ditolak bila status bukan `MENUNGGU_PEMBAYARAN` atau `paymentDeadline` lewat. |

Tidak ada endpoint `POST /custom/estimasi`. Frontend menghitung dari `/custom/options`, dan backend menghitung ulang saat pesanan dibuat.

Admin (wajib login):

| Method | Path | Keterangan |
| --- | --- | --- |
| PATCH | `/api/admin/orders/:id/custom-price` | Sudah ada, diperluas. Body: `items: [{ id, finalPrice, note? }]`, `shippingFee` (wajib bila diantar). `note` per item wajib bila harga di luar perkiraan dan tersimpan di `CustomItem.adminNote`. Hanya untuk `MENUNGGU_HARGA`; setelah terkirim ditolak (409). |
| GET | `/api/admin/dashboard` | Sudah ada. Ditambah `awaitingPrice` (jumlah) dan `awaitingPriceOrders` (maks. 10, terlama dulu) untuk ditampilkan paling atas. |
| PATCH | `/api/admin/orders/:id/shipping-fee` | Baru. Ongkir pesanan katalog yang diantar. |
| PATCH | `/api/admin/orders/:id/order-status` | Sudah ada. Saat ke `DIBATALKAN` ditambah `cancelReason`. |

Semua body divalidasi dengan Zod (`server/src/validators`).

## Kasus khusus

- **Halaman ditutup di tengah wizard**: pilihan tetap ada di `sessionStorage`, dan dihapus setelah pesanan terkirim.
- **Bunga/warna dinonaktifkan saat pelanggan memilih**: `POST /api/orders` menolak dengan pesan berisi nama bunga. Frontend kembali ke langkah 2 dan menandai bunga tersebut.
- **Tarif berubah saat pelanggan memilih**: backend memakai tarif terbaru; perkiraan di halaman sukses mengikuti angka dari server.
- **Admin lama tidak mengirim harga**: tidak ada pembatalan otomatis; pesanan tetap di urutan teratas daftar admin.
- **Harga final di luar rentang**: boleh, dengan catatan admin wajib.
- **Pelanggan ingin mengubah pesanan setelah harga dikirim**: lewat WhatsApp; admin membatalkan (`HARGA_DITOLAK`) dan pelanggan membuat pesanan baru. Tidak ada fitur ubah pesanan di MVP.

## Catatan implementasi

- `paymentDeadline` dikosongkan setiap kali admin mengubah status pembayaran atau status pesanan secara manual, sehingga pesanan yang sudah ditangani admin tidak dibatalkan otomatis. Ini menggantikan aturan lama "belum ada riwayat status".
- Pesanan custom yang dibatalkan sebelum diberi harga tetap berstatus pembayaran `MENUNGGU_HARGA`. Hitungan dashboard hanya memuat yang belum dibatalkan.
- Pesanan custom lama (sebelum v2) mendapat satu `CustomItem` dengan perkiraan 0 (tidak diketahui). Pemeriksaan "di luar perkiraan" dilewati untuk item seperti ini.

## Urutan pengerjaan

1. **Data**: migrasi Prisma (enum, kolom `Order`, tabel baru, migrasi data lama), seed bunga/warna/tarif, `shared/custom-estimate.ts` beserta tes.
2. **Backend**: `GET /api/custom/options`, perluasan `POST /api/orders`, aturan transisi `MENUNGGU_HARGA`, `paymentDeadline` pada job kedaluwarsa, harga final + ongkir + pesan WA, tes API.
3. **Wizard pelanggan**: `/pesan/custom` langkah 1–3, penyesuaian `/pesan` untuk custom, halaman sukses versi menunggu harga, dan pembayaran.
4. **Admin**: filter dan kartu "Menunggu harga", detail item custom, form harga final, ongkir pesanan katalog, pembatalan dengan alasan.
5. **Rapikan**: hapus perancang custom lama dan kolom custom lama di `Order`, perbarui `PRD.MD` dan ERD.

Di luar cakupan tahap ini: keranjang campuran custom + katalog, halaman admin untuk mengelola bunga/warna/tarif (sementara lewat seed atau Prisma Studio), dan pembayaran QRIS.
