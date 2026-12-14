// Pesanan custom (docs/SPEK-CUSTOM.md): pilihan bunga/warna/tarif dan pembuatan item custom.
// Perkiraan harga selalu dihitung ulang di sini dengan rumus yang sama dengan frontend (shared/custom-estimate.ts).
import type { Prisma } from '@prisma/client'
import { bouquetSize, estimateForItem, findRate, totalStems } from '@shared/custom-estimate'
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
          pricePerStem: true,
          colorIds: true,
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

  // Bunga & warna hanya dipilih untuk buket bunga; pita & wrapping hanya untuk buket bunga dan buket uang
  const bouquet = needsFlowerStep(input.kind)
  const stems = bouquet ? input.stems : []
  const flowerIds = [...new Set(stems.map((l) => l.flowerId))]
  const colorIds = [...new Set(stems.map((l) => l.colorId))]
  // Buket bunga: ukuran ditentukan dari total tangkai, bukan pilihan pelanggan
  const size = bouquet ? bouquetSize(totalStems(stems)) : input.size!
  const wrapped = hasWrapping(input.kind)
  const ribbonColorId = wrapped ? input.ribbonColorId : undefined
  const isMoney = input.kind === 'BUKET_UANG'

  const [rates, flowers, colors, ribbon] = await Promise.all([
    prisma.customRate.findMany({
      where: { kind: input.kind, size },
    }),
    prisma.flower.findMany({ where: { id: { in: flowerIds } } }),
    prisma.color.findMany({ where: { id: { in: colorIds } } }),
    ribbonColorId ? prisma.color.findUnique({ where: { id: ribbonColorId } }) : null,
  ])

  const rate = findRate(rates, input.kind, size)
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
      { [`${field}.stems`]: 'Pilih ulang bunganya.' },
    )
  }

  // Warna harus aktif dan memang tersedia untuk bunga itu
  const wrongColor = stems.find((l) => {
    const flower = flowers.find((f) => f.id === l.flowerId)
    return !colors.some((c) => c.id === l.colorId && c.isActive) || !flower?.colorIds.includes(l.colorId)
  })
  if (wrongColor) {
    const name = flowers.find((f) => f.id === wrongColor.flowerId)?.name ?? 'bunga'
    throw new AppError('PRODUCT_UNAVAILABLE', `Warna yang dipilih untuk ${name} tidak tersedia. Silakan pilih ulang warnanya.`, {
      [`${field}.stems`]: 'Pilih ulang warnanya.',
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
    stems.map((l) => ({ pricePerStem: flowers.find((f) => f.id === l.flowerId)!.pricePerStem, quantity: l.quantity })),
    money,
  )

  const data: Omit<Prisma.CustomItemCreateWithoutOrderInput, 'createdAt'> = {
    kind: input.kind,
    size,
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
      create: stems.map((l) => ({
        quantity: l.quantity,
        flower: { connect: { id: l.flowerId } },
        color: { connect: { id: l.colorId } },
      })),
    },
    // Warna rangkaian (untuk ringkasan & admin): warna dengan tangkai terbanyak menjadi warna utama
    colors: {
      create: rankColors(stems).map((colorId, i) => ({
        rank: i + 1,
        color: { connect: { id: colorId } },
      })),
    },
    photos: { create: input.photoUrls.map((url) => ({ url })) },
  }
  return { data, estimate }
}

/** Urutan warna buket dari jumlah tangkai terbanyak; sama banyak → urutan pilihan pelanggan */
function rankColors(stems: { colorId: string; quantity: number }[]) {
  const totals = new Map<string, number>()
  for (const l of stems) totals.set(l.colorId, (totals.get(l.colorId) ?? 0) + l.quantity)
  return [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}
