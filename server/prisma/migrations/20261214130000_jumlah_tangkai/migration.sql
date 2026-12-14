-- Pelanggan mengisi jumlah tangkai tiap bunga di buket custom, sehingga harga buket bunga menjadi pasti.
-- Pesanan lama tanpa jumlah dianggap 1 tangkai per bunga.
ALTER TABLE "CustomItemFlower" ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1;
