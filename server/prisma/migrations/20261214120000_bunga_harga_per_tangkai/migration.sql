-- Bunga custom & harga per tangkai dari data toko (product catalog tim data).
-- Buket bunga custom dihitung per tangkai; tarif jenis lain mengikuti harga "mulai dari" toko.

-- 1. Tambahan harga bunga premium diganti harga jual per tangkai
ALTER TABLE "Flower" RENAME COLUMN "surcharge" TO "pricePerStem";

-- 2. Bunga yang tidak dijual toko dinonaktifkan (tidak dihapus: dipakai pesanan lama)
UPDATE "Flower" SET "isActive" = false, "updatedAt" = NOW()
WHERE "id" IN ('flw_anggrek', 'flw_babybreath', 'flw_hortensia', 'flw_krisan');

-- 3. Bunga yang dijual toko beserta harga per tangkai
INSERT INTO "Flower" ("id", "name", "meaning", "illustrationKey", "pricePerStem", "sortOrder", "isActive", "updatedAt") VALUES
  ('flw_mawar',    'Mawar',         'Cinta & apresiasi', 'mawar',      20000,  0, true, NOW()),
  ('flw_lili',     'Lily',          'Ketulusan',         'lili',       150000, 1, true, NOW()),
  ('flw_matahari', 'Matahari',      'Semangat',          'matahari',   30000,  2, true, NOW()),
  ('flw_tulip',    'Tulip',         'Kebahagiaan',       'tulip',      15000,  3, true, NOW()),
  ('flw_aster',    'Aster',         'Kesetiaan',         'krisan',     7500,   4, true, NOW()),
  ('flw_pikok',    'Pikok',         'Pemanis buket',     'babybreath', 7500,   5, true, NOW()),
  ('flw_calimero', 'Calimero',      'Keceriaan',         'krisan',     7500,   6, true, NOW()),
  ('flw_ruskus',   'Daun Ruskus',   'Daun pelengkap',    'daun',       7500,   7, true, NOW()),
  ('flw_sridago',  'Daun Sridago',  'Daun pelengkap',    'daun',       7500,   8, true, NOW())
ON CONFLICT ("id") DO UPDATE SET
  "name" = EXCLUDED."name",
  "meaning" = EXCLUDED."meaning",
  "illustrationKey" = EXCLUDED."illustrationKey",
  "pricePerStem" = EXCLUDED."pricePerStem",
  "sortOrder" = EXCLUDED."sortOrder",
  "isActive" = true,
  "updatedAt" = NOW();

-- 4. Tarif custom. Buket bunga: basePrice = pembungkus Rp 10.000 per lembar (1/2/3 lembar).
--    Jenis lain: ukuran kecil = harga "mulai dari" toko; papan sampai ±Rp 2 juta.
UPDATE "CustomRate" AS r SET "basePrice" = v.price, "updatedAt" = NOW()
FROM (VALUES
  ('BUKET', 'KECIL', 10000), ('BUKET', 'SEDANG', 20000), ('BUKET', 'BESAR', 30000),
  ('BUKET_UANG', 'KECIL', 50000), ('BUKET_UANG', 'SEDANG', 75000), ('BUKET_UANG', 'BESAR', 125000),
  ('BUNGA_MEJA', 'KECIL', 250000), ('BUNGA_MEJA', 'SEDANG', 350000), ('BUNGA_MEJA', 'BESAR', 500000),
  ('PAPAN', 'KECIL', 600000), ('PAPAN', 'SEDANG', 1000000), ('PAPAN', 'BESAR', 1500000),
  ('STANDING', 'KECIL', 500000), ('STANDING', 'SEDANG', 650000), ('STANDING', 'BESAR', 850000)
) AS v(kind, size, price)
WHERE r."kind"::text = v.kind AND r."size"::text = v.size;
