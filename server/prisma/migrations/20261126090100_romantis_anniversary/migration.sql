-- Buket romantis (keterangan kategori: "Anniversary & lamaran") ikut muncul di filter acara Anniversary.
-- Terpisah dari migrasi enum karena nilai enum baru harus di-commit sebelum dipakai.
UPDATE "Product"
SET "occasions" = array_append("occasions", 'ANNIVERSARY')
WHERE "category" = 'BUKET_ROMANTIS'
  AND NOT ('ANNIVERSARY' = ANY("occasions"));
