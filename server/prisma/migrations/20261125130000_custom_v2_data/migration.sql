-- Migrasi data pesanan lama ke alur custom v2 (docs/SPEK-CUSTOM.md).
-- Terpisah dari 20261125120000_custom_v2 karena nilai enum baru (MENUNGGU_HARGA) baru bisa dipakai setelah di-commit.

-- 1. Pesanan katalog online yang masih menunggu bukti (belum ada bukti & belum disentuh admin) mendapat batas bayar
--    tersimpan, sama dengan aturan lama: 15 menit sejak pesanan dibuat.
UPDATE "Order" o
SET "paymentDeadline" = o."createdAt" + INTERVAL '15 minutes'
WHERE o."source" = 'ONLINE'
  AND o."type" = 'PRODUK'
  AND o."paymentStatus" = 'MENUNGGU_PEMBAYARAN'
  AND o."orderStatus" = 'MENUNGGU_KONFIRMASI'
  AND NOT EXISTS (SELECT 1 FROM "PaymentProof" p WHERE p."orderId" = o."id")
  AND NOT EXISTS (SELECT 1 FROM "OrderStatusLog" l WHERE l."orderId" = o."id");

-- 2. Pesanan custom lama yang belum diberi harga menjadi Menunggu Harga
UPDATE "Order"
SET "paymentStatus" = 'MENUNGGU_HARGA'
WHERE "type" = 'CUSTOM'
  AND "totalPrice" <= 0
  AND "orderStatus" <> 'DIBATALKAN'
  AND "paymentStatus" = 'MENUNGGU_PEMBAYARAN';

-- 3. Setiap pesanan custom lama mendapat satu CustomItem dari kolom teks lama, agar admin bisa mengirim harga final
--    lewat alur baru. Perkiraan harga = 0 (tidak diketahui); bunga & warna lama disimpan sebagai teks.
INSERT INTO "CustomItem" (
  "id", "orderId", "kind", "size", "otherFlowers", "cardMessage", "floristNote",
  "estimateMin", "estimateMax", "finalPrice", "createdAt"
)
SELECT
  'legacy_' || o."id",
  o."id",
  (CASE o."customBaseCategory"
     WHEN 'KARANGAN_PAPAN' THEN 'PAPAN'
     WHEN 'STANDING_FLOWER' THEN 'STANDING'
     WHEN 'BUNGA_MEJA' THEN 'BUNGA_MEJA'
     ELSE 'BUKET'
   END)::"CustomKind",
  (CASE
     WHEN o."customShape" ILIKE '%kecil%' THEN 'KECIL'
     WHEN o."customShape" ILIKE '%besar%' THEN 'BESAR'
     ELSE 'SEDANG'
   END)::"CustomSize",
  LEFT(o."customFlowerType", 100),
  LEFT(o."cardMessage", 150),
  NULLIF(LEFT(CONCAT_WS(' · ',
    CASE WHEN o."customColor" IS NOT NULL THEN 'Warna: ' || o."customColor" END,
    CASE WHEN o."customShape" IS NOT NULL THEN 'Bentuk: ' || o."customShape" END,
    o."customNotes"
  ), 500), ''),
  0,
  0,
  CASE WHEN o."totalPrice" > 0 THEN o."totalPrice" END,
  o."createdAt"
FROM "Order" o
WHERE o."type" = 'CUSTOM'
  AND NOT EXISTS (SELECT 1 FROM "CustomItem" c WHERE c."orderId" = o."id");

-- Foto referensi pesanan custom lama ikut dipindah ke item custom
INSERT INTO "CustomItemPhoto" ("id", "customItemId", "url")
SELECT 'legacy_' || o."id" || '_' || u.ord, 'legacy_' || o."id", u.url
FROM "Order" o
CROSS JOIN LATERAL unnest(o."referenceImageUrls") WITH ORDINALITY AS u(url, ord)
WHERE o."type" = 'CUSTOM'
  AND EXISTS (SELECT 1 FROM "CustomItem" c WHERE c."id" = 'legacy_' || o."id")
  AND NOT EXISTS (SELECT 1 FROM "CustomItemPhoto" p WHERE p."customItemId" = 'legacy_' || o."id");

-- 4. Pesanan yang dulu dibatalkan otomatis mendapat alasan WAKTU_HABIS
UPDATE "Order" o
SET "cancelReason" = 'WAKTU_HABIS'
WHERE o."orderStatus" = 'DIBATALKAN'
  AND o."cancelReason" IS NULL
  AND EXISTS (
    SELECT 1 FROM "OrderStatusLog" l
    WHERE l."orderId" = o."id" AND l."actor" = 'Sistem' AND l."toValue" = 'DIBATALKAN'
  );
