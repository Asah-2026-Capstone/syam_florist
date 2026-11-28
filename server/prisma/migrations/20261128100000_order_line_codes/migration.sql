-- Kode per baris pesanan. Satu pesanan (SF-...) bisa berisi produk katalog dan rangkaian custom:
-- baris katalog menyimpan kode produk saat dipesan, rangkaian custom mendapat kode CST-JENIS-UKURAN-NOMOR.
-- Pemetaan sama dengan shared/product-code.ts.

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN "productCode" TEXT;
ALTER TABLE "CustomItem" ADD COLUMN "code" TEXT;

-- Baris katalog lama: ambil kode produk yang masih ada
UPDATE "OrderItem" oi SET "productCode" = p."code" FROM "Product" p WHERE oi."productId" = p."id";

-- Rangkaian custom lama: nomor urut per awalan sesuai urutan dibuat
WITH prefixed AS (
  SELECT
    "id",
    "createdAt",
    'CST-' ||
    CASE "kind"
      WHEN 'BUKET' THEN 'BKT'
      WHEN 'BUKET_UANG' THEN 'UNG'
      WHEN 'BUNGA_MEJA' THEN 'BMJ'
      WHEN 'PAPAN' THEN 'PPN'
      WHEN 'STANDING' THEN 'STF'
    END || '-' ||
    CASE "size"
      WHEN 'KECIL' THEN 'K'
      WHEN 'SEDANG' THEN 'S'
      WHEN 'BESAR' THEN 'B'
    END AS "prefix"
  FROM "CustomItem"
),
numbered AS (
  SELECT
    "id",
    "prefix" || '-' || LPAD(ROW_NUMBER() OVER (PARTITION BY "prefix" ORDER BY "createdAt", "id")::TEXT, 3, '0') AS "code"
  FROM prefixed
)
UPDATE "CustomItem" c SET "code" = n."code" FROM numbered n WHERE c."id" = n."id";

ALTER TABLE "CustomItem" ALTER COLUMN "code" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "CustomItem_code_key" ON "CustomItem"("code");
