-- Warna dipilih per bunga, hanya dari warna yang tersedia untuk bunga itu (data toko).
-- Satu bunga boleh beberapa warna di satu buket (mis. Mawar Merah ×5 + Mawar Putih ×3).

-- 1. Warna Magenta (mawar magenta / pink tua)
INSERT INTO "Color" ("id", "name", "hex", "sortOrder", "isActive", "updatedAt")
VALUES ('clr_magenta', 'Magenta', '#B0306A', 2, true, NOW())
ON CONFLICT ("id") DO NOTHING;

-- 2. Warna yang tersedia per bunga
ALTER TABLE "Flower" ADD COLUMN "colorIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "Flower" SET "colorIds" = ARRAY['clr_merah', 'clr_putih', 'clr_merah_muda', 'clr_magenta'] WHERE "id" = 'flw_mawar';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_putih', 'clr_merah_muda', 'clr_ungu'] WHERE "id" = 'flw_lili';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_kuning'] WHERE "id" = 'flw_matahari';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_merah', 'clr_merah_muda', 'clr_putih', 'clr_kuning'] WHERE "id" = 'flw_tulip';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_putih', 'clr_merah_muda', 'clr_ungu', 'clr_biru', 'clr_kuning'] WHERE "id" = 'flw_aster';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_putih', 'clr_ungu'] WHERE "id" = 'flw_pikok';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_kuning', 'clr_ungu'] WHERE "id" = 'flw_calimero';
UPDATE "Flower" SET "colorIds" = ARRAY['clr_hijau'] WHERE "id" IN ('flw_ruskus', 'flw_sridago');

-- 3. Baris bunga pesanan menyimpan warnanya; kunci baru agar satu bunga bisa beberapa warna
ALTER TABLE "CustomItemFlower" DROP CONSTRAINT "CustomItemFlower_pkey";
ALTER TABLE "CustomItemFlower" ADD COLUMN "id" SERIAL NOT NULL;
ALTER TABLE "CustomItemFlower" ADD CONSTRAINT "CustomItemFlower_pkey" PRIMARY KEY ("id");
ALTER TABLE "CustomItemFlower" ADD COLUMN "colorId" TEXT;
ALTER TABLE "CustomItemFlower" ADD CONSTRAINT "CustomItemFlower_colorId_fkey" FOREIGN KEY ("colorId") REFERENCES "Color"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "CustomItemFlower_customItemId_idx" ON "CustomItemFlower"("customItemId");
