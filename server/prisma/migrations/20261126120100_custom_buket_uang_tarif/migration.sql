-- Tarif jasa rangkai buket uang (SEMENTARA, sama dengan seed-custom.ts). Nilai enum baru dipakai di migrasi terpisah
-- karena PostgreSQL belum mengizinkannya di transaksi yang menambahkannya. Tarif yang sudah ada tidak ditimpa.
INSERT INTO "CustomRate" ("kind", "size", "basePrice", "maxFactor", "hint", "updatedAt") VALUES
  ('BUKET_UANG', 'KECIL', 100000, 1.35, '±10–20 lembar', CURRENT_TIMESTAMP),
  ('BUKET_UANG', 'SEDANG', 150000, 1.35, '±25–50 lembar', CURRENT_TIMESTAMP),
  ('BUKET_UANG', 'BESAR', 250000, 1.35, '±60–100 lembar', CURRENT_TIMESTAMP)
ON CONFLICT ("kind", "size") DO NOTHING;
