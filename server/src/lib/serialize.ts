// Mengubah baris Prisma menjadi bentuk API bersama (/shared/types). Tanggal → ISO, pickupDate → "YYYY-MM-DD" (WIB).
import type {
  Prisma,
  Order as DbOrder,
  OrderItem as DbOrderItem,
  OrderStatusLog as DbLog,
  PaymentProof as DbProof,
  Product as DbProduct,
  WhatsappLog as DbWaLog,
} from '@prisma/client'
import type { CustomItem, Order, OrderStatusLog, PaymentProof, Product, WhatsappLog } from '@shared/types'

/** Relasi yang perlu dimuat agar item custom bisa ditampilkan lengkap */
export const customItemsInclude = {
  orderBy: { createdAt: 'asc' },
  include: {
    flowers: {
      orderBy: { id: 'asc' },
      include: {
        flower: { select: { id: true, name: true, illustrationKey: true, sortOrder: true } },
        color: { select: { id: true, name: true, hex: true } },
      },
    },
    colors: { orderBy: { rank: 'asc' }, include: { color: { select: { id: true, name: true, hex: true } } } },
    photos: { orderBy: { id: 'asc' } },
  },
} satisfies Prisma.Order$customItemsArgs

export type DbCustomItem = Prisma.CustomItemGetPayload<{ include: (typeof customItemsInclude)['include'] }>

/** Tanggal kalender disimpan sebagai tengah malam UTC agar tidak bergeser hari */
export function dateOnlyToDb(date: string) {
  return new Date(`${date}T00:00:00.000Z`)
}

export function dbToDateOnly(date: Date) {
  return date.toISOString().slice(0, 10)
}

/** Awal hari WIB untuk tanggal YYYY-MM-DD */
export function wibDayStart(date: string) {
  return new Date(`${date}T00:00:00+07:00`)
}

export function toProduct(p: DbProduct): Product {
  return { ...p, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() }
}

export function toCustomItem(c: DbCustomItem): CustomItem {
  return {
    id: c.id,
    kind: c.kind,
    size: c.size,
    occasion: c.occasion,
    otherFlowers: c.otherFlowers,
    wrapping: c.wrapping,
    ribbonColor: c.ribbonColor,
    moneyDenomination: c.moneyDenomination,
    moneySheets: c.moneySheets,
    moneySource: c.moneySource,
    moneyWithFlowers: c.moneyWithFlowers,
    cardMessage: c.cardMessage,
    floristNote: c.floristNote,
    estimateMin: c.estimateMin,
    estimateMax: c.estimateMax,
    finalPrice: c.finalPrice,
    adminNote: c.adminNote,
    flowers: c.flowers
      .map((f) => ({ ...f.flower, quantity: f.quantity, color: f.color }))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(({ sortOrder: _sortOrder, ...f }) => f),
    colors: c.colors.map((col) => ({ ...col.color, rank: col.rank })),
    photoUrls: c.photos.map((p) => p.url),
  }
}

export function toOrder(o: DbOrder & { items?: DbOrderItem[]; customItems?: DbCustomItem[] }): Order {
  const { customItems, ...rest } = o
  return {
    ...rest,
    pickupDate: dbToDateOnly(o.pickupDate),
    priceSentAt: o.priceSentAt?.toISOString() ?? null,
    paymentDeadline: o.paymentDeadline?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: (o.items ?? []).map(({ orderId: _orderId, ...item }) => item),
    customItems: (customItems ?? []).map(toCustomItem),
  }
}

export function toProof(p: DbProof): PaymentProof {
  return { ...p, transferAt: dbToDateOnly(p.transferAt), createdAt: p.createdAt.toISOString() }
}

export function toLog(l: DbLog): OrderStatusLog {
  return { ...l, createdAt: l.createdAt.toISOString() }
}

export function toWaLog(w: DbWaLog): WhatsappLog {
  return { ...w, createdAt: w.createdAt.toISOString() }
}
