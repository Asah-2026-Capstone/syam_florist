// Laporan penjualan (PRD Bab 6 G): zona WIB, pesanan Dibatalkan diabaikan, rentang maks. 366 hari.
import { addDays } from '@shared/dates'
import { buildReportCsv, computeReport, type Granularity } from '@shared/reports'
import { prisma } from '../lib/prisma'
import { toOrder, wibDayStart } from '../lib/serialize'
import { itemsInclude } from './order.service'

async function ordersBetween(from: string, to: string) {
  const rows = await prisma.order.findMany({
    where: { createdAt: { gte: wibDayStart(from), lt: wibDayStart(addDays(to, 1)) } },
    orderBy: { createdAt: 'asc' },
    include: { items: itemsInclude },
  })
  return rows.map(toOrder)
}

export async function reportSummary(from: string, to: string, granularity?: Granularity) {
  return computeReport(await ordersBetween(from, to), from, to, granularity)
}

export async function reportCsv(from: string, to: string) {
  return buildReportCsv(await ordersBetween(from, to), from, to)
}
