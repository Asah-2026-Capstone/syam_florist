// Data produk dummy (PRD Bab 9). Enam produk pertama persis dari PRD; lima sisanya pelengkap katalog.
import type { Category, Occasion } from '@prisma/client'

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`

export interface SeedProduct {
  id: string
  name: string
  slug: string
  category: Category
  occasions: Occasion[]
  price: number
  description: string
  imageUrls: string[]
  isAvailable: boolean
  isPublished: boolean
  soldCount: number
}

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: 'prd_mawar_merah_wisuda',
    name: 'Buket Mawar Merah Wisuda Elegan',
    slug: 'buket-mawar-merah-wisuda-elegan',
    category: 'BUKET_MAWAR',
    occasions: ['WISUDA'],
    price: 350000,
    description:
      "Mawar merah segar di bagian tengah, dikelilingi mawar pink lembut dan taburan baby's breath putih. Dibalut kertas krem bertepi emas berpadu marun, diikat pita satin merah. Cocok untuk merayakan kelulusan.",
    // Foto asli toko, disajikan frontend dari client/public/images/products
    imageUrls: ['/images/products/buket-mawar-merah-wisuda-elegan.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 48,
  },
  {
    id: 'prd_casablanca_sidang',
    name: 'Buket Casablanca Putih Sidang',
    slug: 'buket-casablanca-putih-sidang',
    category: 'BUKET_LILI',
    occasions: ['SIDANG', 'WISUDA'],
    price: 285000,
    description:
      'Lima tangkai lili casablanca putih yang harum, dipadukan daun eucalyptus dan kertas putih susu. Tampil bersih dan tenang untuk merayakan sidang skripsi.',
    imageUrls: [unsplash('1523694576729-dc99e9c0f9b4'), unsplash('1502977249166-824b3a8a4d6d')],
    isAvailable: true,
    isPublished: true,
    soldCount: 31,
  },
  {
    id: 'prd_buket_uang_nikah',
    name: 'Buket Uang Pernikahan 50 Lembar',
    slug: 'buket-uang-pernikahan-50-lembar',
    category: 'BUKET_UANG',
    occasions: ['PERNIKAHAN'],
    price: 450000,
    description:
      'Lima puluh lembar uang dirangkai rapi bersama mawar putih dan pita satin. Harga adalah jasa rangkai dan bunga; uang disiapkan oleh pemesan dan diantar ke toko paling lambat H-2.',
    imageUrls: [unsplash('1567696153798-9111f9cd3d0d'), unsplash('1526047932273-341f2a7631f9')],
    isAvailable: false,
    isPublished: true,
    soldCount: 12,
  },
  {
    id: 'prd_papan_grand_opening',
    name: 'Karangan Bunga Papan Grand Opening Ucapan Selamat',
    slug: 'karangan-bunga-papan-grand-opening-ucapan-selamat',
    category: 'KARANGAN_PAPAN',
    occasions: ['GRAND_OPENING'],
    price: 850000,
    description:
      'Papan ucapan ukuran 2 x 1,25 meter dengan rangkaian krisan, mawar, dan bunga matahari segar. Tulisan ucapan dan nama pengirim bisa Anda tentukan sendiri. Ongkos kirim dikonfirmasi lewat WhatsApp.',
    imageUrls: ['/images/products/papan-bunga-congratulations-grand-opening-biru.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 22,
  },
  // ===== Karangan Bunga Papan (foto asli toko) =====
  {
    id: 'prd_papan_wedding_merah_tosca',
    name: 'Papan Bunga Happy Wedding Merah Tosca',
    slug: 'papan-bunga-happy-wedding-merah-tosca',
    category: 'KARANGAN_PAPAN',
    occasions: ['PERNIKAHAN'],
    price: 750000,
    description:
      'Papan ucapan pernikahan berwarna cerah dengan dasar merah, biru, dan tosca, dihias motif burung merpati dan hati. Bagian atas dan bawah dirangkai krisan kuning, aster ungu, dan mawar mini warna-warni. Nama mempelai dan pengirim bisa Anda tentukan sendiri. Ongkos kirim dikonfirmasi lewat WhatsApp.',
    imageUrls: ['/images/products/papan-bunga-happy-wedding-merah-tosca.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 18,
  },
  {
    id: 'prd_papan_wedding_bingkai_mawar',
    name: 'Papan Bunga Wedding Bingkai Mawar Elegan',
    slug: 'papan-bunga-wedding-bingkai-mawar-elegan',
    category: 'KARANGAN_PAPAN',
    occasions: ['PERNIKAHAN'],
    price: 950000,
    description:
      'Papan ucapan bergaya modern: panel putih bertuliskan "Happy Wedding" dengan huruf sambung, dibingkai daun hijau rimbun serta mawar pink, peach, dan bunga oranye di sudutnya. Berdiri di atas kaki penyangga putih. Pilihan elegan untuk resepsi di gedung atau hotel.',
    imageUrls: ['/images/products/papan-bunga-wedding-bingkai-mawar-elegan.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 10,
  },
  {
    id: 'prd_papan_wedding_bentuk_hati',
    name: 'Papan Bunga Happy Wedding Bentuk Hati',
    slug: 'papan-bunga-happy-wedding-bentuk-hati',
    category: 'KARANGAN_PAPAN',
    occasions: ['PERNIKAHAN'],
    price: 1000000,
    description:
      'Papan pernikahan berbentuk hati dengan panel merah dan biru, dihias sepasang merpati dan ornamen hati. Pinggirannya penuh rangkaian krisan kuning, putih, dan merah. Tampil besar dan meriah untuk ucapan dari instansi maupun keluarga.',
    imageUrls: ['/images/products/papan-bunga-happy-wedding-bentuk-hati.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 8,
  },
  {
    id: 'prd_papan_wedding_merah_kuning',
    name: 'Papan Bunga Happy Wedding Merah Kuning',
    slug: 'papan-bunga-happy-wedding-merah-kuning',
    category: 'KARANGAN_PAPAN',
    occasions: ['PERNIKAHAN'],
    price: 900000,
    description:
      'Papan ucapan pernikahan dengan tiga mahkota bunga di bagian atas, panel merah bergambar hati, dan papan nama pengirim warna biru. Dirangkai krisan kuning, putih, dan mawar merah. Ceria dan mencolok di depan gedung resepsi.',
    imageUrls: ['/images/products/papan-bunga-happy-wedding-merah-kuning.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 13,
  },
  {
    id: 'prd_papan_congrats_grand_opening',
    name: 'Papan Bunga Congratulations Grand Opening Biru',
    slug: 'papan-bunga-congratulations-grand-opening-biru',
    category: 'KARANGAN_PAPAN',
    occasions: ['GRAND_OPENING', 'UMUM'],
    price: 800000,
    description:
      'Papan ucapan "Congratulations" bernuansa biru putih dengan ornamen ukiran di setiap sudut. Bagian atas dan bawah dirangkai krisan kuning, putih, dan merah. Cocok untuk peresmian toko, kantor, atau apotek; logo dan nama perusahaan pengirim bisa ditambahkan.',
    imageUrls: ['/images/products/papan-bunga-congratulations-grand-opening-biru.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 15,
  },
  {
    id: 'prd_papan_duka_hitam_hijau',
    name: 'Papan Bunga Turut Berduka Cita Hitam Hijau',
    slug: 'papan-bunga-turut-berduka-cita-hitam-hijau',
    category: 'KARANGAN_PAPAN',
    occasions: ['DUKA'],
    price: 750000,
    description:
      'Papan duka cita dengan panel hitam dan hijau berornamen ukiran putih, bertuliskan "Turut Berduka Cita". Dirangkai krisan kuning dan putih di bagian atas dan bawah. Nama almarhum dan pengirim bisa Anda tentukan sendiri. Kami antar dengan hormat ke rumah duka.',
    imageUrls: ['/images/products/papan-bunga-turut-berduka-cita-hitam-hijau.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 16,
  },
  {
    id: 'prd_papan_duka_krisan_pink',
    name: 'Papan Bunga Duka Cita Krisan Pink Kuning',
    slug: 'papan-bunga-duka-cita-krisan-pink-kuning',
    category: 'KARANGAN_PAPAN',
    occasions: ['DUKA'],
    price: 950000,
    description:
      'Papan duka cita ukuran besar dengan tiga mahkota bunga krisan pink, putih, dan kuning. Panel hitam bertuliskan "Turut Berduka Cita" dibingkai rangkaian bunga kuning dan hijau, dengan papan nama pengirim di bagian bawah. Pantas untuk ucapan belasungkawa dari perusahaan atau instansi.',
    imageUrls: ['/images/products/papan-bunga-duka-cita-krisan-pink-kuning.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 9,
  },
  {
    id: 'prd_standing_maroon_selamat',
    name: 'Standing Flower Bunga Berdiri Bernuansa Maroon',
    slug: 'standing-flower-bunga-berdiri-bernuansa-maroon',
    category: 'STANDING_FLOWER',
    occasions: ['WISUDA', 'GRAND_OPENING', 'UMUM'],
    price: 1150000,
    description:
      "Standing flower dua tingkat dengan mawar merah, mawar pink, lili stargazer, krisan pink dan putih, serta taburan baby's breath. Dihias pita tile merah dan putih yang menjuntai, lengkap dengan kartu ucapan. Cocok untuk ucapan selamat atas prestasi, kelulusan, atau pencapaian istimewa.",
    // Foto asli toko, disajikan frontend dari client/public/images/products
    imageUrls: ['/images/products/standing-flower-bunga-berdiri-bernuansa-maroon.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 7,
  },
  {
    id: 'prd_standing_selamat_sukses',
    name: 'Standing Flower Selamat dan Sukses',
    slug: 'standing-flower-selamat-dan-sukses',
    category: 'STANDING_FLOWER',
    occasions: ['GRAND_OPENING', 'UMUM'],
    price: 1350000,
    description:
      'Rangkaian berdiri dua tingkat yang mewah: hydrangea biru muda di tengah, dikelilingi lili pink, mawar merah, pink, dan putih, krisan, serta daun hijau segar. Dibalut tile putih bertingkat dan kartu ucapan "Selamat & Sukses" yang bisa Anda tentukan sendiri. Pas untuk peresmian kantor, pelantikan jabatan, atau pembukaan usaha.',
    imageUrls: ['/images/products/standing-flower-selamat-dan-sukses.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 11,
  },
  {
    id: 'prd_standing_duka_putih',
    name: 'Standing Flower Duka Putih Berlatar Marun',
    slug: 'standing-flower-duka-putih-berlatar-marun',
    category: 'STANDING_FLOWER',
    occasions: ['DUKA'],
    price: 1100000,
    description:
      "Karangan duka berbentuk lingkaran (wreath) dari lili putih, mawar putih, krisan putih, dan baby's breath, berdiri di atas kaki penyangga berbalut kain putih dengan juntaian tile. Dilengkapi kartu ucapan belasungkawa. Kami antar dengan hormat ke rumah duka atau tempat persemayaman.",
    imageUrls: ['/images/products/standing-flower-duka-putih-berlatar-marun.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 5,
  },
  {
    id: 'prd_standing_salib_mawar_putih',
    name: 'Standing Flower Salib Mawar Putih Duka Cita',
    slug: 'standing-flower-salib-mawar-putih-duka',
    category: 'STANDING_FLOWER',
    occasions: ['DUKA'],
    price: 1250000,
    description:
      "Rangkaian duka berbentuk salib dari mawar putih yang disusun rapat, dengan lili putih di bagian tengah dan tepian baby's breath. Berdiri di atas kaki penyangga putih. Simbol penghormatan yang tenang dan khidmat untuk ibadah penghiburan atau pemakaman.",
    imageUrls: ['/images/products/standing-flower-salib-mawar-putih-duka.jpg'],
    isAvailable: true,
    isPublished: true,
    soldCount: 4,
  },
  {
    id: 'prd_dekor_akad_dusty',
    name: 'Dekorasi Meja Akad Dusty Rose',
    slug: 'dekorasi-meja-akad-dusty-rose',
    category: 'DEKORASI_ACARA',
    occasions: ['PERNIKAHAN'],
    price: 2500000,
    description:
      'Rangkaian bunga meja akad bernuansa dusty rose: mawar, garden rose, dan baby breath, lengkap dengan runner kain dan vas kaca. Termasuk pemasangan di lokasi acara area Depok.',
    imageUrls: [
      unsplash('1519225421980-715cb0215aed'),
      unsplash('1582794543139-8ac9cb0f7b11'),
      unsplash('1469371670807-013ccf25f16a'),
    ],
    isAvailable: true,
    isPublished: true,
    soldCount: 6,
  },
  {
    id: 'prd_lili_campur',
    name: 'Buket Lili Campur',
    slug: 'buket-lili-campur',
    category: 'BUKET_LILI',
    occasions: ['ULANG_TAHUN', 'UMUM'],
    price: 250000,
    description:
      'Delapan tangkai lili casablanca dengan baby breath, dibungkus kertas kraft abu dan pita cokelat. Pilihan aman untuk hadiah di berbagai momen.',
    imageUrls: [unsplash('1502977249166-824b3a8a4d6d')],
    isAvailable: true,
    isPublished: true,
    soldCount: 27,
  },
  {
    id: 'prd_mawar_pink_ultah',
    name: 'Buket Mawar Pink Ulang Tahun',
    slug: 'buket-mawar-pink-ulang-tahun',
    category: 'BUKET_MAWAR',
    occasions: ['ULANG_TAHUN'],
    price: 225000,
    description:
      'Lima belas tangkai mawar pink dengan baby breath dan kertas pink pastel. Manis untuk ulang tahun ibu, sahabat, atau pasangan.',
    imageUrls: [unsplash('1518895949257-7621c3c786d7'), unsplash('1582794543139-8ac9cb0f7b11')],
    isAvailable: true,
    isPublished: true,
    soldCount: 35,
  },
  {
    id: 'prd_pastel_sidang',
    name: 'Buket Pastel Sidang Mungil',
    slug: 'buket-pastel-sidang-mungil',
    category: 'BUKET_MAWAR',
    occasions: ['SIDANG', 'WISUDA'],
    price: 175000,
    description:
      'Buket kecil berisi mawar peach, krisan putih, dan daun eucalyptus. Ringan dibawa ke ruang sidang dan tetap cantik di foto.',
    imageUrls: [unsplash('1563241527-3004b7be0ffd')],
    isAvailable: true,
    isPublished: true,
    soldCount: 41,
  },
  {
    id: 'prd_garden_rose',
    name: 'Buket Garden Rose Premium',
    slug: 'buket-garden-rose-premium',
    category: 'BUKET_MAWAR',
    occasions: ['PERNIKAHAN', 'ULANG_TAHUN', 'UMUM'],
    price: 495000,
    description:
      'Garden rose, mawar putih, dan bunga musiman dalam rangkaian besar yang mewah. Cocok untuk lamaran, hari jadi, atau hadiah istimewa.',
    imageUrls: [unsplash('1487530811176-3780de880c2d'), unsplash('1591886960571-74d43a9d4166')],
    isAvailable: true,
    isPublished: true,
    soldCount: 14,
  },
  {
    id: 'prd_mawar_oranye',
    name: 'Buket Mawar Oranye Sidang Ceria',
    slug: 'buket-mawar-oranye-sidang-ceria',
    category: 'BUKET_MAWAR',
    occasions: ['SIDANG'],
    price: 265000,
    description:
      'Mawar oranye, snapdragon, dan daun segar dalam buket yang cerah. Disembunyikan sementara sampai stok mawar oranye kembali stabil.',
    imageUrls: [unsplash('1533616688419-b7a585564566')],
    isAvailable: true,
    isPublished: false,
    soldCount: 5,
  },
]
