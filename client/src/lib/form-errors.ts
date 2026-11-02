import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from './api/errors'

/** Tampilkan pesan validasi per kolom dari server (error.fields) di bawah input yang bersangkutan.
 *  Nama di `allowed` juga mencakup kolom turunannya, misalnya "items" untuk "items.0.productId". */
export function applyServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, allowed: readonly string[]) {
  if (!(error instanceof ApiError) || !error.fields) return false
  let applied = false
  for (const [field, message] of Object.entries(error.fields)) {
    if (allowed.some((name) => field === name || field.startsWith(`${name}.`))) {
      setError(field as Path<T>, { type: 'server', message })
      applied = true
    }
  }
  return applied
}
