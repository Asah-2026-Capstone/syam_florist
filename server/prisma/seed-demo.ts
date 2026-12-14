// Data contoh untuk PENGEMBANGAN saja: pesanan 90 hari terakhir agar dashboard & grafik laporan berisi.
// Semua nama pelanggan diawali "[Contoh]" (UI-GUIDELINES: data dummy wajib berlabel). Setiap seed dijalankan,
// data contoh lama dihapus lalu dibuat ulang dengan pembangkit acak ber-seed, sehingga hasilnya selalu sama
// untuk hari yang sama. Tidak dijalankan di production maupun pengujian.
import type { PaymentStatus, OrderStatus, OrderSource, PaymentMethod, PrismaClient, Prisma } from '@prisma/client'
import { estimateForItem } from '@shared/custom-estimate'
import { addDays, todayWib } from '@shared/dates'
import { SEED_PRODUCTS } from './seed-data'

export const DEMO_PREFIX = '[Contoh] '

const NAMES = [
  'Nadia Putri', 'Rizky Pratama', 'Dewi Anggraini', 'Fajar Hidayat', 'Sari Wulandari', 'Ahmad Maulana', 'Laras Ayu',
  'Bima Saputra', 'Citra Lestari', 'Dimas Aditya', 'Eka Rahmawati', 'Fikri Ramadhan', 'Gita Permata', 'Hana Safitri',
  'Indra Kurniawan', 'Jihan Aulia', 'Kevin Wijaya', 'Lina Marlina', 'Maya Sari', 'Nanda Prasetyo',
]
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const TIMES = ['09.00', '10.00', '10.30', '13.00', '14.30', '16.00', '17.30', '19.00']

/** Pembangkit acak deterministik (mulberry32) */
function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const date = (d: string) => new Date(`${d}T00:00:00.000Z`)

export async function seedDemoOrders(prisma: PrismaClient) {
  const removed = await prisma.order.deleteMany({ where: { customerName: { startsWith: DEMO_PREFIX } } })
  const rand = rng(20261125)
  const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)]
  const products = SEED_PRODUCTS.filter((p) => p.isAvailable && p.isPublished)
  const today = todayWib()
  const used = new Set((await prisma.order.findMany({ select: { code: true } })).map((o) => o.code))
  const newCode = (day: string) => {
    for (;;) {
      const code = `SF-${day.slice(2).replaceAll('-', '')}-${Array.from({ length: 4 }, () => pick([...CODE_CHARS])).join('')}`
      if (!used.has(code)) {
        used.add(code)
        return code
      }
    }
  }

  let created = 0
  for (let back = 89; back >= 0; back--) {
    const day = addDays(today, -back)
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
    // Akhir pekan & menjelang hari ini sedikit lebih ramai
    const count = Math.floor(rand() * 3) + (weekday === 0 || weekday === 6 ? 2 : 1) - (rand() < 0.25 ? 1 : 0)
    for (let n = 0; n < count; n++) {
      const lines = Array.from({ length: rand() < 0.2 ? 2 : 1 }, () => pick(products))
      const unique = [...new Map(lines.map((p) => [p.id, p])).values()]
      const items = unique.map((p) => ({ productId: p.id, productNameSnapshot: p.name, quantity: rand() < 0.15 ? 2 : 1, unitPrice: p.price }))
      const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
      const source: OrderSource = rand() < 0.3 ? 'MANUAL' : 'ONLINE'

      // Status mengikuti umur pesanan: yang lama sudah selesai, yang baru masih berjalan
      let paymentStatus: PaymentStatus = 'LUNAS'
      let orderStatus: OrderStatus = 'SELESAI'
      if (rand() < 0.08) {
        paymentStatus = 'MENUNGGU_PEMBAYARAN'
        orderStatus = 'DIBATALKAN'
      } else if (back <= 2) {
        paymentStatus = pick(['DP', 'DP', 'LUNAS', 'MENUNGGU_PEMBAYARAN'] as const)
        orderStatus = paymentStatus === 'MENUNGGU_PEMBAYARAN' ? 'MENUNGGU_KONFIRMASI' : 'DIPROSES'
      } else if (back <= 6) {
        paymentStatus = rand() < 0.5 ? 'DP' : 'LUNAS'
        orderStatus = 'DIPROSES'
      }
      const amountPaid = paymentStatus === 'LUNAS' ? total : paymentStatus === 'DP' ? Math.ceil(total / 2 / 1000) * 1000 : 0
      const hour = 8 + Math.floor(rand() * 12)
      const createdAt = new Date(`${day}T${String(hour).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}:00+07:00`)
      const pickupDay = addDays(day, 1 + Math.floor(rand() * 3))
      const paymentMethod: PaymentMethod = source === 'MANUAL' ? pick(['TUNAI', 'QRIS', 'TRANSFER'] as const) : 'TRANSFER'

      await prisma.order.create({
        data: {
          code: newCode(day),
          type: 'PRODUK',
          source,
          productId: items[0].productId,
          productNameSnapshot: items.length > 1 ? `${items[0].productNameSnapshot} + ${items.length - 1} produk lain` : items[0].productNameSnapshot,
          quantity: items.reduce((s, i) => s + i.quantity, 0),
          unitPrice: items.length === 1 ? items[0].unitPrice : 0,
          totalPrice: total,
          amountPaid,
          customerName: DEMO_PREFIX + pick(NAMES),
          customerPhone: source === 'MANUAL' && rand() < 0.5 ? '' : `62812${String(10_000_000 + Math.floor(rand() * 89_999_999))}`,
          pickupDate: date(pickupDay),
          pickupTime: pick(TIMES),
          method: rand() < 0.35 ? 'DIANTAR' : 'AMBIL_TOKO',
          deliveryAddress: null,
          paymentMethod,
          paymentStatus,
          orderStatus,
          cancelReason: orderStatus === 'DIBATALKAN' ? 'WAKTU_HABIS' : null,
          createdAt,
          items: { create: items },
        },
      })
      created++
    }
  }

  // Pesanan custom yang menunggu harga final (muncul di "Perlu tindakan" dashboard)
  const [rates, flowers, colors] = await Promise.all([prisma.customRate.findMany(), prisma.flower.findMany(), prisma.color.findMany()])
  const DEMO_STEMS = 4
  const customs: { kind: Prisma.CustomItemCreateWithoutOrderInput['kind']; size: Prisma.CustomItemCreateWithoutOrderInput['size']; flowers: string[]; colors: string[]; back: number }[] = [
    // Buket bunga: warna per bunga (urutan sama dengan flowers)
    { kind: 'BUKET', size: 'SEDANG', flowers: ['flw_tulip', 'flw_mawar', 'flw_pikok'], colors: ['clr_merah_muda', 'clr_merah_muda', 'clr_ungu'], back: 1 },
    { kind: 'PAPAN', size: 'BESAR', flowers: [], colors: [], back: 0 },
  ]
  for (const c of customs) {
    const rate = rates.find((r) => r.kind === c.kind && r.size === c.size)
    if (!rate) continue
    const chosen = flowers.filter((f) => c.flowers.includes(f.id))
    const estimate = estimateForItem(rate, c.kind, chosen.map((f) => ({ pricePerStem: f.pricePerStem, quantity: DEMO_STEMS })))
    const day = addDays(today, -c.back)
    await prisma.order.create({
      data: {
        code: newCode(day),
        type: 'CUSTOM',
        source: 'ONLINE',
        productNameSnapshot: `Custom: ${c.kind === 'BUKET' ? 'Buket bunga' : 'Papan bunga'} ${c.size.toLowerCase()}`,
        quantity: 1,
        customerName: DEMO_PREFIX + pick(NAMES),
        customerPhone: `62813${String(10_000_000 + Math.floor(rand() * 89_999_999))}`,
        pickupDate: date(addDays(today, 3)),
        pickupTime: pick(TIMES),
        method: c.kind === 'PAPAN' ? 'DIANTAR' : 'AMBIL_TOKO',
        deliveryAddress: c.kind === 'PAPAN' ? 'Jl. Margonda Raya No. 88, Beji, Depok (gedung serbaguna)' : null,
        paymentStatus: 'MENUNGGU_HARGA',
        createdAt: new Date(`${day}T${c.back ? '15' : '09'}:20:00+07:00`),
        customItems: {
          create: {
            kind: c.kind,
            size: c.size,
            occasion: c.kind === 'PAPAN' ? 'GRAND_OPENING' : 'WISUDA',
            cardMessage: c.kind === 'PAPAN' ? 'Selamat & sukses atas pembukaan cabang baru' : 'Selamat wisuda, Rizky!',
            floristNote: c.kind === 'BUKET' ? 'Tulip lebih banyak dari anggrek. Tambah pita krem.' : null,
            wrapping: c.kind === 'BUKET' ? 'KERTAS_KREM' : null,
            estimateMin: estimate.min,
            estimateMax: estimate.max,
            flowers: {
              create: chosen.map((f) => ({
                quantity: DEMO_STEMS,
                flower: { connect: { id: f.id } },
                color: { connect: { id: c.colors[c.flowers.indexOf(f.id)] } },
              })),
            },
            colors: {
              create: [...new Set(c.colors)].filter((id) => colors.some((x) => x.id === id)).map((id, i) => ({ rank: i + 1, color: { connect: { id } } })),
            },
          },
        },
      },
    })
    created++
  }
  return { removed: removed.count, created }
}
