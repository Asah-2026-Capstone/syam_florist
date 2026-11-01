# UI-GUIDELINES.md — Website Syam Florist

Aturan cara membangun layar: prinsip, pola halaman, form, state, teks, aksesibilitas, dan checklist review. Token dan spesifikasi komponen ada di `docs/DESIGN-SYSTEM.md`. Fitur dan aturan bisnis ada di `docs/PRD-Syam-Florist.md`.

Bila guideline ini bertentangan dengan PRD, PRD yang menang. Bila bertentangan dengan DESIGN-SYSTEM.md soal nilai token, DESIGN-SYSTEM.md yang menang.

---

## 1. Prinsip

1. **Mobile dulu.** Mayoritas customer datang dari Instagram dan Google Maps di HP. Desain dan uji di lebar 360px lebih dulu, baru diperluas ke desktop.
2. **Satu aksi utama per layar.** Hanya satu tombol `primary` yang terlihat di satu layar. Aksi lain memakai `secondary` atau `ghost`.
3. **Harga dan ketersediaan selalu terlihat.** Ini masalah utama yang diselesaikan PRD. Customer tidak boleh perlu bertanya lewat WhatsApp untuk tahu harga atau stok.
4. **Hangat dan editorial, tapi tidak berlebihan.** Serif Playfair untuk judul memberi nuansa florist premium. Body tetap Manrope yang mudah dibaca. Hiasan (tekstur, motif botani) tidak boleh mengganggu keterbacaan atau memperlambat halaman.
5. **Admin perlu cepat, bukan cantik.** Dashboard memakai token yang sama, tetapi lebih padat. Target PRD: verifikasi pembayaran < 1 menit, input transaksi offline < 2 menit.
6. **Jujur soal status.** Status pesanan dan pembayaran selalu ditampilkan dengan StatusBadge yang sama di sisi customer dan admin.

---

## 2. Layout dan responsif

### 2.1 Struktur halaman customer

```
Header (64px mobile / 80px desktop, sticky)
└── main.container-page
    ├── Judul halaman (H1, satu per halaman)
    ├── Konten (section dengan jarak space-xl)
    └── StickyActionBar (bila halaman punya aksi utama)
Bottom navigation (mobile, bila tidak ada StickyActionBar)
Footer (desktop: info toko, Instagram, jam buka)
```

### 2.2 Grid per breakpoint

| Halaman | < 640px | 640–1023px | ≥ 1024px |
| --- | --- | --- | --- |
| Katalog (grid produk) | 2 kolom | 3 kolom | 4 kolom + filter di sidebar kiri |
| Detail produk | 1 kolom: galeri → info → StickyActionBar | 1 kolom | 7/5: galeri kiri, info kanan (sticky) |
| Keranjang, checkout | 1 kolom, ringkasan di StickyActionBar | 1 kolom | 8/4: form kiri, ringkasan kanan (sticky) |
| Riwayat pesanan | Daftar kartu | Daftar kartu | Daftar kartu, maks. 800px |
| Dashboard | Drawer menu, tabel jadi kartu | Drawer menu | Sidebar 240px + konten |

### 2.3 Aturan

- Tidak boleh ada scroll horizontal halaman di lebar berapa pun ≥ 360px. Scroll horizontal hanya di dalam baris chip atau carousel.
- Gambar produk selalu punya rasio tetap (`aspect-[4/5]`) agar grid tidak loncat saat gambar dimuat.
- Konten yang tertutup header sticky atau StickyActionBar wajib diberi padding kompensasi.
- Target sentuh minimal 44×44px, jarak antar target minimal 8px.

---

## 3. Pola halaman

### 3.1 Beranda (C-01)

Urutan section: Hero → Kategori unggulan → Produk terlaris → Cara pesan (3 langkah) → Info toko dan lokasi (C-12).

- Hero: Eyebrow, H1 `display-md` (mobile) / `display-lg` (desktop), lead `body-lg`, tombol `primary` "Lihat Katalog" dan tombol `whatsapp` "Tanya via WhatsApp".
- Kategori: chip atau kartu gambar, masing-masing link ke katalog dengan filter kategori.
- Produk terlaris: carousel di mobile (kartu 70% lebar layar agar terlihat bisa digeser), grid 4 di desktop.
- Cara pesan: Pilih produk → Bayar & unggah bukti → Konfirmasi via WhatsApp.

### 3.2 Katalog (C-02)

- Atas: H1 "Katalog", kotak cari, baris FilterChip acara (scroll horizontal di mobile).
- Mobile: tombol "Filter" membuka Drawer bawah berisi kategori, rentang harga, dan urutan. Jumlah filter aktif ditampilkan di tombol: "Filter (2)".
- Desktop: filter di sidebar kiri.
- Tampilkan jumlah hasil ("24 produk") dan tombol "Hapus filter" saat ada filter aktif.
- Filter disimpan di query string agar bisa dibagikan dan bertahan saat tombol kembali ditekan.
- Produk habis tetap tampil dengan state Habis, diurutkan setelah produk tersedia. Ada toggle "Hanya yang tersedia" (kriteria penerimaan PRD).
- Hasil kosong: EmptyState "Belum ada produk yang cocok" + "Hapus filter" + tombol WhatsApp untuk pesanan custom.

### 3.3 Detail produk (C-03)

- ImageGallery, nama (`headline-sm` Playfair), harga (`font-body text-headline-sm text-secondary`), StatusBadge bila habis.
- Deskripsi, isi rangkaian, varian (SegmentedControl atau OptionCard), estimasi waktu pengerjaan.
- Aksi: "Tambah ke Keranjang" (`primary`) dan "Tanya via WhatsApp" (`whatsapp`, teks pesan terisi nama produk).
- Mobile: aksi di StickyActionBar dengan harga di kiri.
- Produk habis: tombol utama nonaktif dengan teks "Stok habis", tombol WhatsApp tetap aktif.

### 3.4 Keranjang (C-05)

- Daftar item: thumbnail, nama, varian, QuantityStepper, harga, tombol hapus (`IconButton` dengan `aria-label`).
- Ringkasan: subtotal; ongkir ditulis "Gratis (maks. 5 km dari toko)" atau "Ambil di toko".
- Bila harga atau ketersediaan berubah saat divalidasi server, tampilkan banner `warning` di atas daftar dan tandai item yang berubah.
- Kosong: EmptyState + "Lihat Katalog".

### 3.5 Checkout (C-06)

Gunakan Stepper 3 langkah: **Keranjang → Detail Pesanan → Pembayaran**.

Urutan form (satu kolom, dikelompokkan dengan judul `headline-sm`):

1. **Data penerima:** nama penerima, ucapan kartu (textarea dengan penghitung karakter).
2. **Waktu:** tanggal butuh (tanggal sebelum batas minimal nonaktif, dengan keterangan "Pesanan minimal H+1"), slot jam (FilterChip).
3. **Pengambilan:** SegmentedControl Ambil di toko / Dikirim. Bila Dikirim, munculkan field alamat dan catatan "Gratis ongkir untuk jarak maks. 5 km dari toko".
4. **Catatan untuk florist** (opsional).

Tombol "Lanjut ke Pembayaran" di StickyActionBar bersama total. Login diminta di titik ini bila belum login; data keranjang tidak boleh hilang setelah login.

### 3.6 Pembayaran (C-07)

1. Tampilkan nomor pesanan di atas, besar dan bisa disalin (`IconButton` salin + toast "Nomor pesanan disalin").
2. SegmentedControl **Bayar DP (50%)** / **Bayar Lunas**, dengan nominal masing-masing.
3. Instruksi: rekening (nomor bisa disalin) dan gambar QRIS (bisa diperbesar dan diunduh).
4. FileUpload bukti bayar.
5. Tombol "Kirim Bukti & Konfirmasi via WhatsApp" (`primary`). Setelah unggah berhasil, tampilkan layar sukses singkat, lalu buka `whatsapp_url`.
6. Layar sukses tetap menyediakan tombol "Buka WhatsApp" manual (bila pop-up diblokir) dan "Lihat Status Pesanan".

Bila opsi Midtrans aktif (C-13), tambahkan pilihan metode di atas langkah 2: **Transfer manual** dan **Bayar otomatis**. Bayar otomatis tidak menampilkan langkah 3–5.

### 3.7 Riwayat dan status pesanan (C-08)

- Daftar kartu: nomor pesanan, tanggal butuh, total, dua StatusBadge (pembayaran dan pesanan).
- Detail: timeline status vertikal (langkah selesai, aktif, belum), rincian item, ringkasan pembayaran.
- Status `ditolak`: banner `error` berisi alasan dari admin + tombol "Unggah Ulang Bukti".
- Status `menunggu_pembayaran`: tombol "Bayar Sekarang" dan "Batalkan Pesanan" (`ghost` danger, dengan Modal konfirmasi).

### 3.8 Dashboard admin dan super admin

- **Ringkasan (A-01):** 4 StatCard di atas (pesanan hari ini, menunggu verifikasi, omzet hari ini, jatuh tempo besok), lalu tabel "Perlu ditindaklanjuti" berisi pesanan `menunggu_verifikasi` terlama di atas.
- **Daftar pesanan (A-04):** kotak cari di posisi paling atas dan langsung fokus, karena admin biasanya datang dari WhatsApp dengan nomor pesanan. Filter status, tanggal butuh, dan sumber sebagai chip.
- **Detail pesanan (A-05, A-06):** dua kolom di desktop. Kiri: item, data penerima, catatan internal. Kanan (sticky): bukti bayar (bisa diperbesar), nominal, dan tombol verifikasi.
  - Tombol verifikasi: "Tandai DP", "Tandai Lunas" (`primary`), "Tolak" (`danger`, membuka Modal dengan alasan wajib).
  - Tombol ubah status pesanan hanya menampilkan transisi yang valid. Transisi yang belum boleh (misalnya ke Diproses sebelum DP) tidak ditampilkan, atau ditampilkan nonaktif dengan tooltip alasannya.
- **Input transaksi offline (A-08):** satu form pendek (maks. 5 field wajib), tombol "Simpan & Tambah Lagi" untuk input beruntun.
- **Kelola produk (A-02):** tabel/kartu dengan toggle Tersedia/Habis langsung di baris (tanpa membuka form), karena ini perubahan paling sering.
- **Menu super admin** (Akun Admin, Pengaturan Toko, Laporan Bulanan, Log Aktivitas) tidak dirender sama sekali untuk role admin. Jangan hanya disembunyikan dengan CSS.

---

## 4. Form

- Satu kolom. Label di atas field, bukan placeholder sebagai label.
- Validasi saat field ditinggalkan (`onBlur`) dan saat submit. Jangan tampilkan error saat pengguna baru mulai mengetik.
- Saat submit gagal, scroll dan fokus ke field error pertama, lalu tampilkan ringkasan di atas form bila error lebih dari satu.
- Pesan error menjelaskan cara memperbaiki: "Tanggal butuh minimal besok (22 Nov 2026)", bukan "Tanggal tidak valid".
- Field opsional ditandai "(opsional)"; field wajib tidak perlu ditandai berlebihan bila sebagian besar field memang wajib.
- Pakai `type` dan `inputmode` yang tepat (`email`, `tel`, `numeric`) dan `autocomplete` (`name`, `tel`, `street-address`) agar keyboard HP sesuai.
- Tombol submit tetap aktif; tampilkan error saat diklik, jangan nonaktifkan tanpa penjelasan.
- Pertahankan isian saat terjadi error server. Pengguna tidak boleh mengetik ulang.
- Form panjang di dashboard: tombol simpan juga di bagian atas, atau di bar sticky.

---

## 5. State dan feedback

Setiap layar yang memuat data wajib menangani empat state ini:

| State | Pola |
| --- | --- |
| Loading | Skeleton berbentuk konten asli. Spinner hanya untuk tombol dan aksi < 2 detik. |
| Kosong | EmptyState dengan judul, penjelasan, dan satu aksi |
| Error | ErrorState dengan pesan sederhana + "Coba lagi"; data lama tetap ditampilkan bila ada |
| Berhasil | Konten |

Feedback aksi:

| Aksi | Feedback |
| --- | --- |
| Tambah ke keranjang | Toast "Ditambahkan ke keranjang" + tombol "Lihat", badge keranjang naik |
| Simpan di dashboard | Toast sukses; tetap di halaman |
| Aksi merusak (tolak, batalkan, hapus) | Modal konfirmasi yang menyebut objeknya: "Tolak pembayaran SF-261121-0007?" |
| Unggah file | Progress bar, lalu preview |
| Proses > 5 detik | Teks keterangan: "Mengunggah bukti bayar… jangan tutup halaman ini" |
| Rekomendasi AI gagal/lambat | Tampilkan hasil filter acara biasa dengan catatan kecil "Menampilkan produk sesuai acara". Jangan tampilkan error. |

---

## 6. Teks dan bahasa

- Seluruh antarmuka berbahasa Indonesia. Nada ramah, singkat, dan sopan; sapa dengan "kamu" di sisi customer (sesuai nada prototype). Di dashboard, nada netral dan ringkas.
- Tombol memakai kata kerja yang menjelaskan hasilnya: "Kirim Pesanan", "Tandai Lunas", bukan "OK" atau "Submit".
- Hindari istilah teknis: "Gagal memuat produk. Periksa koneksi lalu coba lagi.", bukan "Error 500" atau "Network Error".
- Konsisten memakai istilah PRD: **pesanan** (bukan order), **bukti bayar**, **DP**, **Lunas**, **tanggal butuh**, **ambil di toko**, **dikirim**.
- Huruf kapital: judul dan tombol memakai Kapital di Awal Kata Penting ("Lihat Katalog"); kalimat biasa memakai huruf kapital hanya di awal.

### Format

| Data | Format | Contoh |
| --- | --- | --- |
| Uang | `Rp` + spasi + pemisah titik, tanpa desimal | Rp 250.000 |
| Tanggal | Hari, tanggal bulan singkat tahun | Sabtu, 21 Nov 2026 |
| Jam | 24 jam dengan titik + WIB | 14.00 WIB |
| Rentang jam | | 10.00–12.00 WIB |
| Nomor HP | Dengan spasi per 4 digit | 0856 2457 0697 |
| Nomor pesanan | Huruf kapital, monospace opsional | SF-261121-0007 |
| Jarak | | maks. 5 km |

---

## 7. Gambar dan ikon

- Foto produk: rasio 4:5, latar terang dan seragam bila memungkinkan, dikompres ke WebP ≤ 200 KB, dengan `srcset` untuk 1× dan 2×.
- `loading="lazy"` untuk semua gambar di bawah layar pertama. Gambar hero dan produk pertama tanpa lazy.
- `alt` menjelaskan produk: "Buket mawar merah 12 tangkai dengan kertas kraft". Gambar dekoratif memakai `alt=""`.
- Data dummy wajib diberi label yang jelas di data (misalnya nama diawali "[Contoh]" atau watermark), sesuai PRD.
- Ikon dari Material Symbols Outlined saja. Jangan mencampur set ikon lain.
- Jangan memakai foto tokoh publik, logo merek lain, atau karakter berlisensi.

---

## 8. Aksesibilitas

Target: WCAG 2.1 AA.

- Kontras teks ≥ 4.5:1, teks besar (≥ 24px atau ≥ 19px tebal) ≥ 3:1, border komponen UI ≥ 3:1. Pakai pasangan warna yang sudah dicek di DESIGN-SYSTEM.md.
- Semua aksi bisa dilakukan dengan keyboard. Urutan Tab mengikuti urutan visual.
- Focus ring terlihat di semua elemen interaktif (`focus-visible`). Dilarang `outline-none` tanpa pengganti.
- Satu `h1` per halaman, heading berurutan tanpa melompat level.
- Landmark: `header`, `nav`, `main`, `footer`. Tambah link "Lompat ke konten" di awal halaman.
- Field form punya `label` terhubung; error memakai `aria-invalid` dan `aria-describedby`.
- Tombol ikon punya `aria-label`. Ikon dekoratif `aria-hidden="true"`.
- Perubahan dinamis (toast, jumlah keranjang, hasil filter) diumumkan lewat `aria-live="polite"`.
- Warna tidak jadi satu-satunya pembawa informasi; status selalu memakai teks.
- Halaman tetap bisa dipakai saat teks diperbesar 200%.
- Hormati `prefers-reduced-motion`.

---

## 9. Performa (bagian dari UI)

Target PRD: katalog tampil < 3 detik di 4G.

- Muat font dengan `display=swap` dan hanya weight yang tercantum di DESIGN-SYSTEM.md.
- Lazy-load halaman dashboard (`React.lazy`) agar tidak membebani bundle customer.
- Pagination atau "Muat lebih banyak" di katalog; jangan memuat semua produk sekaligus.
- Cek Lighthouse mobile untuk beranda, katalog, dan detail produk sebelum demo: Performance ≥ 80, Accessibility ≥ 90.

---

## 10. Do dan don't

| Lakukan | Jangan |
| --- | --- |
| Pakai komponen dari `components/ui` | Menyalin markup komponen ke halaman |
| Pakai token (`text-body-sm`, `text-on-surface-variant`) | `text-[10px]`, `text-outline` untuk teks, warna hex langsung |
| Satu tombol `primary` per layar | Dua tombol hijau tua bersebelahan |
| Tampilkan harga dan status ketersediaan di kartu produk | Menyembunyikan harga di balik "Tanya via WhatsApp" |
| Konfirmasi aksi merusak dengan Modal | Menolak pembayaran dengan satu klik |
| Tampilkan transisi status yang valid saja | Membiarkan admin memilih status yang akan ditolak server |
| Uji di HP sungguhan | Hanya menguji di DevTools desktop |
| Italic Playfair untuk satu kata aksen | Seluruh judul italic |

---

## 11. Checklist review UI (untuk setiap PR)

- [ ] Nyaman dipakai di 360px, 768px, dan 1280px; tidak ada scroll horizontal.
- [ ] Hanya memakai token dan komponen dari DESIGN-SYSTEM.md (tidak ada `text-[..px]` untuk teks, tidak ada hex langsung).
- [ ] State loading, kosong, error, dan berhasil sudah ada.
- [ ] Semua elemen interaktif bisa dipakai dengan keyboard dan punya focus ring.
- [ ] Tombol ikon punya `aria-label`; gambar punya `alt` yang tepat.
- [ ] Teks berbahasa Indonesia, istilah sesuai PRD, format Rupiah/tanggal benar.
- [ ] Satu aksi `primary` per layar.
- [ ] StatusBadge memakai pemetaan dari `lib/status.ts`.
- [ ] Menu dan tombol sesuai role (cek dengan akun customer, admin, dan super admin).
- [ ] Screenshot mobile dan desktop dilampirkan di PR.
