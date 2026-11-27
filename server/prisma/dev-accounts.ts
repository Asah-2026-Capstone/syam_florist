// Akun Superadmin bawaan untuk pengembangan lokal, agar anggota tim cukup `git pull` lalu `npm run dev`.
// JANGAN dipakai di production: password ini tertulis di repositori sehingga siapa pun bisa membacanya.
export const DEV_SUPERADMIN = {
  email: 'superadmin@syamflorist.id',
  password: 'syam12345',
  name: 'Superadmin Syam Florist',
} as const

export const isProduction = () => process.env.NODE_ENV === 'production'

/** Data Superadmin dari .env (SUPERADMIN_SEED_*), atau akun bawaan di luar production */
export function superadminFromEnv() {
  const email = process.env.SUPERADMIN_SEED_EMAIL?.trim().toLowerCase()
  if (email) {
    return {
      email,
      password: process.env.SUPERADMIN_SEED_PASSWORD ?? '',
      name: process.env.SUPERADMIN_SEED_NAME ?? DEV_SUPERADMIN.name,
    }
  }
  return isProduction() ? null : { ...DEV_SUPERADMIN }
}
