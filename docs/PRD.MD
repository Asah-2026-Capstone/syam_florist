# Syam Florist Katalog

---

## 1. Ringkasan & Tujuan Aplikasi
*Bagian ini menjelaskan gambaran umum proyek agar dipahami bersama oleh pemilik toko dan tim pengembang.*
- **Nama Aplikasi**: Syam Florist Katalog
- **Penjelasan Singkat**: Website katalog digital dan pemesanan online untuk toko buket bunga Syam Florist di Depok. Pelanggan bisa melihat katalog, meminta rekomendasi bunga dengan bantuan AI, dan memesan langsung tanpa harus menunggu balasan WhatsApp.
- **Masalah yang Diselesaikan**:
  - Pelanggan sering bertanya katalog, harga, dan stok lewat WhatsApp, dan balasannya lama, terutama saat musim sidang dan wisuda atau ketika pemilik sedang mengerjakan dekorasi di luar toko.
  - Transaksi dicatat manual di buku tulis yang hanya memuat nominal dan nama produk, sehingga rekap penjualan sulit dibuat.
  - Pelanggan bingung memilih jenis bunga yang sesuai dengan acara mereka.
  - Status pembayaran (DP atau Lunas) sulit dipantau dengan rapi.
- **Pengguna Aplikasi**:
  - Pelanggan (mahasiswa sidang atau wisuda, serta masyarakat umum): melihat katalog, meminta rekomendasi AI, memesan produk siap jadi atau custom, dan melihat status pesanan. Tidak perlu login.
  - Admin atau pemilik toko: login dengan email dan password untuk mengelola produk, pesanan, pembayaran, transaksi manual, dan laporan penjualan.
- **Target Keberhasilan**:
  - Pelanggan dapat memesan tanpa menunggu balasan chat manual.
  - Seluruh pesanan tercatat di database dan dapat dipantau dari dashboard admin.
  - Rekap penjualan harian dan bulanan dapat dilihat dalam hitungan detik, bukan dari buku tulis.
  - Waktu input transaksi manual oleh admin kurang dari satu menit per transaksi.
  - Website dapat diakses publik secara online menggunakan layanan free tier.

---

## 2. Batasan Pembuatan Sistem (Versi Awal MVP)
*Menegaskan fitur apa yang dikerjakan di versi awal dan apa yang sengaja ditunda agar aplikasi cepat selesai dan tidak membengkak (mencegah scope creep).*

### ✅ Yang Dikerjakan:
- Katalog produk dengan gambar, nama, harga, kategori, status tersedia atau habis, serta filter kategori dan acara.
- Halaman rekomendasi bunga berbasis AI (maksimal 3 jenis bunga beserta penjelasan dan rekomendasi produk yang ada di katalog).
- Pemesanan produk siap jadi maupun custom dengan referensi desain berupa unggahan gambar dan teks catatan.
- Pengisian data pemesanan: nama, nomor WhatsApp, tanggal dan jam pengambilan atau pengiriman, metode (ambil di toko atau diantar), dan ucapan kartu.
- Halaman ringkasan pesanan setelah dikirim, berisi kode pesanan dan instruksi transfer manual.
- Unggah bukti transfer oleh pelanggan (opsional) dan verifikasi oleh admin.
- Cek status pesanan publik menggunakan kode pesanan dan nomor WhatsApp.
- Login admin dengan email dan password.
- Kelola produk: tambah, ubah, hapus, unggah gambar, dan tandai tersedia atau habis.
- Daftar pesanan masuk dengan filter status, halaman detail pesanan, serta perubahan status pembayaran (Menunggu Pembayaran, DP, Lunas) dan status pesanan (Diproses, Selesai, Dibatalkan).
- Input transaksi manual untuk penjualan langsung di toko atau melalui WhatsApp.
- Ringkasan penjualan: total pendapatan, jumlah transaksi harian dan bulanan, produk terlaris, dan filter rentang tanggal.
- Notifikasi WhatsApp otomatis melalui WhatsApp Gateway ke pelanggan dan admin saat pesanan dibuat atau status berubah.

### ⛔ Yang Tidak Dikerjakan di Versi Awal:
- Pembayaran otomatis melalui payment gateway (Midtrans, Xendit, dan sejenisnya). Pembayaran pada versi awal menggunakan transfer manual.
- Registrasi akun pelanggan, login pelanggan, dan riwayat pesanan per akun.
- Keranjang belanja multi-produk dalam satu transaksi. Satu pesanan berisi satu produk atau satu item custom.
- Pengelolaan stok berbasis jumlah unit (stok hanya berupa status tersedia atau habis).
- Multi-cabang, multi-admin dengan peran berbeda, dan manajemen karyawan.
- Aplikasi mobile native (aplikasi cukup responsif di browser HP).
- Pengiriman terintegrasi dengan kurir dan perhitungan ongkir otomatis. Ongkir dikonfirmasi admin melalui WhatsApp.
- Ekspor laporan ke PDF. Versi awal hanya menyediakan ekspor CSV.

---

## 3. Daftar Halaman & Struktur Menu (Pages & Routing)
*Daftar lengkap halaman yang harus dibuat, dikelompokkan berdasarkan area atau peran pengguna (Role).*

### A. Public Area (Tanpa Login, Diakses Pelanggan)
- `/` (Beranda): Hero banner bertema botani, pintasan kategori produk, produk unggulan, cara pemesanan dalam tiga langkah, dan ajakan mencoba rekomendasi AI.
- `/katalog` (Katalog Produk): Daftar produk dengan filter kategori dan acara, pencarian nama produk, serta label status Tersedia atau Habis.
- `/produk/:slug` (Detail Produk): Galeri gambar, nama, harga, deskripsi, kategori, acara yang cocok, status ketersediaan, dan tombol Pesan Sekarang.
- `/rekomendasi` (Rekomendasi Bunga AI): Kolom pertanyaan pelanggan, contoh pertanyaan cepat, hasil maksimal tiga jenis bunga dengan penjelasan, serta kartu produk yang relevan dari katalog. Jika AI gagal atau lambat, tampil pesan dan tombol menuju katalog.
- `/pesan` (Form Pemesanan): Pilihan produk siap jadi atau custom, input data pelanggan, jadwal pengambilan atau pengiriman, metode penerimaan, ucapan kartu, dan unggah referensi desain. Parameter `?produk=slug` mengisi produk secara otomatis.
- `/pesan/sukses/:kode` (Ringkasan & Instruksi Bayar): Kode pesanan, ringkasan lengkap, nomor rekening tujuan transfer, batas waktu DP, tombol salin kode, tombol kirim ke WhatsApp admin, dan form unggah bukti transfer.
- `/cek-pesanan` (Cek Status Pesanan): Form kode pesanan dan nomor WhatsApp untuk melihat status pembayaran dan status pesanan.
- `/tentang` (Tentang Kami): Cerita toko Syam Florist, nilai usaha, dan area layanan Depok.
- `/kontak` (Kontak & Lokasi): Alamat toko, jam operasional, tombol chat WhatsApp, dan peta statis.
- `/*` (Halaman Tidak Ditemukan): Halaman 404 bertema botani dengan tombol kembali ke beranda.

### B. Admin Area (Setelah Login Email & Password)
- `/admin/login` (Login Admin): Form email dan password, dengan pesan kesalahan yang jelas.
- `/admin/dashboard` (Ringkasan Utama): Kartu angka pesanan hari ini, pesanan menunggu pembayaran, pendapatan bulan ini, dan daftar pesanan terbaru.
- `/admin/pesanan` (Daftar Pesanan): Tabel pesanan dengan filter status pembayaran, status pesanan, tanggal, dan pencarian kode atau nama pelanggan.
- `/admin/pesanan/:id` (Detail Pesanan): Seluruh data pesanan, referensi desain, bukti transfer, tombol ubah status pembayaran dan status pesanan, catatan admin, dan tombol kirim notifikasi WhatsApp ulang.
- `/admin/transaksi/baru` (Input Transaksi Manual): Form penjualan langsung di toko atau WhatsApp dengan produk, jumlah, harga, metode bayar, dan catatan komposisi bunga.
- `/admin/produk` (Kelola Produk): Tabel produk dengan pencarian, filter kategori, dan tombol cepat Tersedia atau Habis.
- `/admin/produk/baru` (Tambah Produk): Form produk lengkap dengan unggah gambar.
- `/admin/produk/:id/edit` (Ubah Produk): Form yang sama dengan data terisi, serta tombol hapus dengan konfirmasi.
- `/admin/laporan` (Ringkasan Penjualan & Laporan): Pilihan rentang tanggal, total pendapatan, jumlah transaksi harian dan bulanan, grafik penjualan, tabel produk terlaris, dan tombol ekspor CSV.

---

## 4. Pedoman UI/UX & Design System
*Panduan visual konkret agar AI coding assistant tidak membuat UI yang kaku atau default.*
- **Skema Warna**:
  - Primary (hijau tua botani): #0E1E15
  - Secondary (aksen terracotta): #845147
  - Background (krem hangat): #FCF9F3
  - Surface (kartu dan panel): #FFFFFF dengan opasitas 80 persen di atas background krem
  - Teks utama: #0E1E15. Teks sekunder: #5A665F
  - Garis pemisah: #E8E1D5
  - Status Tersedia: hijau daun #3F6B4E. Status Habis: merah bata #A23E2E. Status DP: kuning ocre #B7862B. Status Lunas: hijau tua #0E1E15 dengan latar hijau muda #E3EDE6.
- **Tipografi**:
  - Heading dan judul besar menggunakan Playfair Display (serif), bobot 600 hingga 700.
  - Body, tombol, label, dan tabel menggunakan Manrope (sans-serif), bobot 400, 500, dan 700.
  - Ukuran dasar teks 16px agar nyaman dibaca di HP. Judul hero pada desktop hingga 56px dan turun menyesuaikan layar kecil.
  - Angka harga menggunakan Manrope bobot 700 agar mudah dibaca.
- **Aturan Komponen**:
  - Sudut membulat: kartu dan panel menggunakan rounded-2xl. Tombol, input, dan badge menggunakan rounded-xl. Badge status berbentuk pil (rounded-full).
  - Bayangan: shadow-sm untuk kartu biasa, shadow-md saat hover pada kartu produk, dan shadow-lg hanya untuk modal.
  - Tombol utama berwarna primary (#0E1E15) dengan teks krem. Tombol sekunder berwarna terracotta (#845147) untuk aksi penting seperti Pesan atau Simpan. Tombol ghost untuk aksi sekunder.
  - Target sentuh minimal 44px untuk seluruh tombol dan kontrol di HP.
  - Input memiliki label di atas, pesan validasi di bawah input berwarna merah bata, dan ikon pendukung dari Lucide.
  - Tabel admin di desktop berubah menjadi daftar kartu di layar kecil.
  - Ilustrasi bunga atau ornamen daun tipis digunakan sebagai aksen dekoratif (SVG ringan), bukan gambar berat.
  - Setiap aksi yang menyimpan atau memanggil server menampilkan indikator: tombol berubah menjadi "Memproses..." dengan ikon putar, lalu muncul toast hijau untuk berhasil atau toast merah untuk gagal dengan penjelasan singkat.
- **Nuansa & Vibe**: Warm, natural, dan premium yang tidak berlebihan. Banyak ruang kosong (whitespace), tekstur krem yang lembut, dan ornamen botani yang tipis. Bahasa visual terasa seperti toko bunga yang rapi, bukan situs mewah. Animasi halus berupa fade-in dan naik sedikit (durasi 300 milidetik) saat kartu muncul, serta transisi hover yang lembut. Hindari animasi yang mengganggu.
- **Responsivitas**: Mobile-first. Breakpoint utama 640px, 768px, 1024px, dan 1280px. Navigasi HP menggunakan menu hamburger dengan panel slide dari bawah. Dashboard admin di HP menggunakan navigasi bawah (bottom navigation) dengan lima menu utama.

---

## 5. Pembagian Hak Akses Pengguna
*Tabel hak akses yang menentukan siapa saja yang boleh melihat, mengedit, atau mengelola data.*

Syam Florist Katalog bersifat **Public Web tanpa login untuk pelanggan**. Seluruh pengunjung memiliki akses publik penuh ke katalog, rekomendasi AI, pemesanan, cek status pesanan, dan unggah bukti transfer. Hanya pemilik toko (admin) yang perlu login untuk mengakses dashboard.

| Menu / Halaman | Publik (Pelanggan Tanpa Login) | Admin / Pemilik Toko (Login) |
| :--- | :---: | :---: |
| Beranda, Tentang, Kontak | ✅ | ✅ |
| Katalog & Detail Produk | ✅ | ✅ |
| Rekomendasi Bunga AI | ✅ | ✅ |
| Form Pemesanan & Ringkasan Pesanan | ✅ | ✅ |
| Cek Status Pesanan (kode + WhatsApp) | ✅ | ✅ |
| Unggah Bukti Transfer (oleh pelanggan) | ✅ | ✅ |
| Login Admin | ✅ | ✅ |
| Dashboard Ringkasan | ❌ | ✅ |
| Daftar & Detail Pesanan | ❌ | ✅ |
| Ubah Status Pembayaran & Status Pesanan | ❌ | ✅ |
| Input Transaksi Manual | ❌ | ✅ |
| Kelola Produk (tambah, ubah, hapus, status stok) | ❌ | ✅ |
| Laporan & Ringkasan Penjualan | ❌ | ✅ |
| Ekspor Laporan CSV | ❌ | ✅ |

---

## 6. Alur Kerja dan Fitur Utama
*Menjelaskan cara kerja setiap fitur utama dalam bahasa yang mudah dipahami serta aturan logikanya.*

### A. Katalog Produk
1. **Cara Kerja**: Pelanggan membuka halaman katalog. Daftar produk tampil dalam grid. Pelanggan dapat memilih kategori (Buket Mawar, Buket Lili, Buket Uang, Karangan Bunga Papan, Standing Flower, Dekorasi Acara) atau acara (Wisuda, Sidang, Pernikahan, Ulang Tahun, Duka, Grand Opening, Umum). Produk berstatus Habis tetap tampil dengan label Habis dan tombol Pesan dinonaktifkan. Pelanggan juga dapat mengetik nama produk pada kolom pencarian.
2. **Aturan Sistem**:
   - Filter kategori dan acara dapat dikombinasikan.
   - Produk hanya tampil di katalog jika kolom `isPublished` bernilai true. Admin dapat menyembunyikan produk tanpa menghapusnya.
   - Pencarian bersifat tidak sensitif huruf besar dan kecil, serta mencari di nama dan deskripsi produk.
   - Gambar produk wajib dioptimalkan (ukuran maksimal 1600px, format WebP) saat diunggah.
   - Data katalog publik di-cache selama 60 detik di sisi server.

### B. Rekomendasi Bunga Berbasis AI
1. **Cara Kerja**:
   - Pelanggan membuka halaman rekomendasi dan menulis kebutuhan, misalnya "rekomendasi bunga untuk wisuda" atau "bunga untuk ucapan ulang tahun ibu".
   - Pelanggan juga dapat memilih contoh pertanyaan cepat, seperti Wisuda, Pernikahan, Ulang Tahun, Duka Cita, atau Grand Opening.
   - Sistem mengirim pertanyaan ke server. Server membaca daftar produk yang tersedia di katalog, lalu meminta AI (Google Gemini) memberi jawaban.
   - AI menghasilkan maksimal tiga jenis bunga. Setiap jenis berisi nama bunga, definisi singkat, makna atau alasan cocok untuk acara tersebut, dan satu produk dari katalog yang paling relevan beserta alasannya.
   - Hasil ditampilkan sebagai teks deskripsi ramah khas toko, diikuti kartu produk yang benar-benar ada di katalog dengan tombol Lihat Produk dan Pesan.
2. **Aturan Sistem**:
   - Pertanyaan pelanggan dibatasi 5 sampai 300 karakter. Pertanyaan di luar konteks bunga, acara, atau toko ditolak dengan pesan ramah.
   - AI hanya boleh merekomendasikan produk yang ada di katalog dengan status tersedia. Server memvalidasi setiap ID produk yang dikembalikan AI terhadap database. ID yang tidak valid dibuang.
   - Jumlah jenis bunga dibatasi maksimal tiga.
   - Batas waktu tunggu AI adalah 12 detik. Jika melewati batas, gagal, atau kuota habis, pelanggan melihat pesan: "Maaf, asisten rekomendasi sedang sibuk. Silakan jelajahi katalog kami atau coba lagi beberapa saat lagi." Tombol menuju katalog ditampilkan.
   - Setiap pelanggan dibatasi 10 permintaan rekomendasi per 15 menit per alamat IP (rate limit) untuk menjaga kuota gratis.
   - Hasil rekomendasi tidak disimpan ke database. Hanya jumlah pemanggilan dicatat untuk pemantauan.
   - Setiap hasil ditutup dengan catatan bahwa rekomendasi bersifat saran dan ketersediaan dikonfirmasi saat pemesanan.

### C. Pemesanan Produk atau Custom
1. **Cara Kerja**:
   - Pelanggan memilih produk dari katalog atau membuka form pemesanan secara langsung.
   - Pelanggan memilih jenis pesanan: Produk Siap Jadi atau Custom.
   - Untuk produk siap jadi, pelanggan memilih produk dan jumlah. Untuk custom, pelanggan memilih kategori dasar, lalu mengisi jenis bunga, warna, bentuk, dan desain.
   - Pelanggan mengisi nama, nomor WhatsApp, tanggal dan jam pengambilan atau pengiriman, serta metode (Ambil di Toko atau Diantar). Jika diantar, alamat wajib diisi.
   - Pelanggan dapat menulis ucapan kartu dan mengunggah referensi desain berupa gambar, teks deskripsi, atau keduanya.
   - Setelah dikirim, sistem membuat pesanan dengan kode unik, lalu menampilkan halaman ringkasan dengan instruksi transfer dan form unggah bukti transfer.
   - Notifikasi WhatsApp dikirim ke pelanggan (konfirmasi pesanan dan instruksi bayar) dan ke admin (pesanan baru).
2. **Aturan Sistem**:
   - Produk berstatus Habis tidak dapat dipesan. Sistem menolak pesanan dengan pesan yang jelas.
   - Tanggal pengambilan minimal H+1 dari waktu pemesanan. Pesanan custom minimal H+2. Tanggal lebih dari 60 hari ke depan ditolak.
   - Jam pengambilan dipilih dari slot 08.00 sampai 20.00 dengan interval 30 menit.
   - Nomor WhatsApp harus diawali 08 atau 62 dan memiliki panjang 10 sampai 14 digit. Sistem menormalkan format menjadi 62xxxxxxxxxx.
   - Nama pelanggan minimal 3 karakter. Ucapan kartu maksimal 200 karakter.
   - Catatan desain custom maksimal 1000 karakter.
   - Referensi desain berupa gambar: format JPG, PNG, atau WebP, maksimal 5 MB per file, maksimal 3 file.
   - Harga produk siap jadi diambil dari database saat pesanan dibuat, bukan dari kiriman browser, agar tidak dapat dimanipulasi.
   - Pesanan custom dibuat dengan harga awal Rp 0 dan status "Menunggu Estimasi". Admin mengisi harga final dari halaman detail pesanan. Pelanggan melihat harga final pada halaman cek status.
   - Kode pesanan berformat SF-YYMMDD-XXXX (XXXX adalah 4 karakter acak huruf dan angka tanpa karakter membingungkan).
   - Seluruh pemesanan harus lolos validasi Zod di frontend dan di backend.

### D. Instruksi Pembayaran Transfer Manual dan Verifikasi
1. **Cara Kerja**:
   - Pada halaman ringkasan pesanan, pelanggan melihat nama bank, nomor rekening, dan atas nama pemilik toko, serta nominal DP (50 persen dari total) dan total pelunasan.
   - Pelanggan melakukan transfer lalu mengunggah bukti transfer (gambar) dan mengisi nominal yang sudah ditransfer dan tanggal transfer. Bukti dapat dikirim sebelum atau sesudah transfer, tetapi status pesanan tidak berubah sampai admin memverifikasi.
   - Admin melihat bukti di halaman detail pesanan, memeriksa mutasi rekening, lalu mengubah status pembayaran menjadi DP atau Lunas.
   - Setiap perubahan status pembayaran memicu notifikasi WhatsApp ke pelanggan.
   - Pelanggan dapat memantau status kapan saja melalui halaman cek status.
2. **Aturan Sistem**:
   - Status pembayaran: Menunggu Pembayaran (belum ada DP), DP (sudah DP dan sisa belum lunas), dan Lunas.
   - Status pesanan: Menunggu Konfirmasi (default), Diproses, Selesai, dan Dibatalkan.
   - Perubahan status pembayaran yang valid: Menunggu Pembayaran ke DP, Menunggu Pembayaran ke Lunas, DP ke Lunas. Perubahan mundur hanya dapat dilakukan admin dengan catatan wajib.
   - Pesanan yang sudah Dibatalkan tidak dapat diubah kembali kecuali admin membuka dengan catatan alasan.
   - Pesanan tidak dapat ditandai Selesai jika status pembayaran belum Lunas, kecuali admin mencentang konfirmasi pelunasan di tempat.
   - Setiap perubahan status dicatat di riwayat pesanan (siapa, kapan, dari status apa ke status apa).
   - Kolom `amountPaid` akumulatif dan menjadi dasar perhitungan pendapatan di laporan.

### E. Kelola Produk & Stok
1. **Cara Kerja**: Admin membuka menu Kelola Produk, menambah produk baru dengan mengisi nama, kategori, acara, harga, deskripsi, dan mengunggah gambar. Admin dapat mengubah atau menghapus produk, serta menandai status Tersedia atau Habis langsung dari tabel melalui tombol sakelar.
2. **Aturan Sistem**:
   - Nama produk wajib diisi, minimal 3 karakter, dan maksimal 80 karakter.
   - Harga wajib berupa angka bulat lebih dari atau sama dengan 10.000 dan kelipatan 1.000.
   - Minimal satu gambar wajib diunggah untuk produk yang dipublikasikan.
   - Slug dibuat otomatis dari nama dan harus unik.
   - Produk yang sudah memiliki pesanan tidak dapat dihapus permanen. Sistem menawarkan opsi menyembunyikan produk (isPublished = false).
   - Pengubahan status Habis langsung menyembunyikan tombol Pesan di halaman publik, tanpa perlu menunggu refresh cache.

### F. Input Transaksi Manual
1. **Cara Kerja**: Admin membuka menu Transaksi Baru dan memilih produk dari daftar, atau mengetik nama produk bebas jika produk tidak ada di katalog. Admin mengisi jumlah, harga satuan (otomatis terisi dari produk), metode bayar (Tunai, Transfer, QRIS), status pembayaran, dan catatan komposisi bunga (misalnya "mawar merah 12 tangkai, baby breath, pita satin merah"). Setelah disimpan, transaksi muncul di daftar pesanan dengan label Sumber: Manual.
2. **Aturan Sistem**:
   - Jumlah minimal 1 dan maksimal 999.
   - Harga satuan minimal Rp 1.000. Total dihitung otomatis dan tidak dapat diubah langsung tanpa mengubah harga satuan.
   - Transaksi manual dapat langsung ditandai Lunas, sehingga langsung masuk ke pendapatan.
   - Transaksi manual tidak mengirim notifikasi WhatsApp otomatis kecuali admin memilih opsi kirim ringkasan.
   - Field nama pelanggan bersifat opsional untuk transaksi di tempat, tetapi wajib jika pembayaran berstatus DP.

### G. Ringkasan Penjualan & Laporan
1. **Cara Kerja**: Dashboard menampilkan kartu ringkasan hari ini. Halaman Laporan menampilkan total pendapatan, jumlah transaksi, rata-rata nilai transaksi, grafik pendapatan harian atau bulanan, dan tabel produk terlaris. Admin dapat memilih rentang tanggal dengan preset (Hari Ini, 7 Hari, Bulan Ini, Bulan Lalu) atau rentang bebas. Data dapat diunduh dalam format CSV.
2. **Aturan Sistem**:
   - Pendapatan dihitung dari jumlah `amountPaid` pada pesanan dengan status pembayaran DP atau Lunas, serta transaksi manual.
   - Pesanan Dibatalkan tidak dihitung dalam pendapatan maupun jumlah transaksi.
   - Produk terlaris dihitung berdasarkan total jumlah unit terjual pada rentang tanggal yang dipilih.
   - Rentang tanggal maksimal 366 hari agar kueri tetap cepat.
   - Zona waktu yang digunakan adalah Asia/Jakarta (WIB).
   - Ekspor CSV berisi kolom: kode pesanan, tanggal, nama pelanggan, produk, jumlah, total, dibayar, status pembayaran, status pesanan, dan sumber.

### H. Notifikasi WhatsApp (WhatsApp Gateway)
1. **Cara Kerja**: Sistem mengirim pesan otomatis melalui penyedia WhatsApp Gateway (contoh rujukan: Fonnte). Pesan dikirim saat pesanan baru dibuat, saat bukti transfer diterima, saat status pembayaran berubah, dan saat status pesanan menjadi Selesai atau Dibatalkan.
2. **Aturan Sistem**:
   - Setiap pengiriman dicatat di tabel `whatsapp_logs` dengan status Terkirim atau Gagal.
   - Jika pengiriman gagal, sistem mencoba ulang maksimal dua kali dengan jeda 10 detik. Jika tetap gagal, admin melihat tanda peringatan di detail pesanan dan dapat mengirim ulang secara manual.
   - Notifikasi tidak menghentikan proses pemesanan. Pesanan tetap tersimpan meskipun notifikasi gagal.
   - Format pesan menggunakan bahasa ramah khas toko dan mencantumkan kode pesanan.

---

## 7. Alur Navigasi & Arsitektur Layout
*Peta navigasi alur halaman dan struktur tata letak (layout).*

### Arsitektur Layout (Persisten)
- **Public Layout**: Menggunakan Header (navbar sticky dengan logo Syam Florist, menu Katalog, Rekomendasi AI, Pesan, Cek Pesanan, dan tombol WhatsApp) serta Footer (alamat toko di Depok, jam operasional, tautan media sosial, dan tautan ke halaman Tentang dan Kontak). Di HP, menu berubah menjadi hamburger dan tombol Pesan tetap terlihat sebagai tombol mengambang di bagian bawah.
- **Admin Layout**: Menggunakan Sidebar di kiri (fixed) pada desktop, berisi Dashboard, Pesanan, Transaksi Baru, Produk, dan Laporan, serta tombol Keluar di bagian bawah. Di bagian atas terdapat Header kecil berisi judul halaman, indikator notifikasi pesanan baru, dan nama admin. Di HP, Sidebar berubah menjadi bottom navigation dengan lima ikon.
- **Auth Layout**: Halaman login admin menggunakan layout minimal dengan latar krem dan kartu login di tengah.

### Bagan Alur (Flowchart)
```mermaid
flowchart TD
    A[Pengunjung membuka website] --> B[Beranda]
    B --> C{Pilih tujuan}
    C -- Lihat katalog --> D[Katalog Produk]
    C -- Minta saran --> E[Rekomendasi Bunga AI]
    C -- Cek pesanan --> X[Cek Status Pesanan]
    D --> F[Detail Produk]
    E --> G{AI berhasil dan cepat?}
    G -- Ya --> H[Tampilkan maksimal 3 bunga + produk katalog]
    G -- Tidak --> I[Pesan gagal ramah + tombol ke katalog]
    I --> D
    H --> F
    F --> J{Status produk}
    J -- Habis --> K[Tombol Pesan nonaktif + saran produk serupa]
    K --> D
    J -- Tersedia --> L[Form Pemesanan]
    D --> L
    L --> M{Jenis pesanan}
    M -- Produk siap jadi --> N[Pilih produk dan jumlah]
    M -- Custom --> O[Pilih dasar, jenis, warna, bentuk, desain]
    N --> P[Isi data pelanggan, jadwal, metode, ucapan, referensi]
    O --> P
    P --> Q{Validasi Zod lolos?}
    Q -- Tidak --> R[Tampilkan pesan kesalahan per kolom]
    R --> P
    Q -- Ya --> S[Simpan pesanan + kode SF-YYMMDD-XXXX]
    S --> T[Kirim WhatsApp ke pelanggan dan admin]
    T --> U[Ringkasan pesanan + instruksi transfer DP]
    U --> V{Pelanggan unggah bukti?}
    V -- Ya --> W[Bukti tersimpan, menunggu verifikasi admin]
    V -- Tidak --> X
    W --> X
    subgraph Admin
    Y[Login admin] --> Z{Email dan password valid?}
    Z -- Tidak --> Y
    Z -- Ya --> AA[Dashboard Ringkasan]
    AA --> AB[Daftar Pesanan dengan filter]
    AB --> AC[Detail Pesanan]
    AC --> AD{Verifikasi bukti transfer}
    AD -- DP --> AE[Status: DP, kirim WA]
    AD -- Lunas --> AF[Status: Lunas, kirim WA]
    AD -- Belum cocok --> AG[Tambah catatan admin]
    AE --> AH[Ubah status pesanan: Diproses lalu Selesai]
    AF --> AH
    AA --> AI[Input Transaksi Manual]
    AI --> AJ[Tersimpan sebagai sumber Manual]
    AH --> AK[Laporan & Ringkasan Penjualan diperbarui]
    AJ --> AK
    AA --> AL[Kelola Produk: tambah, ubah, hapus, status Habis]
    AL --> D
    end
```

---

## 8. Kebutuhan Non-Fungsional (SEO, Keamanan, & Performa)
*Syarat wajib agar website siap rilis ke publik (production-ready).*
- **SEO**:
  - Setiap halaman publik wajib memiliki tag `<title>` dinamis (contoh: "Buket Mawar Wisuda | Syam Florist Depok").
  - Setiap halaman publik wajib memiliki meta description dan Open Graph tags (og:title, og:description, og:image, og:url).
  - Halaman detail produk menggunakan data JSON-LD bertipe Product (nama, harga, ketersediaan, gambar).
  - Halaman publik dirender dengan Vite SSG atau prerender untuk halaman statis (Beranda, Tentang, Kontak), sedangkan halaman katalog dan detail dirender client-side dengan data dari API.
  - Tersedia `sitemap.xml` dan `robots.txt`. Halaman admin dan cek pesanan diberi `noindex`.
  - Kata kunci lokal (Depok, florist Depok, buket wisuda Depok) digunakan secara wajar pada judul dan deskripsi.
- **Keamanan**:
  - Autentikasi admin menggunakan email dan password. Password di-hash dengan bcrypt (cost factor 12).
  - Sesi admin menggunakan JSON Web Token (JWT) yang disimpan di cookie httpOnly, secure (di produksi), sameSite lax, dengan masa berlaku 7 hari.
  - Proteksi CSRF untuk seluruh endpoint yang mengubah data, menggunakan token CSRF (double-submit cookie) atau pembatasan asal (origin check) yang ketat pada CORS.
  - Sanitasi input untuk mencegah XSS: seluruh teks yang ditampilkan di-escape oleh React, dan input teks kaya (deskripsi produk) dibersihkan dengan DOMPurify atau sanitasi di server.
  - Validasi sisi server wajib menggunakan Zod untuk setiap body request dan parameter.
  - Rate limiting menggunakan express-rate-limit: login admin 5 percobaan per 15 menit per IP, rekomendasi AI 10 per 15 menit per IP, dan pemesanan 20 per jam per IP.
  - Helmet untuk header keamanan HTTP dan konfigurasi CORS hanya mengizinkan domain frontend.
  - Unggahan file divalidasi tipe MIME dan ukurannya di server (bukan hanya ekstensi), serta gambar disimpan di layanan penyimpanan eksternal (Cloudinary), bukan di server aplikasi.
  - Nomor rekening dan data sensitif tidak disimpan di kode frontend. Nilai dibaca dari variabel lingkungan.
  - Kunci API (Gemini, WhatsApp Gateway, Cloudinary) hanya tersimpan di backend.
- **Performa**:
  - Optimasi gambar: unggahan dikonversi ke WebP dengan lebar maksimal 1600px. Frontend menggunakan atribut loading lazy dan srcset dari transformasi URL Cloudinary.
  - Lazy loading komponen berat dengan React.lazy dan Suspense, khususnya grafik laporan (Recharts) dan editor admin.
  - Caching data publik di server selama 60 detik untuk endpoint katalog dan detail produk. Cache dihapus ketika admin mengubah produk.
  - Indeks database pada kolom `slug`, `category`, `paymentStatus`, `orderStatus`, `pickupDate`, dan `createdAt`.
  - Target skor Lighthouse mobile minimal 80 untuk performa dan 90 untuk SEO dan aksesibilitas.
  - Bundel JavaScript awal di bawah 250 KB (gzip).

---

## 9. Panduan Bahasa, Copywriting, & Data Dummy
*Panduan nada bicara (Tone of Voice) dan contoh data agar prototipe terasa nyata.*
- **Gaya Bahasa**: Hangat, ramah, dan membumi, dengan sapaan "Anda" dan "Kami". Kalimat pendek dan jelas, tanpa istilah teknis. Untuk pelanggan, nadanya seperti pemilik toko yang sedang melayani langsung. Untuk admin, nadanya singkat dan langsung ke inti tugas. Contoh: "Pesanan Anda sudah kami terima. Silakan transfer DP agar pesanan segera kami proses." Contoh label admin: "Tandai Lunas", "Simpan Produk", "Kirim Ulang WhatsApp".
- **Instruksi Data Dummy**: JANGAN PERNAH MENGGUNAKAN "Lorem Ipsum". Selalu gunakan data dummy berbahasa Indonesia yang relevan dengan konteks toko bunga di Depok.
  - Produk (contoh):
    - Buket Mawar Merah Wisuda Elegan, kategori Buket Mawar, acara Wisuda, harga Rp 350.000, status Tersedia. Deskripsi: "Dua puluh tangkai mawar merah segar, dibalut kertas kraft cokelat dan pita satin krem. Cocok untuk merayakan kelulusan."
    - Buket Casablanca Putih Sidang, kategori Buket Lili, acara Sidang, harga Rp 285.000, status Tersedia.
    - Buket Uang Pernikahan 50 Lembar, kategori Buket Uang, acara Pernikahan, harga Rp 450.000, status Habis.
    - Karangan Bunga Papan Grand Opening Ucapan Selamat, kategori Karangan Bunga Papan, acara Grand Opening, harga Rp 850.000, status Tersedia.
    - Standing Flower Lili dan Mawar Duka Cita, kategori Standing Flower, acara Duka, harga Rp 1.200.000, status Tersedia.
    - Dekorasi Meja Akad Dusty Rose, kategori Dekorasi Acara, acara Pernikahan, harga Rp 2.500.000, status Tersedia.
  - Pelanggan (contoh): Nadia Putri, 0812-3456-7890, mahasiswi Universitas Indonesia (Depok) yang sidang pada hari Jumat.
  - Pesanan (contoh):
    - Kode SF-260612-K7P2, produk Buket Mawar Merah Wisuda Elegan, total Rp 350.000, DP Rp 175.000, status pembayaran DP, status pesanan Diproses, pengambilan Jumat pukul 10.30, metode Ambil di Toko, ucapan kartu "Selamat wisuda, Sarjana Hebat!".
    - Kode SF-260613-M3QA, produk Karangan Bunga Papan Grand Opening, total Rp 850.000, status pembayaran Menunggu Pembayaran, metode Diantar ke Jl. Margonda Raya, Depok.
  - Transaksi manual (contoh): Penjualan di toko, Buket Lili Campur, 1 buah, Rp 250.000, Tunai, catatan "lili casablanca 8 tangkai, baby breath, kertas kraft abu, pita cokelat".
  - Rekening tujuan (contoh di env): Bank BCA, nomor rekening 1234567890, atas nama Syam Florist.

---

## 10. Fondasi Teknis (Untuk Tim Pengembang / Programmer & AI)
*Petunjuk arsitektur teknis spesifik.*
- **Bahasa & Framework**:
  - Frontend: React 18 dengan Vite, TypeScript, dan React Router v6.
  - Backend: Node.js 20 LTS dengan Express 4, TypeScript (tsx untuk pengembangan), dan Zod untuk validasi.
  - ORM: Prisma dengan database PostgreSQL.
  - Pengambilan dan cache data: TanStack Query (React Query) di frontend.
- **Tampilan Antarmuka (UI)**: Tailwind CSS dengan token warna kustom sesuai Bab 4, komponen dari shadcn/ui (berbasis Radix UI), Lucide Icons, Sonner untuk toast, Recharts untuk grafik, React Hook Form dengan Zod resolver.
- **Autentikasi**: Email dan password dengan bcrypt dan JWT dalam cookie httpOnly. Middleware `requireAdmin` melindungi seluruh endpoint `/api/admin/*`. Hanya satu peran (ADMIN). Akun admin awal dibuat dari script seed berdasarkan variabel lingkungan.
- **Basis Data (Database)**: PostgreSQL pada Neon (free tier) yang dikelola dengan Prisma Migrate. Penyimpanan gambar pada Cloudinary (free tier). Notifikasi melalui WhatsApp Gateway (rujukan: Fonnte). Rekomendasi AI melalui Google Gemini API (free tier, model gemini-1.5-flash atau versi yang tersedia).
- **Hosting**:
  - Frontend: Vercel (free tier) atau Netlify.
  - Backend: Render (free web service) atau Railway (trial). Catatan: layanan free tier dapat tertidur saat tidak aktif, sehingga permintaan pertama bisa lebih lambat. Frontend menampilkan indikator "Menghubungkan..." selama maksimal 30 detik.

### Struktur Folder Proyek
```text
syam-florist-katalog/
├── client/                      (React + Vite)
│   ├── src/
│   │   ├── app/                 (router, providers, layout)
│   │   ├── components/          (ui, shared, product, order, admin)
│   │   ├── pages/
│   │   │   ├── public/          (Beranda, Katalog, DetailProduk, Rekomendasi, Pesan, SuksesPesan, CekPesanan, Tentang, Kontak, NotFound)
│   │   │   └── admin/           (Login, Dashboard, Pesanan, DetailPesanan, TransaksiBaru, Produk, FormProduk, Laporan)
│   │   ├── lib/                 (api client, validasi Zod, format rupiah, format tanggal WIB)
│   │   ├── hooks/
│   │   ├── styles/              (globals.css, token warna)
│   │   └── main.tsx
│   ├── index.html
│   └── tailwind.config.ts
├── server/                      (Express + TypeScript)
│   ├── src/
│   │   ├── config/              (env, cors, rate limit)
│   │   ├── routes/              (publik, admin, ai, pesanan)
│   │   ├── controllers/
│   │   ├── services/            (ai.service, whatsapp.service, cloudinary.service, report.service)
│   │   ├── middleware/          (auth, csrf, validate, error, upload)
│   │   ├── validators/          (skema Zod)
│   │   ├── lib/                 (prisma client, kode pesanan, slug)
│   │   └── server.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
└── README.md
```

### Struktur Skema Database Nyata
*(Skema Prisma untuk PostgreSQL. Seluruh tabel utama, tipe data, default value, dan relasi didefinisikan di sini.)*
```text
// File: server/prisma/schema.prisma

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  ADMIN
}

enum Category {
  BUKET_MAWAR
  BUKET_LILI
  BUKET_UANG
  KARANGAN_PAPAN
  STANDING_FLOWER
  DEKORASI_ACARA
}

enum Occasion {
  WISUDA
  SIDANG
  PERNIKAHAN
  ULANG_TAHUN
  DUKA
  GRAND_OPENING
  UMUM
}

enum OrderType {
  PRODUK
  CUSTOM
}

enum FulfillmentMethod {
  AMBIL_TOKO
  DIANTAR
}

enum PaymentStatus {
  MENUNGGU_PEMBAYARAN
  DP
  LUNAS
}

enum OrderStatus {
  MENUNGGU_KONFIRMASI
  DIPROSES
  SELESAI
  DIBATALKAN
}

enum OrderSource {
  ONLINE
  MANUAL
}

enum PaymentMethod {
  TRANSFER
  TUNAI
  QRIS
}

enum WaStatus {
  TERKIRIM
  GAGAL
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  role         Role     @default(ADMIN)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Product {
  id          String     @id @default(cuid())
  name        String
  slug        String     @unique
  category    Category
  occasions   Occasion[]
  price       Int
  description String     @db.Text
  imageUrls   String[]
  isAvailable Boolean    @default(true)
  isPublished Boolean    @default(true)
  soldCount   Int        @default(0)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  orders      Order[]

  @@index([category])
  @@index([isPublished, isAvailable])
}

model Order {
  id                 String             @id @default(cuid())
  code               String             @unique
  type               OrderType
  source             OrderSource        @default(ONLINE)
  productId          String?
  product            Product?           @relation(fields: [productId], references: [id], onDelete: SetNull)
  productNameSnapshot String
  quantity           Int                @default(1)
  unitPrice          Int                @default(0)
  totalPrice         Int                @default(0)
  amountPaid         Int                @default(0)
  customBaseCategory Category?
  customFlowerType   String?
  customColor        String?
  customShape        String?
  customNotes        String?            @db.Text
  referenceText      String?            @db.Text
  referenceImageUrls String[]
  customerName       String
  customerPhone      String
  pickupDate         DateTime
  pickupTime         String
  method             FulfillmentMethod
  deliveryAddress    String?            @db.Text
  cardMessage        String?            @db.VarChar(200)
  paymentMethod      PaymentMethod      @default(TRANSFER)
  paymentStatus      PaymentStatus      @default(MENUNGGU_PEMBAYARAN)
  orderStatus        OrderStatus        @default(MENUNGGU_KONFIRMASI)
  adminNote          String?            @db.Text
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt
  paymentProofs      PaymentProof[]
  statusLogs         OrderStatusLog[]
  waLogs             WhatsappLog[]

  @@index([paymentStatus])
  @@index([orderStatus])
  @@index([pickupDate])
  @@index([createdAt])
  @@index([customerPhone])
}

model PaymentProof {
  id          String   @id @default(cuid())
  orderId     String
  order       Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  imageUrl    String
  amount      Int
  transferAt  DateTime
  createdAt   DateTime @default(now())

  @@index([orderId])
}

model OrderStatusLog {
  id          String        @id @default(cuid())
  orderId     String
  order       Order         @relation(fields: [orderId], references: [id], onDelete: Cascade)
  fromValue   String
  toValue     String
  actor       String
  reason      String?
  createdAt   DateTime      @default(now())

  @@index([orderId])
}

model WhatsappLog {
  id          String   @id @default(cuid())
  orderId     String?
  order       Order?   @relation(fields: [orderId], references: [id], onDelete: SetNull)
  target      String
  message     String   @db.Text
  status      WaStatus
  attempt     Int      @default(1)
  createdAt   DateTime @default(now())

  @@index([orderId])
}

model AiQueryLog {
  id          String   @id @default(cuid())
  ipHash      String
  question    String
  success     Boolean
  durationMs  Int
  createdAt   DateTime @default(now())

  @@index([createdAt])
}

model Setting {
  id           String   @id @default("default")
  bankName     String   @default("Bank BCA")
  accountNo    String
  accountName  String   @default("Syam Florist")
  dpPercent    Int      @default(50)
  shopAddress  String
  openHours    String
  updatedAt    DateTime @updatedAt
}
```

Catatan skema:
- `Product.soldCount` diperbarui setiap pesanan mencapai status DP atau Lunas, agar query produk terlaris cepat.
- `Order.productNameSnapshot` menyimpan nama produk saat transaksi, sehingga riwayat tetap benar meskipun produk diubah atau dihapus.
- `Order.source` membedakan pesanan ONLINE dan transaksi MANUAL.
- `AiQueryLog` hanya menyimpan hash IP untuk menjaga privasi.

### Variabel Lingkungan (`.env.example`)
```env
# ===== Umum =====
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:5173
VITE_API_BASE_URL=http://localhost:4000/api
CLIENT_URL=http://localhost:5173
PORT=4000
TZ=Asia/Jakarta

# ===== Database (Neon PostgreSQL) =====
DATABASE_URL=postgresql://user:password@host.neon.tech/syam_florist?sslmode=require

# ===== Autentikasi Admin (Email & Password) =====
JWT_SECRET=ganti-dengan-string-acak-minimal-32-karakter
JWT_EXPIRES_IN=7d
ADMIN_SEED_EMAIL=admin@syamflorist.id
ADMIN_SEED_PASSWORD=ganti-dengan-password-kuat
ADMIN_SEED_NAME=Pemilik Syam Florist

# ===== Penyimpanan Gambar (Cloudinary Free Tier) =====
CLOUDINARY_CLOUD_NAME=isi-cloud-name
CLOUDINARY_API_KEY=isi-api-key
CLOUDINARY_API_SECRET=isi-api-secret
CLOUDINARY_FOLDER=syam-florist

# ===== Rekomendasi AI (Google Gemini Free Tier) =====
GEMINI_API_KEY=isi-api-key-gemini
GEMINI_MODEL=gemini-1.5-flash
AI_TIMEOUT_MS=12000
AI_MAX_RECOMMENDATIONS=3

# ===== WhatsApp Gateway (rujukan: Fonnte) =====
WA_GATEWAY_PROVIDER=fonnte
WA_GATEWAY_BASE_URL=https://api.fonnte.com/send
WA_GATEWAY_TOKEN=isi-token-gateway
WA_ADMIN_TARGET=6281234567890
WA_RETRY_MAX=2
WA_RETRY_DELAY_MS=10000

# ===== Pembayaran Transfer Manual =====
PAYMENT_BANK_NAME=Bank BCA
PAYMENT_ACCOUNT_NUMBER=1234567890
PAYMENT_ACCOUNT_NAME=Syam Florist
PAYMENT_DP_PERCENT=50

# ===== Keamanan & Batasan =====
CSRF_SECRET=ganti-dengan-string-acak
RATE_LIMIT_LOGIN_MAX=5
RATE_LIMIT_AI_MAX=10
RATE_LIMIT_ORDER_MAX=20
CACHE_TTL_SECONDS=60
```

### Ringkasan Endpoint API
| Metode | Endpoint | Akses | Fungsi |
| :--- | :--- | :---: | :--- |
| GET | `/api/products` | Publik | Daftar produk dengan filter kategori, acara, dan pencarian (cache 60 detik) |
| GET | `/api/products/:slug` | Publik | Detail produk |
| POST | `/api/ai/recommendations` | Publik | Rekomendasi bunga AI (rate limit, timeout 12 detik) |
| POST | `/api/orders` | Publik | Membuat pesanan produk atau custom |
| GET | `/api/orders/:code` | Publik | Ringkasan pesanan dan instruksi bayar |
| POST | `/api/orders/:code/check` | Publik | Cek status dengan kode dan nomor WhatsApp |
| POST | `/api/orders/:code/proofs` | Publik | Unggah bukti transfer |
| POST | `/api/uploads/references` | Publik | Unggah referensi desain (maks. 3 file) |
| POST | `/api/admin/auth/login` | Publik | Login admin |
| POST | `/api/admin/auth/logout` | Admin | Logout admin |
| GET | `/api/admin/dashboard` | Admin | Kartu ringkasan hari ini |
| GET | `/api/admin/orders` | Admin | Daftar pesanan dengan filter status dan pencarian |
| GET | `/api/admin/orders/:id` | Admin | Detail pesanan, bukti, dan riwayat status |
| PATCH | `/api/admin/orders/:id/payment-status` | Admin | Ubah status pembayaran |
| PATCH | `/api/admin/orders/:id/order-status` | Admin | Ubah status pesanan |
| PATCH | `/api/admin/orders/:id/custom-price` | Admin | Isi harga final pesanan custom |
| POST | `/api/admin/orders/:id/resend-wa` | Admin | Kirim ulang notifikasi WhatsApp |
| POST | `/api/admin/transactions` | Admin | Input transaksi manual |
| GET | `/api/admin/products` | Admin | Daftar produk untuk admin (termasuk tersembunyi) |
| POST | `/api/admin/products` | Admin | Tambah produk |
| PUT | `/api/admin/products/:id` | Admin | Ubah produk |
| PATCH | `/api/admin/products/:id/availability` | Admin | Tandai Tersedia atau Habis |
| DELETE | `/api/admin/products/:id` | Admin | Hapus produk (tanpa riwayat pesanan) |
| GET | `/api/admin/reports/summary` | Admin | Pendapatan, jumlah transaksi, rata-rata, dan produk terlaris |
| GET | `/api/admin/reports/export` | Admin | Ekspor CSV |

### Format Respons & Penanganan Error
- Seluruh respons sukses: `{ "success": true, "data": { ... } }`.
- Seluruh respons gagal: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Pesan ramah untuk pengguna", "fields": { ... } } }`.
- Kode error yang digunakan: `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, `AI_TIMEOUT`, `AI_UNAVAILABLE`, `PRODUCT_UNAVAILABLE`, `INVALID_STATUS_TRANSITION`, `UPLOAD_FAILED`, `INTERNAL_ERROR`.
- Frontend memetakan setiap kode error ke pesan berbahasa Indonesia yang sederhana.

---

## 11. Tahapan Pengerjaan & Task Breakdown (Actionable Work Breakdown Structure)
*Daftar tugas terstruktur dan terurut (Atomic Tasks) dengan format checklist markdown `- [ ] **Task X.Y**`. Dirancang khusus agar pengguna dapat menginstruksikan AI Coding Assistant (Antigravity, Cursor, Claude Code, Roo Code, dll.) untuk mengeksekusi proyek langkah demi langkah secara terukur, modular, dan bebas dari kehabisan context window.*

### Tahap 1: Fondasi Proyek, UI/UX, & Semua Halaman (Dummy Data)
*Tujuan: Membangun seluruh antarmuka visual secara 100% lengkap dan responsif menggunakan data dummy di client (tanpa backend), sesuai Bab 4 dan Bab 9.*
- [ ] **Task 1.1 (Foundations & Design System)**: Setup proyek React + Vite + TypeScript, konfigurasi Tailwind dengan token warna #0E1E15 (primary), #845147 (secondary), #FCF9F3 (background), font Playfair Display untuk heading dan Manrope untuk body, serta install komponen dasar shadcn/ui (Button, Card, Input, Textarea, Select, Dialog, Table, Badge, Dropdown Menu, Tabs, Sheet, Toast via Sonner) dan Lucide Icons.
- [ ] **Task 1.2 (Layouts & Persistent Navigation)**: Buat Root Layout, Public Layout (Header sticky dengan menu hamburger di HP, Footer, dan tombol Pesan mengambang di HP), Admin Layout (Sidebar fixed di desktop, bottom navigation di HP, Header kecil dengan judul halaman), dan Auth Layout untuk `/admin/login`.
- [ ] **Task 1.3 (Public Pages Dummy)**: Buat halaman `/` (hero, pintasan kategori, produk unggulan, tiga langkah pemesanan), `/katalog` (grid produk, filter kategori dan acara, pencarian, label Tersedia dan Habis), `/produk/:slug` (galeri, detail, tombol Pesan), `/tentang`, `/kontak`, dan halaman 404 `/*`, seluruhnya menggunakan data dummy dari Bab 9.
- [ ] **Task 1.4 (Rekomendasi AI & Pemesanan Dummy)**: Buat halaman `/rekomendasi` dengan kolom pertanyaan, contoh pertanyaan cepat, state loading, state gagal (pesan ramah dan tombol ke katalog), dan hasil dummy tiga jenis bunga beserta kartu produk. Buat halaman `/pesan` lengkap dengan pilihan Produk Siap Jadi atau Custom, form data pelanggan, date dan time picker dengan slot 08.00 sampai 20.00, pilihan metode, ucapan kartu, dan unggah referensi desain dengan pratinjau, serta validasi Zod di sisi client.
- [ ] **Task 1.5 (Status & Konfirmasi Pesanan Dummy)**: Buat halaman `/pesan/sukses/:kode` (ringkasan pesanan, kode dengan tombol salin, nomor rekening tujuan, nominal DP, form unggah bukti transfer dengan indikator proses dan toast) dan halaman `/cek-pesanan` (form kode dan nomor WhatsApp, hasil status dummy).
- [ ] **Task 1.6 (Admin Login & Dashboard Dummy)**: Buat halaman `/admin/login` (form email dan password dengan validasi dan indikator "Memproses...") dan `/admin/dashboard` (kartu pesanan hari ini, pesanan menunggu pembayaran, pendapatan bulan ini, tabel pesanan terbaru, dengan data dummy).
- [ ] **Task 1.7 (Admin Pesanan Dummy)**: Buat halaman `/admin/pesanan` (tabel dengan filter status pembayaran, status pesanan, rentang tanggal, dan pencarian; tampilan kartu di HP) serta `/admin/pesanan/:id` (detail lengkap, galeri referensi desain, pratinjau bukti transfer, tombol ubah status pembayaran dan status pesanan dengan dialog konfirmasi, catatan admin, dan riwayat status).
- [ ] **Task 1.8 (Admin Transaksi Manual Dummy)**: Buat halaman `/admin/transaksi/baru` dengan pilihan produk dari dropdown atau input bebas, kolom jumlah, harga satuan otomatis, total otomatis, metode bayar (Tunai, Transfer, QRIS), status pembayaran, dan catatan komposisi bunga, lengkap dengan validasi dan toast.
- [ ] **Task 1.9 (Admin Produk Dummy)**: Buat halaman `/admin/produk` (tabel dengan pencarian, filter kategori, sakelar cepat Tersedia atau Habis, tombol hapus dengan dialog konfirmasi), `/admin/produk/baru`, dan `/admin/produk/:id/edit` (form lengkap dengan area unggah gambar dan pratinjau).
- [ ] **Task 1.10 (Admin Laporan Dummy)**: Buat halaman `/admin/laporan` dengan preset rentang tanggal, kartu total pendapatan dan jumlah transaksi, grafik batang pendapatan harian menggunakan Recharts (lazy loaded), tabel produk terlaris, dan tombol ekspor CSV (dummy).
- [ ] **Task 1.11 (Responsive QA Fase 1)**: Periksa seluruh halaman pada lebar 360px, 768px, dan 1280px. Pastikan tidak ada teks yang terpotong, seluruh tombol minimal 44px, dan kontras warna memenuhi standar aksesibilitas.

### Tahap 2: Database, Autentikasi, & Integrasi Data Dinamis
*Tujuan: Membangun backend Express, database PostgreSQL dengan Prisma, autentikasi admin, dan menghubungkan seluruh frontend ke API.*
- [ ] **Task 2.1 (Server Setup & Konfigurasi)**: Setup proyek Express + TypeScript di folder `server/`, konfigurasi `config/env.ts` dengan validasi Zod untuk seluruh variabel lingkungan dari Bab 10, pasang Helmet, CORS hanya untuk `CLIENT_URL`, cookie-parser, dan express-rate-limit.
- [ ] **Task 2.2 (Database Schema & Migrations)**: Buat `server/prisma/schema.prisma` sesuai Bab 10 (tabel User, Product, Order, PaymentProof, OrderStatusLog, WhatsappLog, AiQueryLog, Setting), jalankan `prisma migrate dev` ke Neon PostgreSQL, dan buat klien Prisma di `lib/prisma.ts`.
- [ ] **Task 2.3 (Seed Data)**: Buat `prisma/seed.ts` yang membuat akun admin dari `ADMIN_SEED_EMAIL` dan `ADMIN_SEED_PASSWORD` (password di-hash bcrypt), enam produk dummy dari Bab 9, dua pesanan contoh, satu transaksi manual contoh, dan data Setting toko.
- [ ] **Task 2.4 (Autentikasi Admin)**: Buat endpoint `POST /api/admin/auth/login` dan `POST /api/admin/auth/logout`, JWT dalam cookie httpOnly, middleware `requireAdmin`, dan rate limit login 5 percobaan per 15 menit. Hubungkan form `/admin/login` dengan API dan redirect ke `/admin/dashboard`. Lindungi seluruh rute `/admin/*` (kecuali `/admin/login`) di frontend dengan route guard.
- [ ] **Task 2.5 (Produk API & Katalog Dinamis)**: Buat `GET /api/products` (filter kategori, acara, pencarian, hanya produk terpublikasi, cache 60 detik) dan `GET /api/products/:slug`. Hubungkan halaman `/`, `/katalog`, dan `/produk/:slug` dengan TanStack Query menggantikan data dummy.
- [ ] **Task 2.6 (Admin CRUD Produk & Upload Gambar)**: Buat endpoint `GET`, `POST`, `PUT`, `PATCH /availability`, dan `DELETE` di `/api/admin/products`, middleware upload (multer, validasi MIME dan ukuran), serta `cloudinary.service.ts` untuk unggah gambar dan optimasi WebP. Validasi harga kelipatan 1.000 dan minimal Rp 10.000. Hapus cache katalog setiap ada perubahan produk. Hubungkan halaman `/admin/produk*` dengan API.
- [ ] **Task 2.7 (Pesanan API & Validasi)**: Buat `POST /api/orders` dengan validasi Zod lengkap (tanggal minimal H+1 atau H+2 untuk custom, batas 60 hari, slot jam, format WhatsApp, panjang ucapan, alamat wajib untuk DIANTAR), pembuatan kode SF-YYMMDD-XXXX unik, pengambilan harga dari database, dan penolakan produk Habis. Buat `GET /api/orders/:code` dan `POST /api/orders/:code/check` (verifikasi kode dan nomor WhatsApp).
- [ ] **Task 2.8 (Unggah Referensi & Bukti Transfer)**: Buat `POST /api/uploads/references` (maksimal 3 file, 5 MB per file) dan `POST /api/orders/:code/proofs` (menyimpan `PaymentProof`, menandai pesanan menunggu verifikasi). Hubungkan form di `/pesan` dan `/pesan/sukses/:kode`.
- [ ] **Task 2.9 (Admin Pesanan & Status)**: Buat `GET /api/admin/orders` (filter status pembayaran, status pesanan, tanggal, dan pencarian), `GET /api/admin/orders/:id`, `PATCH /payment-status`, `PATCH /order-status`, dan `PATCH /custom-price`. Terapkan aturan transisi status dari Bab 6 D, catat setiap perubahan di `OrderStatusLog`, dan perbarui `Product.soldCount` serta `amountPaid` secara atomik menggunakan transaksi Prisma. Hubungkan halaman `/admin/pesanan*` dan `/admin/dashboard` dengan API.
- [ ] **Task 2.10 (Transaksi Manual API)**: Buat `POST /api/admin/transactions` dengan validasi jumlah 1 sampai 999, harga minimal Rp 1.000, sumber MANUAL, dan wajib nama pelanggan jika status DP. Hubungkan halaman `/admin/transaksi/baru`.
- [ ] **Task 2.11 (Laporan & Ekspor API)**: Buat `GET /api/admin/reports/summary` (pendapatan, jumlah transaksi, rata-rata, grafik harian atau bulanan, produk terlaris, zona waktu Asia/Jakarta, rentang maksimal 366 hari, mengabaikan pesanan Dibatalkan) dan `GET /api/admin/reports/export` (CSV). Hubungkan halaman `/admin/laporan` dan kartu dashboard.
- [ ] **Task 2.12 (Rekomendasi AI Backend)**: Buat `POST /api/ai/recommendations` dan `ai.service.ts` yang mengirim pertanyaan beserta daftar produk tersedia (ID, nama, kategori, acara, deskripsi singkat) ke Gemini API dengan instruksi sistem berbahasa Indonesia yang meminta respons JSON terstruktur: maksimal tiga objek berisi nama bunga, definisi, alasan, dan productId. Terapkan timeout `AI_TIMEOUT_MS`, validasi productId terhadap database, pembuangan ID tidak valid, validasi pertanyaan 5 sampai 300 karakter, penolakan topik di luar konteks, rate limit 10 per 15 menit, dan pencatatan di `AiQueryLog` dengan hash IP. Hubungkan halaman `/rekomendasi` dan tampilkan pesan gagal yang ramah jika timeout, error, atau kuota habis.
- [ ] **Task 2.13 (Pengujian Fase 2)**: Uji seluruh endpoint dengan skenario berhasil dan gagal (validasi, unauthorized, not found, rate limit, timeout AI), serta pastikan frontend menampilkan status proses, berhasil, dan gagal untuk setiap aksi.

### Tahap 3: Integrasi Pihak Ketiga, Keamanan, SEO, & Deployment
*Tujuan: Menyempurnakan notifikasi WhatsApp, keamanan, SEO, pengujian end-to-end, dan rilis ke production.*
- [ ] **Task 3.1 (WhatsApp Gateway Integration)**: Buat `whatsapp.service.ts` untuk mengirim pesan melalui WA_GATEWAY_BASE_URL dengan token. Kirim notifikasi pada event: pesanan baru (pelanggan dan admin), bukti transfer diterima (admin), perubahan status pembayaran (pelanggan), dan perubahan status pesanan menjadi Selesai atau Dibatalkan (pelanggan). Catat setiap pengiriman di `WhatsappLog`, terapkan retry maksimal `WA_RETRY_MAX` dengan jeda `WA_RETRY_DELAY_MS`, dan jangan memblokir proses pesanan jika gagal. Tambahkan endpoint `POST /api/admin/orders/:id/resend-wa` dan tombol Kirim Ulang di halaman detail pesanan.
- [ ] **Task 3.2 (Keamanan & Proteksi)**: Pasang proteksi CSRF (token double-submit atau origin check) pada seluruh endpoint mengubah data, sanitasi input teks untuk mencegah XSS (escape di React dan sanitasi deskripsi produk di server), validasi tipe MIME dan ukuran unggahan di server, rate limit pemesanan 20 per jam, dan konfigurasi cookie secure serta sameSite pada produksi.
- [ ] **Task 3.3 (SEO & Open Graph)**: Pasang komponen `Seo` untuk tag `<title>`, meta description, dan Open Graph dinamis di setiap halaman publik. Tambahkan JSON-LD Product pada `/produk/:slug`, buat `sitemap.xml` dan `robots.txt`, pasang `noindex` pada seluruh halaman admin dan `/cek-pesanan`, serta prerender halaman statis (Beranda, Tentang, Kontak).
- [ ] **Task 3.4 (Performa & Optimasi)**: Terapkan React.lazy untuk halaman admin dan grafik laporan, pastikan seluruh gambar menggunakan lazy loading dan transformasi URL Cloudinary, verifikasi indeks database sesuai Bab 10 dengan `EXPLAIN` pada kueri laporan, dan pastikan bundel awal di bawah 250 KB (gzip).
- [ ] **Task 3.5 (Pengujian End-to-End & Bugfix)**: Uji alur demo lengkap: pelanggan membuka beranda, melihat katalog, meminta rekomendasi AI, memilih produk atau custom, mengisi data pesanan, mendapat instruksi bayar, mengunggah bukti, lalu admin login, melihat pesanan Menunggu Pembayaran, mengubah status menjadi DP atau Lunas, dan memastikan kartu ringkasan penjualan serta laporan ikut terbarui. Uji juga alur transaksi manual dan ekspor CSV. Perbaiki seluruh bug dan glitch responsif.
- [ ] **Task 3.6 (Production Build & Deployment)**: Siapkan `.env.production` untuk frontend (Vercel) dan backend (Render atau Railway), verifikasi `npm run build` pada client dan server berjalan tanpa error, jalankan `prisma migrate deploy` pada database production, deploy frontend ke Vercel dan backend ke Render, atur CORS dan `CLIENT_URL`, serta verifikasi seluruh alur di domain publik. Pastikan indikator "Menghubungkan..." tampil saat layanan free tier bangun dari kondisi tidur.
- [ ] **Task 3.7 (Dokumentasi Serah Terima)**: Buat `README.md` berisi cara menjalankan proyek lokal, daftar variabel lingkungan, cara menambah produk, cara mengganti rekening pembayaran, cara mengirim ulang WhatsApp, dan panduan singkat bagi pemilik toko dengan bahasa sederhana.

---

## 12. Master Starter Prompt (Siap Coding untuk AI Agent)
*Salin prompt di bawah ini ke AI Coding Assistant (Google Antigravity / Cursor / Claude Code / GitHub Copilot / Roo Code / dll.) untuk memulai pengerjaan:*

```markdown
Halo! Kamu berperan sebagai Senior Fullstack Architect dan Lead Developer.
Saya ingin membangun aplikasi "Syam Florist Katalog" berdasarkan dokumen PRD ini.

Silakan baca file @PRD.md

TECH STACK WAJIB:
- Frontend: React 18 + Vite + TypeScript + React Router + TanStack Query + Tailwind CSS + shadcn/ui + Lucide Icons + Sonner + Recharts + React Hook Form + Zod.
- Backend: Node.js 20 + Express + TypeScript + Zod + Prisma ORM + JWT (cookie httpOnly) + bcrypt + multer + express-rate-limit + Helmet.
- Database: PostgreSQL (Neon). Skema dan enum harus persis sesuai Bab 10 PRD.
- Layanan pihak ketiga: Cloudinary (gambar), Google Gemini API (rekomendasi AI), WhatsApp Gateway (rujukan Fonnte). Semua kunci API hanya di backend.

ATURAN EKSEKUSI (WAJIB DIPATUHI):
1. Mode eksekusi adalah PER FASE. Kerjakan SATU FASE PENUH secara mandiri dalam satu putaran (misalnya seluruh Tahap 1 selesai dari Task 1.1 sampai Task 1.11), lalu berhenti.
2. JANGAN membuat fase berikutnya sebelum saya memberi konfirmasi. Setelah menyelesaikan satu fase, laporkan daftar file yang dibuat atau diubah, cara menjalankan, hasil pengujian, dan butir yang belum sempurna, lalu TUNGGU izin saya untuk melanjutkan ke fase berikutnya.
3. Dilarang membuat halaman placeholder atau bertuliskan "sedang dalam pengembangan". Setiap halaman di Bab 3 harus dibuat lengkap dengan UI, state loading, state kosong, state gagal, dan data dummy sesuai Bab 9 (untuk Tahap 1) atau data dari API (untuk Tahap 2 dan 3).
4. Patuhi Pedoman UI/UX di Bab 4 secara ketat: warna primary #0E1E15, secondary #845147, background #FCF9F3, font Playfair Display untuk heading dan Manrope untuk body, sudut membulat, dan pendekatan mobile-first.
5. Seluruh teks antarmuka menggunakan Bahasa Indonesia sederhana sesuai Bab 9. Jangan gunakan Lorem Ipsum.
6. Seluruh input divalidasi dengan Zod di frontend dan backend. Setiap aksi harus menampilkan status memproses, berhasil, atau gagal.
7. Ikuti aturan bisnis di Bab 6 secara presisi, termasuk aturan tanggal, slot jam, status pembayaran, status pesanan, dan perhitungan pendapatan.
8. Untuk fitur AI, pastikan AI hanya merekomendasikan produk yang ada di katalog (validasi productId di server), timeout 12 detik, dan pesan gagal yang ramah jika AI bermasalah.
9. Mulailah dari Tahap 1, Task 1.1. Setelah membaca PRD, berikan ringkasan pemahaman singkat, lalu tanyakan konfirmasi saya untuk mulai mengerjakan Tahap 1.
```