// Pesanan custom (docs/SPEK-CUSTOM.md): pilihan bunga/warna/tarif dan pembuatan item custom.
// Perkiraan harga selalu dihitung ulang di sini dengan rumus yang sama dengan frontend (shared/custom-estimate.ts).
import type { Prisma } from '@prisma/client'
import { estimateForItem, findRate } from '@shared/custom-estimate'
import { hasWrapping, needsFlowerStep, type CustomOptions } from '@shared/types'
import type { z } from 'zod'
import { cached } from '../lib/cache'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'
import type { customItemSchema } from '../validators'
import { isOwnImageUrl } from './cloudinary.service'

/** Bunga & warna aktif serta semua tarif. Kunci "catalog:" agar ikut dibersihkan invalidateCatalog(). */
export function getCustomOptions(): Promise<CustomOptions> {
  return cached('catalog:custom-options', async () => {
    const [flowers, colors, rates] = await Promise.all([
      prisma.flower.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          meaning: true,
          illustrationKey: true,
          surcharge: true,
        },
      }),
      prisma.color.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, hex: true },
      }),
      prisma.customRate.findMany({
        orderBy: [{ kind: 'asc' }, { size: 'asc' }],
        select: {
          kind: true,
          size: true,
          basePrice: true,
          maxFactor: true,
          hint: true,
        },
      }),
    ])
    return { flowers, colors, rates }
  })
}

export type CustomItemInput = z.output<typeof customItemSchema>

/**
 * Periksa pilihan pelanggan terhadap data terbaru di database (bukan cache) dan hitung perkiraan harga.
 * Bunga/warna yang dinonaktifkan admin saat pelanggan memilih ditolak dengan nama bunganya.
 */
export async function buildCustomItem(input: CustomItemInput, field = 'customItem') {
  if (input.photoUrls.some((u) => !isOwnImageUrl(u))) {
    throw new AppError('VALIDATION_ERROR', 'Foto referensi harus diunggah lewat formulir pemesanan.', {
      [`${field}.photoUrls`]: 'Foto referensi tidak valid.',
    })
  }

  // Bunga hanya dipilih untuk buket bunga; pita & wrapping hanya untuk buket bunga dan buket uang
  const flowerIds = needsFlowerStep(input.kind) ? input.flowerIds : []
  const colorIds = needsFlowerStep(input.kind) ? input.colorIds : []
  const wrapped = hasWrapping(input.kind)
  const ribbonColorId = wrapped ? input.ribbonColorId : undefined
  const isMoney = input.kind === 'BUKET_UANG'

  const [rates, flowers, colors, ribbon] = await Promise.all([
    prisma.customRate.findMany({
      where: { kind: input.kind, size: input.size },
    }),
    prisma.flower.findMany({ where: { id: { in: flowerIds } } }),
    prisma.color.findMany({ where: { id: { in: colorIds } } }),
    ribbonColorId ? prisma.color.findUnique({ where: { id: ribbonColorId } }) : null,
  ])

  const rate = findRate(rates, input.kind, input.size)
  if (!rate) {
    throw new AppError('PRODUCT_UNAVAILABLE', 'Ukuran ini sedang tidak tersedia. Silakan pilih ukuran lain.', { [`${field}.size`]: 'Ukuran tidak tersedia.' })
  }

  const unavailableFlowers = flowerIds.filter((id) => !flowers.some((f) => f.id === id && f.isActive))
  if (unavailableFlowers.length > 0) {
    const names = flowers.filter((f) => unavailableFlowers.includes(f.id)).map((f) => f.name)
    throw new AppError(
      'PRODUCT_UNAVAILABLE',
      names.length > 0
        ? `Maaf, ${names.join(', ')} sedang tidak tersedia. Silakan pilih bunga lain.`
        : 'Ada bunga yang sudah tidak tersedia. Silakan pilih ulang bunganya.',
      { [`${field}.flowerIds`]: 'Pilih ulang bunganya.' },
    )
  }

  const unavailableColors = colorIds.filter((id) => !colors.some((c) => c.id === id && c.isActive))
  if (unavailableColors.length > 0) {
    throw new AppError('PRODUCT_UNAVAILABLE', 'Ada warna yang sudah tidak tersedia. Silakan pilih ulang warnanya.', {
      [`${field}.colorIds`]: 'Pilih ulang warnanya.',
    })
  }

  if (ribbonColorId && !ribbon?.isActive) {
    throw new AppError('PRODUCT_UNAVAILABLE', 'Warna pita yang dipilih sudah tidak tersedia. Silakan pilih ulang.', {
      [`${field}.ribbonColorId`]: 'Pilih ulang warna pita.',
    })
  }

  const money = isMoney
    ? {
        moneyDenomination: input.moneyDenomination ?? null,
        moneySheets: input.moneySheets ?? null,
        moneySource: input.moneySource ?? null,
        moneyWithFlowers: input.moneyWithFlowers ?? false,
      }
    : {
        moneyDenomination: null,
        moneySheets: null,
        moneySource: null,
        moneyWithFlowers: null,
      }

  const estimate = estimateForItem(
    rate,
    input.kind,
    flowers.map((f) => f.surcharge),
    money,
  )

  const data: Omit<Prisma.CustomItemCreateWithoutOrderInput, 'createdAt'> = {
    kind: input.kind,
    size: input.size,
    occasion: input.occasion ?? null,
    otherFlowers: input.otherFlowers ?? null,
    wrapping: wrapped ? (input.wrapping ?? null) : null,
    ribbonColor: ribbon?.name ?? null,
    ...money,
    cardMessage: input.cardMessage ?? null,
    floristNote: input.floristNote ?? null,
    estimateMin: estimate.min,
    estimateMax: estimate.max,
    flowers: {
      create: flowerIds.map((flowerId) => ({
        flower: { connect: { id: flowerId } },
      })),
    },
    colors: {
      create: colorIds.map((colorId, i) => ({
        rank: i + 1,
        color: { connect: { id: colorId } },
      })),
    },
    photos: { create: input.photoUrls.map((url) => ({ url })) },
  }
  return { data, estimate }
}
