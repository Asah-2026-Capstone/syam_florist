-- Pesanan custom v2 (docs/SPEK-CUSTOM.md): status MENUNGGU_HARGA, ongkir, batas bayar tersimpan,
-- alasan batal, item custom, serta master bunga/warna/tarif. Migrasi data lama menyusul bersama logika backend.

-- CreateEnum
CREATE TYPE "CancelReason" AS ENUM ('WAKTU_HABIS', 'DIBATALKAN_ADMIN', 'HARGA_DITOLAK', 'BUNGA_TIDAK_TERSEDIA');

-- CreateEnum
CREATE TYPE "CustomKind" AS ENUM ('BUKET', 'BUNGA_MEJA', 'PAPAN', 'STANDING');

-- CreateEnum
CREATE TYPE "CustomSize" AS ENUM ('KECIL', 'SEDANG', 'BESAR');

-- CreateEnum
CREATE TYPE "Wrapping" AS ENUM ('KERTAS_KREM', 'KERTAS_PUTIH', 'TERSERAH_FLORIST');

-- AlterEnum
ALTER TYPE "PaymentStatus" ADD VALUE 'MENUNGGU_HARGA';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cancelReason" "CancelReason",
ADD COLUMN     "paymentDeadline" TIMESTAMP(3),
ADD COLUMN     "priceSentAt" TIMESTAMP(3),
ADD COLUMN     "shippingFee" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CustomItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kind" "CustomKind" NOT NULL,
    "size" "CustomSize" NOT NULL,
    "occasion" "Occasion",
    "otherFlowers" VARCHAR(100),
    "wrapping" "Wrapping",
    "cardMessage" VARCHAR(150),
    "floristNote" VARCHAR(500),
    "estimateMin" INTEGER NOT NULL,
    "estimateMax" INTEGER NOT NULL,
    "finalPrice" INTEGER,
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomItemFlower" (
    "customItemId" TEXT NOT NULL,
    "flowerId" TEXT NOT NULL,

    CONSTRAINT "CustomItemFlower_pkey" PRIMARY KEY ("customItemId","flowerId")
);

-- CreateTable
CREATE TABLE "CustomItemColor" (
    "customItemId" TEXT NOT NULL,
    "colorId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "CustomItemColor_pkey" PRIMARY KEY ("customItemId","colorId")
);

-- CreateTable
CREATE TABLE "CustomItemPhoto" (
    "id" TEXT NOT NULL,
    "customItemId" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "CustomItemPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flower" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "meaning" TEXT NOT NULL,
    "illustrationKey" TEXT,
    "surcharge" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flower_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Color" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hex" VARCHAR(7) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Color_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomRate" (
    "kind" "CustomKind" NOT NULL,
    "size" "CustomSize" NOT NULL,
    "basePrice" INTEGER NOT NULL,
    "maxFactor" DOUBLE PRECISION NOT NULL DEFAULT 1.35,
    "hint" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomRate_pkey" PRIMARY KEY ("kind","size")
);

-- CreateIndex
CREATE INDEX "CustomItem_orderId_idx" ON "CustomItem"("orderId");

-- CreateIndex
CREATE INDEX "CustomItemFlower_flowerId_idx" ON "CustomItemFlower"("flowerId");

-- CreateIndex
CREATE INDEX "CustomItemColor_colorId_idx" ON "CustomItemColor"("colorId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomItemColor_customItemId_rank_key" ON "CustomItemColor"("customItemId", "rank");

-- CreateIndex
CREATE INDEX "CustomItemPhoto_customItemId_idx" ON "CustomItemPhoto"("customItemId");

-- CreateIndex
CREATE UNIQUE INDEX "Flower_name_key" ON "Flower"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Color_name_key" ON "Color"("name");

-- CreateIndex
CREATE INDEX "Order_paymentDeadline_idx" ON "Order"("paymentDeadline");

-- AddForeignKey
ALTER TABLE "CustomItem" ADD CONSTRAINT "CustomItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomItemFlower" ADD CONSTRAINT "CustomItemFlower_customItemId_fkey" FOREIGN KEY ("customItemId") REFERENCES "CustomItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomItemFlower" ADD CONSTRAINT "CustomItemFlower_flowerId_fkey" FOREIGN KEY ("flowerId") REFERENCES "Flower"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomItemColor" ADD CONSTRAINT "CustomItemColor_customItemId_fkey" FOREIGN KEY ("customItemId") REFERENCES "CustomItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomItemColor" ADD CONSTRAINT "CustomItemColor_colorId_fkey" FOREIGN KEY ("colorId") REFERENCES "Color"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomItemPhoto" ADD CONSTRAINT "CustomItemPhoto_customItemId_fkey" FOREIGN KEY ("customItemId") REFERENCES "CustomItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

