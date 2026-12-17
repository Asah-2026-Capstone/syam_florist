-- Riwayat hasil rekomendasi AI: hasil model klasifikasi, produk yang direkomendasikan, dan teks Gemini.
-- Hanya menambah kolom (boleh kosong), data lama tidak berubah.
ALTER TABLE "AiQueryLog" ADD COLUMN "eventLabel" TEXT;
ALTER TABLE "AiQueryLog" ADD COLUMN "confidence" DOUBLE PRECISION;
ALTER TABLE "AiQueryLog" ADD COLUMN "maxBudget" INTEGER;
ALTER TABLE "AiQueryLog" ADD COLUMN "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "AiQueryLog" ADD COLUMN "intro" TEXT;
ALTER TABLE "AiQueryLog" ADD COLUMN "descriptions" JSONB;
ALTER TABLE "AiQueryLog" ADD COLUMN "textSource" TEXT;
ALTER TABLE "AiQueryLog" ADD COLUMN "errorCode" TEXT;
