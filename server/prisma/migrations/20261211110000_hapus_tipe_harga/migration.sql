-- Tipe harga "mulai dari" tidak dipakai: harga katalog tampil dan dibayar apa adanya.
ALTER TABLE "Product" DROP COLUMN "priceType";
ALTER TABLE "OrderItem" DROP COLUMN "priceType";
DROP TYPE "PriceType";
