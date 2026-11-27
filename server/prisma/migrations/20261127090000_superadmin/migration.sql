-- Role Superadmin & status aktif akun staf.
-- Nilai enum baru dipisah dari pemakaiannya (migrasi berikutnya) karena PostgreSQL
-- tidak mengizinkan nilai enum baru dipakai dalam transaksi yang sama.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPERADMIN' BEFORE 'ADMIN';

ALTER TABLE "User" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
