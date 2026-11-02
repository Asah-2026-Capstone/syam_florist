// Mengubah baris Prisma menjadi bentuk API bersama (/shared/types). Tanggal → ISO, pickupDate → "YYYY-MM-DD" (WIB).
import type {
  Order as DbOrder,
  OrderItem as DbOrderItem,
  OrderStatusLog as DbLog,
  PaymentProof as DbProof,
  Product as DbProduct,
  WhatsappLog as DbWaLog,
} from '@prisma/client'
import type { Order, OrderStatusLog, PaymentProof, Product, WhatsappLog } from '@shared/types'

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

export function toOrder(o: DbOrder & { items?: DbOrderItem[] }): Order {
  return {
    ...o,
    pickupDate: dbToDateOnly(o.pickupDate),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: (o.items ?? []).map(({ orderId: _orderId, ...item }) => item),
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
