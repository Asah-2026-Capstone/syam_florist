-- Jenis rangkaian Buket uang, wrapping "Sesuai foto referensi", warna pita, dan isian khusus buket uang.
ALTER TYPE "CustomKind" ADD VALUE 'BUKET_UANG' AFTER 'BUKET';
ALTER TYPE "Wrapping" ADD VALUE 'SESUAI_REFERENSI' BEFORE 'TERSERAH_FLORIST';

CREATE TYPE "MoneySource" AS ENUM ('PELANGGAN', 'TOKO');

ALTER TABLE "CustomItem"
  ADD COLUMN "ribbonColor" VARCHAR(40),
  ADD COLUMN "moneyDenomination" INTEGER,
  ADD COLUMN "moneySheets" INTEGER,
  ADD COLUMN "moneySource" "MoneySource",
  ADD COLUMN "moneyWithFlowers" BOOLEAN;
