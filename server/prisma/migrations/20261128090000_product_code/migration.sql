-- Kode produk JENIS-SUB-NOMOR (contoh BKT-WIS-001). Pemetaan sama dengan shared/product-code.ts.
-- Produk lama diberi nomor urut per awalan sesuai urutan dibuat.

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "code" TEXT;

-- Isi kode untuk produk yang sudah ada
WITH prefixed AS (
  SELECT
    "id",
    "createdAt",
    CASE "category"
      WHEN 'BUKET_MAWAR' THEN 'BKT-MWR'
      WHEN 'BUKET_LILI' THEN 'BKT-LLY'
      WHEN 'BUKET_MATAHARI' THEN 'BKT-MTH'
      WHEN 'BUKET_ROMANTIS' THEN 'BKT-ROM'
      WHEN 'BUKET_ULTAH' THEN 'BKT-ULT'
      WHEN 'BUKET_WISUDA' THEN 'BKT-WIS'
      WHEN 'BUKET_UANG' THEN 'BKT-UNG'
      ELSE
        CASE "category"
          WHEN 'KARANGAN_PAPAN' THEN 'PPN'
          WHEN 'STANDING_FLOWER' THEN 'STF'
          WHEN 'BUNGA_MEJA' THEN 'BMJ'
          WHEN 'DEKORASI_ACARA' THEN 'DKR'
          ELSE 'PRD'
        END || '-' ||
        CASE COALESCE("occasions"[1]::TEXT, 'UMUM')
          WHEN 'WISUDA' THEN 'WIS'
          WHEN 'SIDANG' THEN 'SDG'
          WHEN 'PERNIKAHAN' THEN 'NKH'
          WHEN 'ULANG_TAHUN' THEN 'ULT'
          WHEN 'ANNIVERSARY' THEN 'ANV'
          WHEN 'DUKA' THEN 'DKA'
          WHEN 'GRAND_OPENING' THEN 'GRO'
          ELSE 'UMM'
        END
    END AS "prefix"
  FROM "Product"
),
numbered AS (
  SELECT
    "id",
    "prefix" || '-' || LPAD(ROW_NUMBER() OVER (PARTITION BY "prefix" ORDER BY "createdAt", "id")::TEXT, 3, '0') AS "code"
  FROM prefixed
)
UPDATE "Product" p SET "code" = n."code" FROM numbered n WHERE p."id" = n."id";

ALTER TABLE "Product" ALTER COLUMN "code" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Product_code_key" ON "Product"("code");
