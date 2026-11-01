# DESIGN-SYSTEM.md — Website Syam Florist

Sumber kebenaran untuk token visual dan komponen UI. Diturunkan dari prototype `prototype-Vellorist`, lalu dirapikan: weight font yang tidak dimuat dihapus, ukuran teks arbitrary dipetakan ke token, kontras teks diperbaiki, dan ditambah warna semantik untuk status pesanan.

Aturan cara memakainya ada di `docs/UI-GUIDELINES.md`. Spesifikasi produk ada di `docs/PRD-Syam-Florist.md`.

**Aturan utama:** pakai token di file ini. Nilai arbitrary Tailwind (`text-[13px]`, `bg-[#845147]`, `p-[18px]`) tidak boleh dipakai, kecuali ukuran ikon dan kasus yang dicatat di PR beserta alasannya.

---

## 1. Warna

Palet hijau botani tua (primary) dan terracotta (secondary) di atas latar krem. Nama token mengikuti Material 3 agar sama dengan prototype.

### 1.1 Brand dan permukaan

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `primary` | `#0E1E15` | Tombol utama, judul, ikon aktif, link aktif |
| `primary-container` | `#233329` | Hover tombol utama, latar section gelap |
| `on-primary` | `#FFFFFF` | Teks/ikon di atas `primary` |
| `on-primary-container` | `#899C8E` | Teks sekunder di atas `primary-container` (hanya ≥ 14px) |
| `primary-fixed` | `#D4E7D8` | Latar lembut hijau (chip terpilih, highlight) |
| `secondary` | `#845147` | Aksen: eyebrow, harga, badge keranjang, ring terpilih |
| `on-secondary` | `#FFFFFF` | Teks di atas `secondary` |
| `secondary-container` | `#FFBCAF` | Latar aksen lembut |
| `on-secondary-container` | `#7A4940` | Teks di atas `secondary-container` |
| `secondary-fixed` | `#FFDAD3` | Latar selection, highlight lembut |
| `background` / `surface` | `#FCF9F3` | Latar halaman |
| `surface-container-lowest` | `#FFFFFF` | Kartu, input, modal |
| `surface-container-low` | `#F6F3ED` | Latar section selang-seling |
| `surface-container` | `#F0EEE8` | Latar panel, sidebar dashboard |
| `surface-container-high` | `#EBE8E2` | Hover baris tabel, chip netral |
| `surface-container-highest` | `#E5E2DC` | Skeleton loading, track progress |

### 1.2 Teks

| Token | Hex | Kontras di `background` | Pemakaian |
| --- | --- | --- | --- |
| `on-surface` | `#1C1C18` | 16.9 | Teks body utama |
| `on-surface-variant` | `#434844` | 8.9 | Teks sekunder, deskripsi, helper text, placeholder |
| `primary` | `#0E1E15` | 16.4 | Judul |
| `secondary` | `#845147` | 6.2 | Harga, aksen |

### 1.3 Garis

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `outline` | `#737873` | Border input (≥ 3:1 untuk komponen UI) |
| `outline-variant` | `#C3C8C2` | Divider, border kartu |

> **Jangan** pakai `outline` atau `outline-variant` untuk teks. Kontrasnya 4.3 dan 1.6, di bawah syarat 4.5 untuk teks. Prototype memakai `text-outline` 32×; ganti ke `text-on-surface-variant`.

### 1.4 Semantik (baru)

Prototype belum punya warna semantik. Dipakai untuk status, notifikasi, dan validasi.

| Token | Teks / ikon | Latar (`*-container`) | Pemakaian |
| --- | --- | --- | --- |
| `success` | `#1E6B3A` | `#D7F0DD` | Lunas, Selesai, simpan berhasil |
| `warning` | `#7A5300` | `#FCE8B8` | Menunggu Pembayaran, Menunggu Verifikasi, jatuh tempo |
| `error` | `#BA1A1A` | `#FFDAD6` | Ditolak, Dibatalkan, error validasi, Habis |
| `info` | `#1F5C7A` | `#D6EBF5` | DP, Diproses, info netral |

Semua pasangan teks-di-atas-latar di tabel ini memenuhi kontras ≥ 4.5.

---

## 2. Tipografi

### 2.1 Font

| Peran | Font | Weight yang dimuat |
| --- | --- | --- |
| Display & headline | **Playfair Display** (serif) | 400, 500, 600, italic 400 |
| Body & label | **Manrope** (sans) | 400, 500, 600, 700 |
| Ikon | **Material Symbols Outlined** | variable |

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&display=swap" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&display=swap" />
```

Hanya weight di tabel ini yang boleh dipakai. `font-light` (300) dilarang karena tidak dimuat. `font-bold` (700) hanya untuk Manrope; Playfair maksimal `font-semibold`.

### 2.2 Skala

| Token | Font | Size / line-height | Tracking | Weight | Pemakaian |
| --- | --- | --- | --- | --- | --- |
| `display-lg` | Playfair | 56 / 68 | -0.02em | 400 | Judul hero beranda (desktop) |
| `display-md` | Playfair | 44 / 54 | -0.015em | 400 | Judul hero mobile, judul halaman besar |
| `headline-lg` | Playfair | 34 / 44 | -0.01em | 500 | Judul halaman (H1) |
| `headline-md` | Playfair | 26 / 34 | 0 | 500 | Judul section (H2) |
| `headline-sm` | Playfair | 20 / 28 | 0.005em | 600 | Judul kartu, nama produk di detail, H3 |
| `title-md` | Manrope | 16 / 24 | 0 | 600 | Nama produk di kartu, judul tabel/panel dashboard |
| `body-lg` | Manrope | 18 / 28 | 0 | 400 | Lead paragraph hero |
| `body-md` | Manrope | 15 / 24 | 0.01em | 400 | **Default body**, deskripsi produk, isi form |
| `body-sm` | Manrope | 13 / 20 | 0.015em | 400 | Helper text, metadata, isi tabel dashboard |
| `label-lg` | Manrope | 14 / 20 | 0.04em | 600 | Tombol, link nav, tab |
| `label-md` | Manrope | 12 / 16 | 0.06em | 600 | Chip, badge, label form |
| `label-sm` | Manrope | 11 / 14 | 0.08em | 600 | **Hanya** eyebrow uppercase dan badge angka keranjang |

`title-md` adalah token baru untuk menggantikan `text-[16px]` yang dipakai 40× di prototype.

### 2.3 Aturan

- Ukuran terkecil untuk teks yang harus dibaca adalah **12px** (`label-md`). `label-sm` 11px hanya untuk eyebrow uppercase dan angka di badge.
- `text-[9px]` dan `text-[10px]` dari prototype dipetakan ke `label-md`.
- Harga selalu Manrope (`font-body`), dengan `tabular-nums`, warna `secondary` atau `primary`. Di kartu pakai `text-title-md`; di detail produk dan total checkout pakai `font-body text-headline-sm`.
- Italic Playfair hanya untuk satu kata aksen per judul (contoh: "Rangkai Buket *Impianmu*").
- Di mobile (< 640px), turunkan satu tingkat: `display-lg` → `display-md`, `headline-lg` → `headline-md`.

---

## 3. Spasi dan layout

### 3.1 Spasi

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `space-xs` | 6px (0.375rem) | Jarak ikon-teks, padding badge |
| `space-sm` | 12px (0.75rem) | Jarak antar elemen dalam kartu, gap chip |
| `space-md` | 20px (1.25rem) | Padding kartu, jarak antar field form |
| `space-lg` | 32px (2rem) | Jarak antar grup, padding panel |
| `space-xl` | 56px (3.5rem) | Jarak antar section |
| `gutter` | 16px mobile · 32px ≥ 640px | Padding kiri-kanan container |

Spasi bawaan Tailwind (`gap-2`, `p-4`, dst.) boleh untuk penyesuaian kecil di dalam komponen, tetapi jarak antar blok halaman memakai token di atas.

### 3.2 Container dan grid

| Item | Nilai |
| --- | --- |
| Container maks | 1360px (`max-w-container`) |
| Grid desktop | 12 kolom, gap `space-lg` |
| Breakpoint | Tailwind default: `sm` 640, `md` 768, `lg` 1024, `xl` 1280 |
| Lebar minimum yang didukung | 360px |
| Tinggi header | 64px mobile · 80px ≥ `md` |

### 3.3 Radius

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `rounded-full` | 9999px | Tombol, chip, badge, avatar, segmented control |
| `rounded-2xl` | 16px | Kartu besar, modal, panel hero |
| `rounded-xl` | 12px | Kartu produk, kartu opsi |
| `rounded-lg` | 8px | Input, textarea, select, tabel, toast |

### 3.4 Elevasi

Bayangan diberi warna hijau `primary-container` agar menyatu dengan palet.

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `shadow-header` | `0 1px 12px rgba(35,51,41,.04)` | Header sticky |
| `shadow-card` | `0 2px 8px rgba(35,51,41,.06)` | Kartu default |
| `shadow-card-hover` | `0 8px 24px rgba(35,51,41,.10)` | Kartu saat hover |
| `shadow-bar` | `0 -4px 24px rgba(35,51,41,.08)` | Sticky bottom bar |
| `shadow-overlay` | `0 20px 48px rgba(14,30,21,.18)` | Modal, dropdown, toast |
| `ring-selected` | `inset 0 0 0 2px #845147` | Kartu opsi terpilih |

### 3.5 Motion

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `duration-fast` | 150ms | Hover warna, focus ring |
| `duration-base` | 200ms | Toggle, chip, accordion |
| `duration-slow` | 300ms | Modal, drawer, toast |
| Easing | `cubic-bezier(.2,0,0,1)` | Semua transisi |

Hormati `prefers-reduced-motion`: matikan transform dan animasi, sisakan transisi warna.

### 3.6 Ikon

Material Symbols Outlined. Ukuran ikon boleh memakai nilai arbitrary karena ikon bukan teks.

| Ukuran | Pemakaian |
| --- | --- |
| 18px | Di dalam tombol kecil, chip, input |
| 20px | Di dalam tombol default, item list |
| 24px | Header, nav, tombol ikon |

Ikon dekoratif diberi `aria-hidden="true"`. Tombol yang hanya berisi ikon wajib punya `aria-label`.

---

## 4. Konfigurasi Tailwind

`web/tailwind.config.ts`:

```ts
import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#0E1E15', container: '#233329', fixed: '#D4E7D8' },
        'on-primary': { DEFAULT: '#FFFFFF', container: '#899C8E' },
        secondary: { DEFAULT: '#845147', container: '#FFBCAF', fixed: '#FFDAD3' },
        'on-secondary': { DEFAULT: '#FFFFFF', container: '#7A4940' },
        background: '#FCF9F3',
        surface: {
          DEFAULT: '#FCF9F3',
          'container-lowest': '#FFFFFF',
          'container-low': '#F6F3ED',
          container: '#F0EEE8',
          'container-high': '#EBE8E2',
          'container-highest': '#E5E2DC',
        },
        'on-surface': { DEFAULT: '#1C1C18', variant: '#434844' },
        outline: { DEFAULT: '#737873', variant: '#C3C8C2' },
        success: { DEFAULT: '#1E6B3A', container: '#D7F0DD' },
        warning: { DEFAULT: '#7A5300', container: '#FCE8B8' },
        error: { DEFAULT: '#BA1A1A', container: '#FFDAD6' },
        info: { DEFAULT: '#1F5C7A', container: '#D6EBF5' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['56px', { lineHeight: '68px', letterSpacing: '-0.02em', fontWeight: '400' }],
        'display-md': ['44px', { lineHeight: '54px', letterSpacing: '-0.015em', fontWeight: '400' }],
        'headline-lg': ['34px', { lineHeight: '44px', letterSpacing: '-0.01em', fontWeight: '500' }],
        'headline-md': ['26px', { lineHeight: '34px', letterSpacing: '0', fontWeight: '500' }],
        'headline-sm': ['20px', { lineHeight: '28px', letterSpacing: '0.005em', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '24px', letterSpacing: '0.01em', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '20px', letterSpacing: '0.015em', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.04em', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.06em', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.08em', fontWeight: '600' }],
      },
      spacing: {
        'space-xs': '0.375rem',
        'space-sm': '0.75rem',
        'space-md': '1.25rem',
        'space-lg': '2rem',
        'space-xl': '3.5rem',
      },
      maxWidth: { container: '1360px' },
      boxShadow: {
        header: '0 1px 12px rgba(35,51,41,.04)',
        card: '0 2px 8px rgba(35,51,41,.06)',
        'card-hover': '0 8px 24px rgba(35,51,41,.10)',
        bar: '0 -4px 24px rgba(35,51,41,.08)',
        overlay: '0 20px 48px rgba(14,30,21,.18)',
        selected: 'inset 0 0 0 2px #845147',
      },
      transitionTimingFunction: { standard: 'cubic-bezier(.2,0,0,1)' },
    },
  },
  plugins: [],
} satisfies Config
```

`web/src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html { @apply bg-background text-on-surface font-body text-body-md antialiased; }
  h1, h2, h3 { @apply font-display text-primary; }
  ::selection { @apply bg-secondary-fixed; }
  :focus-visible { @apply outline-none ring-2 ring-secondary/40 ring-offset-2 ring-offset-background; }
}

@layer components {
  .container-page { @apply mx-auto w-full max-w-container px-4 sm:px-8; }
  .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-property: color, background-color, border-color !important; }
}
```

Font Playfair dipakai lewat `font-display`, Manrope lewat `font-body`. Karena `fontSize` sudah membawa weight, cukup tulis `font-display text-headline-sm`.

---

## 5. Komponen

Semua komponen ada di `web/src/components/ui/`. Satu komponen = satu file, dengan props bertipe. Halaman tidak boleh menyalin markup komponen; pakai komponennya.

Setiap komponen interaktif wajib punya state: **default, hover, focus-visible, active/selected, disabled**, dan bila relevan **loading** dan **error**.

### 5.1 Button

| Variant | Gaya | Pemakaian |
| --- | --- | --- |
| `primary` | `bg-primary text-on-primary hover:bg-primary-container` | Satu aksi utama per layar: Tambah ke Keranjang, Checkout, Kirim Pesanan, Simpan |
| `secondary` | `border border-primary text-primary hover:bg-primary-fixed` | Aksi pendamping: Lihat Detail, Kembali |
| `ghost` | `text-primary hover:bg-surface-container-high` | Aksi ringan di toolbar, tabel |
| `whatsapp` | `bg-[#25D366] text-[#0E1E15]` (pengecualian brand) | Hanya tombol "Konfirmasi via WhatsApp" dan "Tanya via WhatsApp" |
| `danger` | `bg-error text-white hover:bg-error/90` | Tolak pembayaran, Batalkan pesanan, Hapus permanen |

| Size | Tinggi | Padding | Teks | Ikon |
| --- | --- | --- | --- | --- |
| `sm` | 36px | `px-4` | `label-md` | 18px |
| `md` (default) | 44px | `px-6` | `label-lg` | 20px |
| `lg` | 52px | `px-8` | `label-lg` | 20px |

- Bentuk `rounded-full`. Tinggi minimal 44px untuk target sentuh di mobile.
- `loading`: tampilkan spinner, teks berubah ("Mengirim…"), tombol `disabled` dan `aria-busy="true"`.
- `disabled`: `opacity-40 cursor-not-allowed`, tanpa hover.
- `IconButton`: 44×44, `rounded-full`, wajib `aria-label`.

### 5.2 Input, Textarea, Select

- Struktur: `Label` di atas → field → helper text atau pesan error di bawah.
- Field: tinggi 48px, `rounded-lg`, `bg-surface-container-lowest`, `border border-outline`, teks `body-md`, placeholder `text-on-surface-variant/70`.
- Focus: `border-primary ring-2 ring-secondary/30`.
- Error: `border-error`, pesan `text-body-sm text-error` dengan ikon `error`, dan `aria-invalid="true"` + `aria-describedby` ke pesan.
- Label: `text-label-md text-on-surface` (bukan uppercase). Field wajib ditandai `*` dan teks "wajib" untuk pembaca layar.
- Input khusus:
  - **Rupiah**: prefix "Rp", `inputmode="numeric"`, tampilkan dengan pemisah ribuan titik.
  - **Nomor HP**: prefix "+62", `inputmode="tel"`.
  - **Tanggal butuh**: date picker dengan tanggal sebelum H+`minimal_hari_pesan` dinonaktifkan.
  - **Upload bukti bayar**: area drop + tombol pilih file, preview gambar, info "JPG/PNG, maks. 5 MB".

### 5.3 Chip dan FilterChip

- Tinggi 36px, `rounded-full`, `px-4`, teks `label-md`.
- Default: `bg-surface-container-lowest border border-outline-variant text-on-surface`.
- Selected: `bg-primary text-on-primary border-primary` + ikon `check` 18px.
- Dipakai untuk filter acara (Wisuda, Sidang, Ulang Tahun, Lamaran, Pernikahan, Duka), kategori, slot waktu, dan template ucapan.
- Baris chip di mobile scroll horizontal (`overflow-x-auto`, `snap-x`), tanpa scrollbar yang terlihat.

### 5.4 SegmentedControl

- Untuk 2–3 pilihan eksklusif: Ambil di toko / Dikirim, Bayar DP / Bayar Lunas.
- Wadah `bg-surface-container rounded-full p-1`; opsi aktif `bg-surface-container-lowest shadow-card text-primary`.
- Pakai `role="radiogroup"` dan `role="radio"` dengan navigasi panah.

### 5.5 ProductCard

Isi, dari atas: foto (rasio 4:5, `rounded-xl`, `object-cover`) → nama (`title-md`, maks. 2 baris) → kategori/tag acara (`body-sm text-on-surface-variant`) → harga (`title-md text-secondary tabular-nums`).

| State | Tampilan |
| --- | --- |
| Default | `bg-surface-container-lowest rounded-xl shadow-card` |
| Hover (desktop) | `shadow-card-hover`, foto `scale-[1.03]` |
| Habis | Foto `grayscale opacity-60`, badge "Habis" (`StatusBadge` error) di pojok foto, tombol tambah nonaktif |
| Loading | Skeleton dengan proporsi yang sama |

Seluruh kartu adalah satu link ke detail produk. Tombol "Tambah" di kartu opsional; bila ada, letakkan di luar area link.

### 5.6 OptionCard

Kartu pilihan bergambar (radio visual), misalnya kertas, pita, atau tema kartu ucapan pada pesanan custom.

- Default: `border border-outline-variant rounded-xl`.
- Selected: `shadow-selected` + ikon `check_circle` terisi di pojok kanan atas.
- Habis: sama seperti ProductCard.
- Pakai `<input type="radio">` tersembunyi agar bisa dipakai dengan keyboard.

### 5.7 QuantityStepper

- Tombol `−` dan `+` 36×36 `rounded-full`, angka di tengah `title-md tabular-nums`.
- `−` nonaktif saat jumlah = 1; di keranjang, jumlah 1 lalu `−` menampilkan konfirmasi hapus.
- `aria-label` pada tombol: "Kurangi jumlah [nama produk]", "Tambah jumlah [nama produk]".

### 5.8 StatusBadge

Satu komponen untuk semua status di PRD. Bentuk `rounded-full px-2.5 py-1 text-label-md` dengan titik 6px di kiri. Warna dari token semantik.

| Status | Enum | Variant |
| --- | --- | --- |
| Menunggu Pembayaran | `menunggu_pembayaran` | warning |
| Menunggu Verifikasi | `menunggu_verifikasi` | warning |
| DP | `dp` | info |
| Lunas | `lunas` | success |
| Ditolak | `ditolak` | error |
| Baru | `baru` | neutral (`surface-container-high` / `on-surface`) |
| Diproses | `diproses` | info |
| Siap diambil/dikirim | `siap` | success-outline (`border-success text-success`) |
| Selesai | `selesai` | success |
| Dibatalkan | `dibatalkan` | error-outline |
| Habis (produk) | `tersedia=false` | error |
| Website / Offline (sumber) | `sumber` | neutral |

Pemetaan label dan variant disimpan di `web/src/lib/status.ts`. Warna tidak boleh jadi satu-satunya pembeda: badge selalu memuat teks.

### 5.9 Stepper

Satu komponen untuk alur multi-langkah (Keranjang → Checkout → Pembayaran, atau langkah pesanan custom).

| State langkah | Tampilan |
| --- | --- |
| Selesai | Lingkaran `bg-primary` + ikon `check`, label `text-on-surface-variant` |
| Aktif | Lingkaran `bg-secondary` + nomor, label `text-primary font-semibold` |
| Belum | Lingkaran `border border-outline` + nomor, label `text-on-surface-variant` |

- Di mobile, tampilkan "Langkah 2 dari 3 · Checkout" + progress bar, bukan deretan label penuh.
- Langkah aktif diberi `aria-current="step"`.

### 5.10 StickyActionBar

- Bar bawah di keranjang, checkout, detail produk (mobile), dan pembayaran.
- `fixed bottom-0 inset-x-0 bg-surface-container-lowest/95 backdrop-blur shadow-bar`, padding `py-3 container-page`, ditambah `pb-[env(safe-area-inset-bottom)]`.
- Isi: ringkasan di kiri (total `title-md`, keterangan `body-sm`), tombol `primary` di kanan.
- Halaman yang memakainya diberi padding bawah setinggi bar agar konten tidak tertutup.

### 5.11 Header dan navigasi

**Header customer:** logo + nama toko (`font-display text-headline-sm`), nav desktop (`label-lg`; aktif `text-primary border-b-2 border-primary`), ikon keranjang dengan badge jumlah (`bg-secondary text-on-secondary text-label-sm`), dan tombol akun.

**Navigasi mobile (wajib, belum ada di prototype):** bottom navigation 4 item, tinggi 64px + safe area. Item: Beranda, Katalog, Keranjang (dengan badge), Akun. Ikon 24px + label `label-md`. Item aktif `text-primary` dengan ikon terisi (`FILL 1`). Disembunyikan saat StickyActionBar tampil.

**Dashboard:** sidebar 240px di ≥ `lg` (`bg-surface-container`), drawer di bawah `lg`. Menu disaring per role sesuai matriks akses PRD. Header dashboard menampilkan nama pengguna dan role.

### 5.12 Card dan Panel

- `Card`: `bg-surface-container-lowest rounded-2xl shadow-card p-space-md` (mobile) / `p-space-lg` (desktop).
- `StatCard` (ringkasan dashboard): label `label-md text-on-surface-variant` uppercase, angka `font-display text-headline-md text-primary tabular-nums`, keterangan perubahan `body-sm`. Dibuat sebagai link ke daftar yang difilter (misalnya "Menunggu verifikasi" → daftar pesanan dengan filter itu).
- `SummaryCard` (rincian harga): baris item `body-md` dengan harga rata kanan, divider `outline-variant`, total `title-md`.

### 5.13 Table (dashboard)

- Wadah `rounded-lg border border-outline-variant overflow-hidden`.
- Header `bg-surface-container text-label-md text-on-surface-variant` uppercase.
- Baris `body-sm`, tinggi 52px, `border-t border-outline-variant`, hover `bg-surface-container-high`.
- Angka dan uang rata kanan dengan `tabular-nums`.
- Di bawah `md`, tabel berubah jadi daftar kartu (nomor pesanan, nama, tanggal butuh, dua StatusBadge, total).
- Selalu punya state kosong, loading (skeleton baris), dan pagination.

### 5.14 Modal, Drawer, Toast

- **Modal:** maks. 480px, `rounded-2xl shadow-overlay`, backdrop `bg-primary/40`. Fokus terkunci di dalam, tutup dengan Esc, kembalikan fokus ke pemicu. Dipakai untuk konfirmasi (Tolak pembayaran dengan alasan, Batalkan pesanan, Hapus).
- **Drawer:** dari kanan di desktop, dari bawah di mobile. Dipakai untuk filter katalog di mobile dan detail cepat di dashboard.
- **Toast:** pojok kanan bawah (desktop) atau atas bottom nav (mobile), `rounded-lg shadow-overlay`, ikon + teks `body-sm`, hilang otomatis 4 detik (error tetap tampil sampai ditutup). `role="status"` untuk sukses, `role="alert"` untuk error.

### 5.15 EmptyState, Skeleton, ErrorState

- **EmptyState:** ikon 48px `text-outline`, judul `headline-sm`, deskripsi `body-md text-on-surface-variant`, satu tombol aksi. Contoh: "Keranjang masih kosong" + "Lihat Katalog".
- **Skeleton:** `bg-surface-container-highest animate-pulse rounded-*` dengan bentuk yang sama dengan konten asli.
- **ErrorState:** pesan dalam bahasa sehari-hari + tombol "Coba lagi". Jangan tampilkan pesan teknis atau kode error mentah.

### 5.16 Komponen pendukung

| Komponen | Spesifikasi singkat |
| --- | --- |
| `PriceText` | Format `Rp 250.000` via `Intl.NumberFormat('id-ID')`, `tabular-nums` |
| `DateText` | Format `Sabtu, 21 Nov 2026 · 14.00 WIB`, zona `Asia/Jakarta` |
| `Eyebrow` | `label-sm uppercase tracking-widest text-secondary` + titik 8px |
| `Divider` | `border-t border-outline-variant` |
| `Avatar` | 32/40px `rounded-full bg-primary text-on-primary`, inisial atau ikon |
| `FileUpload` | Lihat 5.2, dengan preview, ganti file, dan progress |
| `ImageGallery` | Foto utama + thumbnail; swipe di mobile; tombol zoom |

---

## 6. Status migrasi dari prototype

| Prototype | Design system |
| --- | --- |
| `text-outline` untuk teks | `text-on-surface-variant` |
| `text-[9px]`, `text-[10px]`, `text-[11px]` (teks) | `text-label-md` (atau `text-label-sm` hanya untuk eyebrow) |
| `text-[12px]` | `text-label-md` |
| `text-[14px]` | `text-label-lg` atau `text-body-sm` |
| `text-[16px]` | `text-title-md` |
| `text-xs` | `text-label-md` |
| `font-light` | dihapus; pakai warna `on-surface-variant` untuk teks yang lebih tenang |
| `font-bold` pada Playfair | `font-semibold` |
| `font-headline-sm` + `font-label-*` (class font terpisah) | `font-display` / `font-body` |
| Stepper ditulis ulang per halaman | Komponen `Stepper` |
| Nav `hidden md:flex` tanpa alternatif | Bottom navigation mobile |
| `focus:outline-none` tanpa pengganti | `focus-visible` ring global |
| Brand "Vellorist" | Mengikuti keputusan tim dan pemilik toko (default: Syam Florist) |
