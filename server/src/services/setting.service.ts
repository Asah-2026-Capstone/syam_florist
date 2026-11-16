// Pengaturan toko. Rekening dibaca dari tabel Setting (diisi seed dari variabel lingkungan), bukan dari kode frontend.
import type { ShopSetting } from '@shared/types'
import type { PublicSetting } from '@shared/api-types'
import { env } from '../config/env'
import { prisma } from '../lib/prisma'

export const DEFAULT_SHOP = {
  shopAddress: 'Jl. Komjen Pol. M. Jasin, Pasir Gunung Selatan, Cimanggis, Kota Depok, Jawa Barat',
  openHours: 'Senin–Sabtu 08.00–20.00 WIB, Minggu 09.00–17.00 WIB',
}

export async function getShopSetting(): Promise<ShopSetting> {
  const row =
    (await prisma.setting.findUnique({ where: { id: 'default' } })) ??
    (await prisma.setting.create({
      data: {
        id: 'default',
        bankName: env.PAYMENT_BANK_NAME,
        accountNo: env.PAYMENT_ACCOUNT_NUMBER,
        accountName: env.PAYMENT_ACCOUNT_NAME,
        dpPercent: env.PAYMENT_DP_PERCENT,
        ...DEFAULT_SHOP,
      },
    }))
  return {
    bankName: row.bankName,
    accountNo: row.accountNo,
    accountName: row.accountName,
    dpPercent: row.dpPercent,
    shopAddress: row.shopAddress,
    openHours: row.openHours,
    whatsappAdmin: env.WA_ADMIN_TARGET,
  }
}

export async function getPublicSetting(): Promise<PublicSetting> {
  const s = await getShopSetting()
  return { shopAddress: s.shopAddress, openHours: s.openHours, whatsappAdmin: s.whatsappAdmin, dpPercent: s.dpPercent }
}
