// Data dummy pesanan (PRD Bab 9). Dua pesanan pertama persis dari PRD; sisanya dibuat relatif terhadap hari ini
// agar dashboard dan laporan selalu berisi data yang masuk akal.
import { addDays, todayWib } from '../dates'
import { unsplash } from '../images'
import type { Order, OrderStatusLog, PaymentProof, WhatsappLog } from '../types'
import { DUMMY_PRODUCTS } from './products'

const HOUR = 3_600_000
const ADMIN_ACTOR = 'Pemilik Syam Florist'
const ADMIN_WA = '6281298765432'

type Seed = Partial<Order> & {
  code: string
  createdAt: string
  customerName: string
  pickupDate: string
  pickupTime: string
}

export interface DummyDataset {
  orders: Order[]
  proofs: PaymentProof[]
  logs: OrderStatusLog[]
  waLogs: WhatsappLog[]
}

export function buildDummyOrders(now: Date = new Date()): DummyDataset {
  const today = todayWib(now)
  const nowMs = now.getTime()
  const clamp = (ms: number) => new Date(Math.min(ms, nowMs - 60_000)).toISOString()
  const at = (daysAgo: number, time: string) =>
    clamp(Date.parse(`${addDays(today, -daysAgo)}T${time}:00+07:00`))
  const minutesAgo = (m: number) => new Date(nowMs - m * 60_000).toISOString()
  const day = (offset: number) => addDays(today, offset)
  const codeFor = (iso: string, suffix: string) =>
    `SF-${todayWib(new Date(iso)).replace(/-/g, '').slice(2)}-${suffix}`

  const orders: Order[] = []
  const proofs: PaymentProof[] = []
  const logs: OrderStatusLog[] = []
  const waLogs: WhatsappLog[] = []
  let seq = 0
  const id = (prefix: string) => `${prefix}_${String(++seq).padStart(4, '0')}`

  function add(seed: Seed, opts: { autoHistory?: boolean } = {}) {
    const product = seed.productId ? DUMMY_PRODUCTS.find((p) => p.id === seed.productId) : undefined
    const quantity = seed.quantity ?? 1
    const unitPrice = seed.unitPrice ?? product?.price ?? 0
    const totalPrice = seed.totalPrice ?? unitPrice * quantity
    const paymentStatus = seed.paymentStatus ?? 'MENUNGGU_PEMBAYARAN'
    const amountPaid = seed.amountPaid ?? (paymentStatus === 'LUNAS' ? totalPrice : 0)
    const order: Order = {
      id: id('ord'),
      type: 'PRODUK',
      source: 'ONLINE',
      productId: null,
      productNameSnapshot: product?.name ?? '',
      customBaseCategory: null,
      customFlowerType: null,
      customColor: null,
      customShape: null,
      customNotes: null,
      referenceText: null,
      referenceImageUrls: [],
      customerPhone: '',
      method: 'AMBIL_TOKO',
      deliveryAddress: null,
      cardMessage: null,
      paymentMethod: 'TRANSFER',
      orderStatus: 'MENUNGGU_KONFIRMASI',
      adminNote: null,
      updatedAt: seed.createdAt,
      ...seed,
      quantity,
      unitPrice,
      totalPrice,
      paymentStatus,
      amountPaid,
    }
    orders.push(order)

    if (opts.autoHistory === false) return order
    const created = Date.parse(order.createdAt)

    if (order.source === 'ONLINE') {
      waLogs.push(
        {
          id: id('wa'),
          orderId: order.id,
          target: order.customerPhone,
          message: `Halo Kak ${order.customerName}, pesanan ${order.code} sudah kami terima. Silakan transfer DP agar pesanan segera kami proses.`,
          status: 'TERKIRIM',
          attempt: 1,
          createdAt: order.createdAt,
        },
        {
          id: id('wa'),
          orderId: order.id,
          target: ADMIN_WA,
          message: `Pesanan baru ${order.code} dari ${order.customerName}.`,
          status: 'TERKIRIM',
          attempt: 1,
          createdAt: order.createdAt,
        },
      )
    }

    if (order.paymentStatus !== 'MENUNGGU_PEMBAYARAN' && order.source === 'ONLINE') {
      proofs.push({
        id: id('prf'),
        orderId: order.id,
        imageUrl: unsplash('1455659817273-f96807779a8a'),
        amount: order.amountPaid,
        transferAt: todayWib(new Date(created + 2 * HOUR)),
        createdAt: clamp(created + 2 * HOUR),
      })
      logs.push({
        id: id('log'),
        orderId: order.id,
        fromValue: 'MENUNGGU_PEMBAYARAN',
        toValue: order.paymentStatus,
        actor: ADMIN_ACTOR,
        reason: null,
        createdAt: clamp(created + 3 * HOUR),
      })
      waLogs.push({
        id: id('wa'),
        orderId: order.id,
        target: order.customerPhone,
        message: `Pembayaran pesanan ${order.code} sudah kami terima. Status: ${order.paymentStatus === 'LUNAS' ? 'Lunas' : 'DP'}.`,
        status: 'TERKIRIM',
        attempt: 1,
        createdAt: clamp(created + 3 * HOUR),
      })
    }
    if (order.source === 'ONLINE' && ['DIPROSES', 'SELESAI'].includes(order.orderStatus)) {
      logs.push({
        id: id('log'),
        orderId: order.id,
        fromValue: 'MENUNGGU_KONFIRMASI',
        toValue: 'DIPROSES',
        actor: ADMIN_ACTOR,
        reason: null,
        createdAt: clamp(created + 4 * HOUR),
      })
    }
    if (order.source === 'ONLINE' && order.orderStatus === 'SELESAI') {
      logs.push({
        id: id('log'),
        orderId: order.id,
        fromValue: 'DIPROSES',
        toValue: 'SELESAI',
        actor: ADMIN_ACTOR,
        reason: null,
        createdAt: clamp(Date.parse(`${order.pickupDate}T${order.pickupTime.replace('.', ':')}:00+07:00`)),
      })
    }
    return order
  }

  // ===== Pesanan contoh dari PRD Bab 9 =====
  add({
    code: 'SF-260612-K7P2',
    createdAt: new Date('2026-06-12T10:05:00+07:00').toISOString(),
    productId: 'prd_mawar_merah_wisuda',
    customerName: 'Nadia Putri',
    customerPhone: '6281234567890',
    pickupDate: '2026-06-19',
    pickupTime: '10.30',
    cardMessage: 'Selamat wisuda, Sarjana Hebat!',
    paymentStatus: 'DP',
    amountPaid: 175000,
    orderStatus: 'DIPROSES',
  })
  add({
    code: 'SF-260613-M3QA',
    createdAt: new Date('2026-06-13T15:40:00+07:00').toISOString(),
    productId: 'prd_papan_grand_opening',
    customerName: 'Rizky Pratama',
    customerPhone: '6285712345678',
    pickupDate: '2026-06-16',
    pickupTime: '09.00',
    method: 'DIANTAR',
    deliveryAddress: 'Jl. Margonda Raya No. 88, Kemiri Muka, Beji, Depok',
    cardMessage: 'Selamat atas pembukaan toko baru. Semoga lancar dan berkah!',
  })

  // ===== Hari ini =====
  const t1 = minutesAgo(35)
  add({
    code: codeFor(t1, 'H4T9'),
    createdAt: t1,
    productId: 'prd_pastel_sidang',
    customerName: 'Salsabila Rahma',
    customerPhone: '6281311223344',
    pickupDate: day(2),
    pickupTime: '13.00',
    cardMessage: 'Semangat sidangnya, Sal! Kamu pasti bisa.',
  })

  const t2 = minutesAgo(130)
  const custom = add({
    code: codeFor(t2, 'QW7E'),
    createdAt: t2,
    type: 'CUSTOM',
    productNameSnapshot: 'Custom: Buket Mawar',
    customBaseCategory: 'BUKET_MAWAR',
    customFlowerType: 'Mawar putih dan baby breath',
    customColor: 'Putih dan hijau sage',
    customShape: 'Bulat, ukuran sedang',
    customNotes: 'Mohon dibungkus kertas korea warna sage dan pita putih. Ada kartu kecil berisi nama.',
    referenceText: 'Seperti foto pertama, tetapi semua bunganya putih.',
    referenceImageUrls: [unsplash('1563241527-3004b7be0ffd'), unsplash('1523694576729-dc99e9c0f9b4')],
    unitPrice: 0,
    totalPrice: 0,
    customerName: 'Dimas Aditya',
    customerPhone: '6287788990011',
    pickupDate: day(4),
    pickupTime: '16.00',
    method: 'DIANTAR',
    deliveryAddress: 'Perumahan Taman Melati Blok C2 No. 7, Margonda, Depok',
    cardMessage: 'Untuk Rara, terima kasih sudah selalu ada.',
  })
  // Notifikasi admin gagal setelah 3 percobaan (memunculkan tanda peringatan)
  const adminLog = waLogs.find((w) => w.orderId === custom.id && w.target === ADMIN_WA)
  if (adminLog) {
    adminLog.status = 'GAGAL'
    adminLog.attempt = 3
  }

  const t3 = minutesAgo(190)
  add(
    {
      code: codeFor(t3, 'N2RX'),
      createdAt: t3,
      source: 'MANUAL',
      productId: 'prd_lili_campur',
      customerName: 'Pelanggan di Toko',
      pickupDate: today,
      pickupTime: '10.00',
      paymentMethod: 'TUNAI',
      paymentStatus: 'LUNAS',
      orderStatus: 'SELESAI',
      customNotes: 'lili casablanca 8 tangkai, baby breath, kertas kraft abu, pita cokelat',
    },
    { autoHistory: false },
  )

  // ===== 1–7 hari lalu =====
  add({
    code: codeFor(at(1, '09:15'), 'B8KZ'),
    createdAt: at(1, '09:15'),
    productId: 'prd_mawar_pink_ultah',
    customerName: 'Ayu Lestari',
    customerPhone: '6281955667788',
    pickupDate: day(1),
    pickupTime: '09.30',
    cardMessage: 'Selamat ulang tahun, Mama. Sehat selalu ya.',
    paymentStatus: 'DP',
    amountPaid: 113000,
    orderStatus: 'DIPROSES',
  })

  const fajar = add({
    code: codeFor(at(1, '19:40'), 'T3MF'),
    createdAt: at(1, '19:40'),
    productId: 'prd_casablanca_sidang',
    customerName: 'Fajar Nugroho',
    customerPhone: '6282122334455',
    pickupDate: day(2),
    pickupTime: '10.00',
    cardMessage: 'Selamat sidang, Kak Wulan. Satu langkah lagi menuju toga!',
  })
  // Bukti transfer sudah masuk, belum diverifikasi admin
  proofs.push({
    id: id('prf'),
    orderId: fajar.id,
    imageUrl: unsplash('1455659817273-f96807779a8a'),
    amount: 285000,
    transferAt: today,
    createdAt: minutesAgo(50),
  })
  waLogs.push({
    id: id('wa'),
    orderId: fajar.id,
    target: ADMIN_WA,
    message: `Bukti transfer pesanan ${fajar.code} sudah diunggah pelanggan.`,
    status: 'TERKIRIM',
    attempt: 1,
    createdAt: minutesAgo(50),
  })

  add({
    code: codeFor(at(2, '11:20'), 'C6VP'),
    createdAt: at(2, '11:20'),
    productId: 'prd_mawar_merah_wisuda',
    quantity: 2,
    customerName: 'Putri Ramadhani',
    customerPhone: '6281388776655',
    pickupDate: day(3),
    pickupTime: '08.30',
    cardMessage: 'Selamat wisuda, Kak Dina dan Kak Raka!',
    paymentStatus: 'LUNAS',
    orderStatus: 'DIPROSES',
  })
  add({
    code: codeFor(at(3, '07:50'), 'X9DA'),
    createdAt: at(3, '07:50'),
    productId: 'prd_standing_duka',
    customerName: 'Bagas Saputra',
    customerPhone: '6281277788899',
    pickupDate: day(-2),
    pickupTime: '08.00',
    method: 'DIANTAR',
    deliveryAddress: 'Rumah Duka, Jl. Nusantara Raya No. 12, Depok Jaya, Pancoran Mas, Depok',
    cardMessage: 'Turut berduka cita sedalam-dalamnya. Keluarga besar PT Sinar Depok.',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(4, '14:05'), 'R5JG'),
    createdAt: at(4, '14:05'),
    productId: 'prd_garden_rose',
    customerName: 'Intan Permata',
    customerPhone: '6285611122233',
    pickupDate: day(-1),
    pickupTime: '18.00',
    cardMessage: 'Happy anniversary, Sayang.',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  const batal = add({
    code: codeFor(at(5, '10:30'), 'M7YS'),
    createdAt: at(5, '10:30'),
    productId: 'prd_papan_grand_opening',
    customerName: 'Hendra Wijaya',
    customerPhone: '6281366554433',
    pickupDate: day(3),
    pickupTime: '08.00',
    method: 'DIANTAR',
    deliveryAddress: 'Ruko Sawangan Permai Blok A3, Sawangan, Depok',
    paymentStatus: 'DP',
    amountPaid: 425000,
    orderStatus: 'DIBATALKAN',
    adminNote: 'Acara diundur, pelanggan meminta pembatalan. DP dikembalikan penuh.',
  })
  logs.push({
    id: id('log'),
    orderId: batal.id,
    fromValue: 'MENUNGGU_KONFIRMASI',
    toValue: 'DIBATALKAN',
    actor: ADMIN_ACTOR,
    reason: 'Acara diundur, pelanggan meminta pembatalan.',
    createdAt: at(4, '09:00'),
  })
  add(
    {
      code: codeFor(at(6, '16:10'), 'F2MQ'),
      createdAt: at(6, '16:10'),
      source: 'MANUAL',
      productId: 'prd_pastel_sidang',
      quantity: 3,
      customerName: 'Citra Anggraini',
      customerPhone: '6289612345678',
      pickupDate: day(-6),
      pickupTime: '16.00',
      paymentMethod: 'QRIS',
      paymentStatus: 'LUNAS',
      orderStatus: 'SELESAI',
      customNotes: 'Tiga buket sama untuk satu kelompok sidang, pita warna navy.',
    },
    { autoHistory: false },
  )

  // ===== 8–65 hari lalu =====
  add({
    code: codeFor(at(8, '13:00'), 'U4HN'),
    createdAt: at(8, '13:00'),
    productId: 'prd_mawar_merah_wisuda',
    customerName: 'Yoga Pratama',
    customerPhone: '6281234509876',
    pickupDate: day(-6),
    pickupTime: '10.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(10, '10:45'), 'E8WC'),
    createdAt: at(10, '10:45'),
    type: 'CUSTOM',
    productNameSnapshot: 'Custom: Dekorasi Acara',
    customBaseCategory: 'DEKORASI_ACARA',
    customFlowerType: 'Mawar putih, baby breath, dan daun eucalyptus',
    customColor: 'Putih dan hijau',
    customShape: 'Dekorasi backdrop lamaran 3 meter',
    customNotes: 'Dekorasi lamaran di rumah, nuansa putih-hijau, ada tulisan nama kedua keluarga.',
    referenceText: 'Backdrop sederhana dengan rangkaian bunga di sisi kiri dan kanan.',
    referenceImageUrls: [unsplash('1469371670807-013ccf25f16a')],
    unitPrice: 3200000,
    totalPrice: 3200000,
    customerName: 'Laras Wulandari',
    customerPhone: '6285798765432',
    pickupDate: day(12),
    pickupTime: '08.00',
    method: 'DIANTAR',
    deliveryAddress: 'Jl. Raya Sawangan Gg. Mawar No. 5, Pancoran Mas, Depok',
    paymentStatus: 'DP',
    amountPaid: 1600000,
    orderStatus: 'DIPROSES',
  })
  add({
    code: codeFor(at(12, '15:30'), 'J3PB'),
    createdAt: at(12, '15:30'),
    productId: 'prd_lili_campur',
    quantity: 2,
    customerName: 'Andi Setiawan',
    customerPhone: '6281399887766',
    pickupDate: day(-10),
    pickupTime: '15.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(15, '09:00'), 'S6KT'),
    createdAt: at(15, '09:00'),
    productId: 'prd_mawar_pink_ultah',
    customerName: 'Maya Sari',
    customerPhone: '6287711223344',
    pickupDate: day(-13),
    pickupTime: '11.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add(
    {
      code: codeFor(at(18, '12:15'), 'Z9GM'),
      createdAt: at(18, '12:15'),
      source: 'MANUAL',
      productNameSnapshot: 'Buket Bunga Matahari 3 Tangkai',
      unitPrice: 150000,
      customerName: 'Pelanggan WhatsApp',
      pickupDate: day(-18),
      pickupTime: '12.00',
      paymentMethod: 'TRANSFER',
      paymentStatus: 'LUNAS',
      orderStatus: 'SELESAI',
      customNotes: 'bunga matahari 3 tangkai, daun pandan bali, kertas kraft cokelat',
    },
    { autoHistory: false },
  )
  add({
    code: codeFor(at(22, '17:20'), 'A5RV'),
    createdAt: at(22, '17:20'),
    productId: 'prd_casablanca_sidang',
    customerName: 'Rani Oktaviani',
    customerPhone: '6281244556677',
    pickupDate: day(-20),
    pickupTime: '09.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(26, '10:10'), 'D7NX'),
    createdAt: at(26, '10:10'),
    productId: 'prd_dekor_akad_dusty',
    customerName: 'Arif Hidayat',
    customerPhone: '6281566778899',
    pickupDate: day(-19),
    pickupTime: '08.00',
    method: 'DIANTAR',
    deliveryAddress: 'Masjid Kubah Emas, Jl. Raya Meruyung, Limo, Depok',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(33, '14:40'), 'P2HY'),
    createdAt: at(33, '14:40'),
    productId: 'prd_pastel_sidang',
    quantity: 2,
    customerName: 'Dewi Kartika',
    customerPhone: '6285233445566',
    pickupDate: day(-31),
    pickupTime: '13.30',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(40, '11:00'), 'W4QJ'),
    createdAt: at(40, '11:00'),
    productId: 'prd_papan_grand_opening',
    customerName: 'Galih Ramadhan',
    customerPhone: '6281977665544',
    pickupDate: day(-37),
    pickupTime: '08.00',
    method: 'DIANTAR',
    deliveryAddress: 'Kafe Kopi Senja, Jl. Juanda No. 40, Sukmajaya, Depok',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(50, '08:45'), 'G8ES'),
    createdAt: at(50, '08:45'),
    productId: 'prd_mawar_merah_wisuda',
    customerName: 'Sinta Maharani',
    customerPhone: '6282299887766',
    pickupDate: day(-47),
    pickupTime: '09.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })
  add({
    code: codeFor(at(65, '16:00'), 'K3UZ'),
    createdAt: at(65, '16:00'),
    productId: 'prd_garden_rose',
    customerName: 'Wahyu Kurniawan',
    customerPhone: '6281322113344',
    pickupDate: day(-62),
    pickupTime: '19.00',
    paymentStatus: 'LUNAS',
    orderStatus: 'SELESAI',
  })

  return { orders, proofs, logs, waLogs }
}
