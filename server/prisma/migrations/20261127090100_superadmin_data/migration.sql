-- Akun pertama (pemilik toko) menjadi Superadmin agar selalu ada yang bisa mengelola staf.
UPDATE "User"
SET "role" = 'SUPERADMIN'
WHERE "id" = (SELECT "id" FROM "User" ORDER BY "createdAt" ASC LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM "User" WHERE "role" = 'SUPERADMIN');
