-- Harga asli dari tim data: tipe harga "mulai dari" (START_FROM) untuk produk & baris pesanan,
-- lalu nama dan harga produk katalog berfoto disesuaikan. Foto dan deskripsi tidak diubah.
CREATE TYPE "PriceType" AS ENUM ('FIXED', 'START_FROM');

ALTER TABLE "Product" ADD COLUMN "priceType" "PriceType" NOT NULL DEFAULT 'FIXED';
ALTER TABLE "OrderItem" ADD COLUMN "priceType" "PriceType" NOT NULL DEFAULT 'FIXED';

UPDATE "Product" SET "name" = 'Buket Bunga Wisuda', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_wisuda';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_grand_opening';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_wedding_merah_tosca';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_wedding_bingkai_mawar';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_wedding_bentuk_hati';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_wedding_merah_kuning';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Peresmian / Pernikahan', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_congrats_grand_opening';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Duka Cita', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_duka_hitam_hijau';
UPDATE "Product" SET "name" = 'Karangan Papan Bunga Duka Cita', "price" = 600000, "priceType" = 'START_FROM' WHERE "id" = 'prd_papan_duka_krisan_pink';
UPDATE "Product" SET "name" = 'Standing Flower Peresmian / Pernikahan', "price" = 500000, "priceType" = 'START_FROM' WHERE "id" = 'prd_standing_maroon_selamat';
UPDATE "Product" SET "name" = 'Standing Flower Peresmian / Pernikahan', "price" = 500000, "priceType" = 'START_FROM' WHERE "id" = 'prd_standing_selamat_sukses';
UPDATE "Product" SET "name" = 'Standing Flower Duka Cita', "price" = 500000, "priceType" = 'START_FROM' WHERE "id" = 'prd_standing_duka_putih';
UPDATE "Product" SET "name" = 'Standing Flower Duka Cita', "price" = 500000, "priceType" = 'START_FROM' WHERE "id" = 'prd_standing_salib_mawar_putih';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_lily_pink_mewah';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_matahari_satin_cokelat';
UPDATE "Product" SET "name" = 'Buket Bunga Romantis / Anniversary', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_romantis_hati_pink_cokelat';
UPDATE "Product" SET "name" = 'Buket Bunga Romantis / Anniversary', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_romantis_hati_mawar_merah';
UPDATE "Product" SET "name" = 'Custom Buket Uang (Jasa Rangkai)', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_uang_rupiah_bunga_segar';
UPDATE "Product" SET "name" = 'Custom Buket Uang (Jasa Rangkai)', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_uang_mawar_rupiah_lipat';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_mawar_elegan_cokelat';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_mawar_blush_kartu';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_mawar_fuchsia_lily';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_pink_putih_lily';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_pink_krem_krisan';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_ultah_matahari_krisan_putih';
UPDATE "Product" SET "name" = 'Buket Bunga Wisuda', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_wisuda_lily_pink_putih';
UPDATE "Product" SET "name" = 'Buket Bunga Wisuda', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_wisuda_boneka_toga_mawar';
UPDATE "Product" SET "name" = 'Bunga Meja Ucapan / Dekorasi', "price" = 250000, "priceType" = 'START_FROM' WHERE "id" = 'prd_meja_mawar_pink_lily_duka';
UPDATE "Product" SET "name" = 'Bunga Meja Ucapan / Dekorasi', "price" = 250000, "priceType" = 'START_FROM' WHERE "id" = 'prd_meja_putih_keranjang_duka';
UPDATE "Product" SET "name" = 'Buket Bunga Sidang', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_pink_kartu_terima_kasih';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_kupu_kupu';
UPDATE "Product" SET "name" = 'Buket Bunga Romantis / Anniversary', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_kartu_ucapan';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_pink_bungkus_hitam';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_putih_bungkus_biru';
UPDATE "Product" SET "name" = 'Buket Bunga Wisuda', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_wisuda_pita';
UPDATE "Product" SET "name" = 'Buket Bunga Sidang', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_putih_bungkus_biru_muda';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_bungkus_hitam';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_putih_mini';
UPDATE "Product" SET "name" = 'Buket Bunga Ulang Tahun & Penyemangat', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_ulang_tahun_romantis';
UPDATE "Product" SET "name" = 'Buket Bunga Romantis / Anniversary', "price" = 50000, "priceType" = 'START_FROM' WHERE "id" = 'prd_mawar_merah_babys_breath_jumbo';
