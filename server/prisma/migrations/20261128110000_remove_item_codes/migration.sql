-- Kode per produk (BKT-WIS-001) dan per baris pesanan (CST-BKT-S-001) tidak jadi dipakai.
-- Dua migrasi sebelumnya sudah sempat diterapkan, jadi kolomnya dihapus lewat migrasi ini.

-- DropIndex
DROP INDEX IF EXISTS "Product_code_key";
DROP INDEX IF EXISTS "CustomItem_code_key";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN IF EXISTS "code";
ALTER TABLE "OrderItem" DROP COLUMN IF EXISTS "productCode";
ALTER TABLE "CustomItem" DROP COLUMN IF EXISTS "code";
