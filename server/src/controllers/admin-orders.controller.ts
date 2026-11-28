import type { Request, Response } from 'express'
import type { Prisma, PaymentStatus as DbPaymentStatus } from '@prisma/client'
import type { AdminOrderDetail, DashboardData, Paginated, AdminOrderRow } from '@shared/api-types'
import { addDays, todayWib } from '@shared/dates'
import { formatRupiah } from '@shared/format'
import { isOutsideEstimate } from '@shared/custom-estimate'
import { orderCodePrefix } from '@shared/order-code'
import { checkOrderTransition, checkPaymentTransition, orderLines, proofUploadDeadline } from '@shared/order-rules'
import { normalizeWhatsapp } from '@shared/phone'
import { TIME_SLOTS } from '@shared/dates'
import { invalidateCatalog } from '../lib/cache'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { customItemsInclude, dateOnlyToDb, toLog, toOrder, toProof, toWaLog, wibDayStart } from '../lib/serialize'
import { catalogSubtotal, estimateTotal, expireUnpaidOrders, flagInclude, flagsFor, itemsInclude, toAdminRow, withUniqueCode } from '../services/order.service'
import { getShopSetting } from '../services/setting.service'
import {
  customPriceCustomer,
  manualSummaryCustomer,
  orderStatusCustomer,
  paymentStatusCustomer,
  shippingFeeCustomer,
} from '../services/wa-messages'
import { deliverWhatsapp, queueWhatsapp, type WaMessage } from '../services/whatsapp.service'
import {
  adminNoteSchema,
  adminOrderQuerySchema,
  customPriceSchema,
  deleteOrderSchema,
  manualTransactionSchema,
  orderStatusSchema,
  paymentStatusSchema,
  shippingFeeSchema,
} from '../validators'

type Tx = Prisma.TransactionClient

/** soldCount bertambah saat pesanan mencapai DP/Lunas, berkurang bila kembali ke status belum bayar */
async function adjustSoldCount(tx: Tx, orderId: string, from: DbPaymentStatus, to: DbPaymentStatus) {
  const wasSold = from === 'DP' || from === 'LUNAS'
  const isSold = to === 'DP' || to === 'LUNAS'
  if (wasSold === isSold) return
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } })
  for (const line of orderLines(order)) {
    if (!line.productId) continue
    await tx.product.updateMany({
      where: { id: line.productId, ...(isSold ? {} : { soldCount: { gte: line.quantity } }) },
      data: { soldCount: isSold ? { increment: line.quantity } : { decrement: line.quantity } },
    })
  }
}

function idParam(req: Request) {
  return String(req.params.id).slice(0, 40)
}

// GET /api/admin/dashboard
export async function dashboard(_req: Request, res: Response) {
  await expireUnpaidOrders()
  const today = todayWib()
  const todayStart = wibDayStart(today)
  const monthStart = wibDayStart(`${today.slice(0, 7)}-01`)
  const notCancelled = { orderStatus: { not: 'DIBATALKAN' as const } }

  const [ordersToday, awaitingPrice, awaitingPayment, revenue, newOrders, proofCandidates, recent] = await Promise.all([
    prisma.order.count({ where: { ...notCancelled, createdAt: { gte: todayStart } } }),
    prisma.order.count({ where: { ...notCancelled, paymentStatus: 'MENUNGGU_HARGA' } }),
    prisma.order.count({ where: { ...notCancelled, source: 'ONLINE', paymentStatus: 'MENUNGGU_PEMBAYARAN' } }),
    prisma.order.aggregate({
      _sum: { amountPaid: true },
      where: { ...notCancelled, paymentStatus: { in: ['DP', 'LUNAS'] }, createdAt: { gte: monthStart } },
    }),
    prisma.order.count({ where: { orderStatus: 'MENUNGGU_KONFIRMASI', source: 'ONLINE' } }),
    prisma.order.findMany({
      where: { ...notCancelled, paymentStatus: { not: 'LUNAS' }, paymentProofs: { some: {} } },
      include: flagInclude,
    }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: flagInclude }),
  ])
  // Pesanan custom yang menunggu harga tidak pernah batal otomatis, jadi ditampilkan paling atas (terlama dulu)
  const awaitingPriceOrders = await prisma.order.findMany({
    where: { ...notCancelled, paymentStatus: 'MENUNGGU_HARGA' },
    orderBy: { createdAt: 'asc' },
    take: 10,
    include: flagInclude,
  })

  const data: DashboardData = {
    ordersToday,
    awaitingPrice,
    awaitingPayment,
    revenueThisMonth: revenue._sum.amountPaid ?? 0,
    awaitingVerification: proofCandidates.filter((o) => flagsFor(o).awaitingVerification).length,
    newOrders,
    awaitingPriceOrders: awaitingPriceOrders.map(toAdminRow),
    recentOrders: recent.map(toAdminRow),
  }
  ok(res, data)
}

// GET /api/admin/orders
export async function listOrders(req: Request, res: Response) {
  const f = parse(adminOrderQuerySchema, req.query)
  await expireUnpaidOrders()
  const where: Prisma.OrderWhereInput = {
    ...(f.paymentStatus ? { paymentStatus: f.paymentStatus } : {}),
    ...(f.orderStatus ? { orderStatus: f.orderStatus } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.q
      ? {
          OR: [
            { code: { contains: f.q, mode: 'insensitive' } },
            { customerName: { contains: f.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  }
  if (f.from || f.to) {
    where[f.dateField] =
      f.dateField === 'createdAt'
        ? { ...(f.from ? { gte: wibDayStart(f.from) } : {}), ...(f.to ? { lt: wibDayStart(addDays(f.to, 1)) } : {}) }
        : { ...(f.from ? { gte: dateOnlyToDb(f.from) } : {}), ...(f.to ? { lte: dateOnlyToDb(f.to) } : {}) }
  }

  let rows: AdminOrderRow[]
  let total: number
  if (f.awaitingVerification) {
    // Tanda "bukti perlu dicek" dihitung dari bukti & riwayat status, jadi disaring setelah kueri
    const all = (
      await prisma.order.findMany({
        where: { ...where, orderStatus: { not: 'DIBATALKAN' }, paymentStatus: { not: 'LUNAS' }, paymentProofs: { some: {} } },
        orderBy: { createdAt: 'desc' },
        include: flagInclude,
      })
    )
      .map(toAdminRow)
      .filter((o) => o.awaitingVerification)
    total = all.length
    rows = all.slice((f.page - 1) * f.pageSize, f.page * f.pageSize)
  } else {
    const [count, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (f.page - 1) * f.pageSize,
        take: f.pageSize,
        include: flagInclude,
      }),
    ])
    total = count
    rows = items.map(toAdminRow)
  }
  const data: Paginated<AdminOrderRow> = { items: rows, total, page: f.page, pageSize: f.pageSize }
  ok(res, data)
}

async function loadDetail(id: string): Promise<AdminOrderDetail> {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      product: { select: { id: true, name: true, slug: true, imageUrls: true } },
      items: itemsInclude,
      customItems: customItemsInclude,
      paymentProofs: { orderBy: { createdAt: 'desc' } },
      statusLogs: { orderBy: { createdAt: 'desc' } },
      waLogs: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
  const setting = await getShopSetting()
  const { product, paymentProofs, statusLogs, waLogs, ...rest } = order
  return {
    ...toOrder(rest),
    ...flagsFor(order),
    dpPercent: setting.dpPercent,
    estimate: estimateTotal(order.customItems, order.items),
    product,
    paymentProofs: paymentProofs.map(toProof),
    statusLogs: statusLogs.map(toLog),
    waLogs: waLogs.map(toWaLog),
  }
}

// GET /api/admin/orders/:id
export async function getOrder(req: Request, res: Response) {
  await expireUnpaidOrders()
  ok(res, await loadDetail(idParam(req)))
}

// PATCH /api/admin/orders/:id/payment-status
export async function updatePaymentStatus(req: Request, res: Response) {
  const id = idParam(req)
  const input = parse(paymentStatusSchema, req.body)
  const actor = req.admin!.name

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id } })
    if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
    const check = checkPaymentTransition(order, input.to)
    if (!check.allowed) throw new AppError('INVALID_STATUS_TRANSITION', check.message)
    if (check.needsReason && !input.reason) {
      throw new AppError('VALIDATION_ERROR', 'Perubahan mundur wajib disertai catatan alasan.', { reason: 'Alasan wajib diisi.' })
    }
    let amountPaid = 0
    if (input.to === 'LUNAS') amountPaid = order.totalPrice
    if (input.to === 'DP') {
      amountPaid = input.amountPaid ?? 0
      if (amountPaid < 1000 || amountPaid >= order.totalPrice) {
        throw new AppError('VALIDATION_ERROR', 'Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total.', { amountPaid: 'Nominal DP tidak valid.' })
      }
    }
    await adjustSoldCount(tx, id, order.paymentStatus, input.to)
    // Status diatur admin secara manual: hitung mundur pembatalan otomatis tidak berlaku lagi
    const next = await tx.order.update({ where: { id }, data: { paymentStatus: input.to, amountPaid, paymentDeadline: null } })
    await tx.orderStatusLog.create({
      data: { orderId: id, fromValue: order.paymentStatus, toValue: input.to, actor, reason: input.reason ?? null },
    })
    return next
  })
  if (updated.source === 'ONLINE') queueWhatsapp([paymentStatusCustomer(updated, input.reason)])
  ok(res, await loadDetail(id))
}

// PATCH /api/admin/orders/:id/order-status
export async function updateOrderStatus(req: Request, res: Response) {
  const id = idParam(req)
  const input = parse(orderStatusSchema, req.body)
  const actor = req.admin!.name

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id } })
    if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
    const check = checkOrderTransition(order, input.to, { paidOnSite: input.paidOnSite })
    if (!check.allowed) throw new AppError('INVALID_STATUS_TRANSITION', check.message)
    if (check.needsReason && !input.reason) {
      throw new AppError('VALIDATION_ERROR', 'Perubahan ini wajib disertai catatan alasan.', { reason: 'Alasan wajib diisi.' })
    }
    // Pelunasan di tempat: status pembayaran ikut menjadi Lunas
    if (input.to === 'SELESAI' && order.paymentStatus !== 'LUNAS' && input.paidOnSite) {
      if (order.totalPrice <= 0) throw new AppError('VALIDATION_ERROR', 'Isi harga final pesanan custom terlebih dahulu.')
      await adjustSoldCount(tx, id, order.paymentStatus, 'LUNAS')
      await tx.order.update({ where: { id }, data: { paymentStatus: 'LUNAS', amountPaid: order.totalPrice } })
      await tx.orderStatusLog.create({
        data: { orderId: id, fromValue: order.paymentStatus, toValue: 'LUNAS', actor, reason: 'Pelunasan di tempat' },
      })
    }
    const next = await tx.order.update({
      where: { id },
      data: {
        orderStatus: input.to,
        paymentDeadline: null,
        // Alasan batal tersimpan untuk laporan; dikosongkan lagi bila pesanan dibuka kembali
        cancelReason: input.to === 'DIBATALKAN' ? (input.cancelReason ?? 'DIBATALKAN_ADMIN') : null,
      },
    })
    await tx.orderStatusLog.create({
      data: { orderId: id, fromValue: order.orderStatus, toValue: input.to, actor, reason: input.reason ?? null },
    })
    return next
  })
  if (updated.source === 'ONLINE') queueWhatsapp([orderStatusCustomer(updated, input.reason)])
  ok(res, await loadDetail(id))
}

// PATCH /api/admin/orders/:id/custom-price — Kirim Harga Final (hanya saat Menunggu Harga)
export async function updateCustomPrice(req: Request, res: Response) {
  const id = idParam(req)
  const input = parse(customPriceSchema, req.body)
  const actor = req.admin!.name

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { customItems: true, items: true } })
    if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
    if (order.type !== 'CUSTOM') throw new AppError('FORBIDDEN', 'Harga final hanya untuk pesanan custom.')
    if (order.orderStatus === 'DIBATALKAN') throw new AppError('FORBIDDEN', 'Pesanan sudah dibatalkan.')
    if (order.paymentStatus !== 'MENUNGGU_HARGA') {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        'Harga final sudah dikirim. Bila ada perubahan, batalkan pesanan lalu minta pelanggan membuat pesanan baru.',
      )
    }

    // Setiap item custom wajib diberi harga tepat satu kali
    const ids = input.items.map((i) => i.id)
    const known = new Set(order.customItems.map((c) => c.id))
    if (ids.length !== new Set(ids).size || ids.length !== known.size || ids.some((i) => !known.has(i))) {
      throw new AppError('VALIDATION_ERROR', 'Isi harga final untuk setiap rangkaian custom di pesanan ini.', { items: 'Daftar rangkaian tidak sesuai.' })
    }

    const fields: Record<string, string> = {}
    input.items.forEach((line, index) => {
      const item = order.customItems.find((c) => c.id === line.id)!
      // Data lama tanpa perkiraan (0) tidak diperiksa rentangnya
      if (item.estimateMax > 0 && isOutsideEstimate(line.finalPrice, { min: item.estimateMin, max: item.estimateMax }) && !line.note) {
        fields[`items.${index}.note`] = 'Harga di luar perkiraan. Jelaskan alasannya untuk pelanggan.'
      }
    })
    if (order.method === 'DIANTAR' && input.shippingFee === undefined) {
      fields.shippingFee = 'Ongkir wajib diisi untuk pesanan yang diantar (isi 0 bila gratis).'
    }
    if (Object.keys(fields).length > 0) throw new AppError('VALIDATION_ERROR', Object.values(fields)[0], fields)

    for (const line of input.items) {
      await tx.customItem.update({ where: { id: line.id }, data: { finalPrice: line.finalPrice, adminNote: line.note ?? null } })
    }
    // Harga barang = produk katalog (sudah pasti) + harga final semua rangkaian custom
    const customTotal = input.items.reduce((sum, i) => sum + i.finalPrice, 0)
    const goods = catalogSubtotal(order.items) + customTotal
    const shippingFee = order.method === 'DIANTAR' ? (input.shippingFee ?? 0) : 0
    const now = new Date()
    const next = await tx.order.update({
      where: { id },
      data: {
        unitPrice: order.items.length === 0 && order.customItems.length === 1 ? customTotal : 0,
        totalPrice: goods + shippingFee,
        shippingFee,
        paymentStatus: 'MENUNGGU_PEMBAYARAN',
        priceSentAt: now,
        paymentDeadline: proofUploadDeadline(now),
      },
      include: { customItems: true },
    })
    await tx.orderStatusLog.create({
      data: { orderId: id, fromValue: 'MENUNGGU_HARGA', toValue: 'MENUNGGU_PEMBAYARAN', actor, reason: 'Harga final dikirim ke pelanggan' },
    })
    return next
  })

  const setting = await getShopSetting()
  queueWhatsapp([customPriceCustomer(updated, updated.customItems, setting.dpPercent)])
  ok(res, await loadDetail(id))
}

// PATCH /api/admin/orders/:id/shipping-fee — ongkir pesanan katalog yang diantar
export async function updateShippingFee(req: Request, res: Response) {
  const id = idParam(req)
  const { shippingFee } = parse(shippingFeeSchema, req.body)

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id } })
    if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
    if (order.method !== 'DIANTAR') throw new AppError('FORBIDDEN', 'Ongkir hanya untuk pesanan yang diantar.')
    if (order.orderStatus === 'DIBATALKAN') throw new AppError('FORBIDDEN', 'Pesanan sudah dibatalkan.')
    if (order.paymentStatus === 'MENUNGGU_HARGA') {
      throw new AppError('FORBIDDEN', 'Ongkir pesanan custom diisi bersama harga final.')
    }
    if (order.paymentStatus === 'LUNAS') {
      throw new AppError('FORBIDDEN', 'Pesanan sudah lunas. Ubah status pembayaran terlebih dahulu bila ongkir berubah.')
    }
    const totalPrice = order.totalPrice - order.shippingFee + shippingFee
    if (order.paymentStatus === 'DP' && totalPrice <= order.amountPaid) {
      throw new AppError('VALIDATION_ERROR', `Total setelah ongkir harus lebih besar dari DP yang sudah dibayar (${formatRupiah(order.amountPaid)}).`, {
        shippingFee: 'Ongkir terlalu kecil.',
      })
    }
    if (shippingFee === order.shippingFee) return null
    return tx.order.update({ where: { id }, data: { shippingFee, totalPrice } })
  })

  if (updated && updated.source === 'ONLINE') queueWhatsapp([shippingFeeCustomer(updated)])
  ok(res, await loadDetail(id))
}

// PATCH /api/admin/orders/:id/note
export async function updateNote(req: Request, res: Response) {
  const id = idParam(req)
  const { note } = parse(adminNoteSchema, req.body)
  await prisma.order.update({ where: { id }, data: { adminNote: note || null } })
  ok(res, await loadDetail(id))
}

// POST /api/admin/orders/:id/resend-wa
export async function resendWhatsapp(req: Request, res: Response) {
  const id = idParam(req)
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: itemsInclude, waLogs: { orderBy: { createdAt: 'desc' } } },
  })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')

  // Kirim ulang pesan yang percobaan terakhirnya gagal; bila semuanya terkirim, ulangi pesan terakhir ke pelanggan
  const latest = new Map<string, (typeof order.waLogs)[number]>()
  for (const log of order.waLogs) {
    const key = `${log.target}\n${log.message}`
    if (!latest.has(key)) latest.set(key, log)
  }
  let messages: WaMessage[] = [...latest.values()]
    .filter((log) => log.status === 'GAGAL')
    .map((log) => ({ orderId: id, target: log.target, message: log.message }))
  if (messages.length === 0) {
    const lastToCustomer = order.waLogs.find((log) => log.target === order.customerPhone)
    const fallback = lastToCustomer
      ? { orderId: id, target: lastToCustomer.target, message: lastToCustomer.message }
      : order.source === 'MANUAL'
        ? manualSummaryCustomer(order)
        : null
    messages = fallback ? [fallback] : []
  }
  if (messages.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'Belum ada pesan WhatsApp untuk pesanan ini yang bisa dikirim ulang.')
  }

  // Satu percobaan per pesan agar admin tidak menunggu lama; admin dapat menekan tombol lagi
  const results = []
  for (const msg of messages) results.push(await deliverWhatsapp(msg, 1))
  const failed = results.filter((r) => !r.ok)
  ok(res, {
    sent: results.length - failed.length,
    failed: failed.length,
    reason: failed[0] && !failed[0].ok ? failed[0].reason : undefined,
  })
}

// DELETE /api/admin/orders/:id — hapus permanen, khusus Superadmin (requireSuperadmin di admin.routes).
// Untuk pesanan palsu/spam/uji coba. Rincian, bukti transfer, dan riwayat status ikut terhapus (cascade);
// ulasan dari pesanan ini ikut dihapus agar tidak tampil di beranda tanpa pesanan asalnya.
export async function deleteOrder(req: Request, res: Response) {
  const id = idParam(req)
  const { confirmCode } = parse(deleteOrderSchema, req.body ?? {})
  const order = await prisma.order.findUnique({ where: { id }, select: { id: true, code: true, paymentStatus: true } })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan tidak ditemukan.')
  if (confirmCode !== order.code) {
    throw new AppError('VALIDATION_ERROR', 'Kode konfirmasi tidak sama dengan kode pesanan.', { confirmCode: `Ketik ${order.code} untuk menghapus.` })
  }

  await prisma.$transaction(async (tx) => {
    // Pesanan yang sudah DP/Lunas sempat menambah jumlah terjual produk: kembalikan dulu
    await adjustSoldCount(tx, order.id, order.paymentStatus, 'MENUNGGU_PEMBAYARAN')
    await tx.review.deleteMany({ where: { orderId: order.id } })
    await tx.order.delete({ where: { id: order.id } })
  })
  // Produk terlaris & ulasan beranda ikut berubah
  invalidateCatalog()
  console.info(`[admin] pesanan ${order.code} dihapus oleh ${req.admin?.email ?? 'tidak diketahui'}`)
  ok(res, { deleted: true })
}

// POST /api/admin/transactions — transaksi manual di toko / WhatsApp
export async function createTransaction(req: Request, res: Response) {
  const v = parse(manualTransactionSchema, req.body)
  const product = v.productId ? await prisma.product.findUnique({ where: { id: v.productId } }) : null
  if (v.productId && !product) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan.', { productId: 'Produk tidak ditemukan.' })

  const now = new Date()
  const total = v.quantity * v.unitPrice
  const amountPaid = v.paymentStatus === 'LUNAS' ? total : v.paymentStatus === 'DP' ? (v.amountPaid ?? 0) : 0
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }).format(now))
  const slot = TIME_SLOTS.find((s) => Number(s.slice(0, 2)) >= hour) ?? TIME_SLOTS[TIME_SLOTS.length - 1]

  // Produk katalog → awalan jenisnya; nama produk bebas (tanpa katalog) → SF
  const order = await withUniqueCode(orderCodePrefix(product ? [product.category] : []), (code) =>
    prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          code,
          type: 'PRODUK',
          source: 'MANUAL',
          productId: product?.id ?? null,
          productNameSnapshot: product?.name ?? v.customProductName!,
          quantity: v.quantity,
          unitPrice: v.unitPrice,
          totalPrice: total,
          amountPaid,
          customNotes: v.notes ?? null,
          customerName: v.customerName || 'Pelanggan di Toko',
          customerPhone: v.customerPhone ? normalizeWhatsapp(v.customerPhone) : '',
          pickupDate: dateOnlyToDb(todayWib(now)),
          pickupTime: slot,
          method: 'AMBIL_TOKO',
          paymentMethod: v.paymentMethod,
          paymentStatus: v.paymentStatus,
          orderStatus: v.paymentStatus === 'LUNAS' ? 'SELESAI' : 'DIPROSES',
        },
      })
      await adjustSoldCount(tx, created.id, 'MENUNGGU_PEMBAYARAN', created.paymentStatus)
      return { ...created, items: [] }
    }),
  )
  const summary = v.sendSummary ? manualSummaryCustomer(order) : null
  queueWhatsapp([summary])
  ok(res, { id: order.id, code: order.code, whatsappSent: !!summary }, 201)
}
