// Pengetahuan bunga untuk simulasi rekomendasi AI di Tahap 1. Tahap 2 menggantinya dengan Google Gemini di server.
import type { Occasion } from '../types'

export interface FlowerKnowledge {
  name: string
  keyword: string
  definition: string
  meaning: Partial<Record<Occasion, string>> & { default: string }
}

export const FLOWERS: Record<string, FlowerKnowledge> = {
  mawarMerah: {
    name: 'Mawar Merah',
    keyword: 'mawar merah',
    definition: 'Mawar dengan kelopak merah pekat yang tebal dan tahan lama setelah dirangkai.',
    meaning: {
      WISUDA: 'Melambangkan penghargaan dan rasa bangga atas kerja keras yang akhirnya berbuah kelulusan.',
      PERNIKAHAN: 'Simbol cinta yang kuat, cocok untuk hadiah pengantin atau hari jadi.',
      default: 'Simbol cinta, keberanian, dan penghargaan yang tulus.',
    },
  },
  mawarPink: {
    name: 'Mawar Pink',
    keyword: 'mawar pink',
    definition: 'Mawar berwarna merah muda lembut dengan kesan manis dan hangat.',
    meaning: {
      ULANG_TAHUN: 'Mengungkapkan kasih sayang dan terima kasih, pas untuk ulang tahun ibu, sahabat, atau pasangan.',
      default: 'Lambang kasih sayang, kelembutan, dan rasa terima kasih.',
    },
  },
  lili: {
    name: 'Lili Casablanca',
    keyword: 'casablanca',
    definition: 'Lili putih berkelopak besar dengan aroma harum yang khas.',
    meaning: {
      SIDANG: 'Warna putihnya memberi kesan tenang dan bersih, cocok sebagai doa agar sidang berjalan lancar.',
      DUKA: 'Melambangkan kesucian dan ketulusan doa bagi yang telah berpulang.',
      default: 'Lambang ketulusan, kemurnian, dan harapan baik.',
    },
  },
  krisan: {
    name: 'Krisan Putih',
    keyword: 'krisan',
    definition: 'Bunga berkelopak kecil yang rapat, tahan lama, dan sering dipakai pada rangkaian besar.',
    meaning: {
      DUKA: 'Bunga penghormatan yang umum dipakai untuk menyampaikan belasungkawa.',
      GRAND_OPENING: 'Tahan lama sehingga papan ucapan tetap segar selama acara berlangsung.',
      default: 'Melambangkan kesetiaan dan penghormatan.',
    },
  },
  matahari: {
    name: 'Bunga Matahari',
    keyword: 'matahari',
    definition: 'Bunga besar berwarna kuning cerah yang selalu menghadap cahaya.',
    meaning: {
      WISUDA: 'Melambangkan semangat dan masa depan yang cerah setelah lulus.',
      GRAND_OPENING: 'Warna cerahnya membawa doa keberuntungan dan kesuksesan untuk usaha baru.',
      default: 'Simbol keceriaan, semangat, dan optimisme.',
    },
  },
  gardenRose: {
    name: 'Garden Rose',
    keyword: 'garden rose',
    definition: 'Mawar berkelopak sangat banyak dan bertumpuk, tampil lembut dan mewah.',
    meaning: {
      PERNIKAHAN: 'Kesan romantis dan elegan, banyak dipilih untuk lamaran dan dekorasi akad.',
      default: 'Lambang cinta yang matang dan keanggunan.',
    },
  },
  babyBreath: {
    name: 'Baby Breath',
    keyword: 'baby breath',
    definition: 'Bunga putih mungil yang menjadi pengisi agar rangkaian terlihat penuh dan lembut.',
    meaning: {
      PERNIKAHAN: 'Melambangkan cinta yang abadi dan ketulusan.',
      default: 'Simbol ketulusan dan kebahagiaan yang sederhana.',
    },
  },
}

export const OCCASION_FLOWERS: Record<Occasion, string[]> = {
  WISUDA: ['mawarMerah', 'matahari', 'lili'],
  SIDANG: ['lili', 'mawarPink', 'matahari'],
  PERNIKAHAN: ['gardenRose', 'mawarMerah', 'babyBreath'],
  ULANG_TAHUN: ['mawarPink', 'lili', 'gardenRose'],
  DUKA: ['lili', 'krisan', 'babyBreath'],
  GRAND_OPENING: ['matahari', 'krisan', 'mawarMerah'],
  UMUM: ['mawarMerah', 'lili', 'mawarPink'],
}

export const OCCASION_KEYWORDS: [Occasion, RegExp][] = [
  ['WISUDA', /wisuda|lulus|kelulusan|toga|sarjana/],
  ['SIDANG', /sidang|skripsi|tesis|seminar|ujian/],
  ['PERNIKAHAN', /nikah|pernikahan|pengantin|akad|resepsi|lamaran|tunangan|anniversary|hari jadi/],
  ['ULANG_TAHUN', /ulang tahun|ultah|birthday|ulta/],
  ['DUKA', /duka|meninggal|wafat|belasungkawa|takziah|pemakaman|berpulang/],
  ['GRAND_OPENING', /grand opening|pembukaan|peresmian|buka toko|usaha baru|launching|kantor baru/],
]

export const TOPIC_KEYWORDS =
  /bunga|buket|bouquet|mawar|rose|lili|lily|krisan|matahari|anggrek|tulip|rangkai|papan|standing|dekorasi|hadiah|kado|acara|ucapan|florist|pacar|ibu|mama|ayah|sahabat|teman|dosen|guru|kekasih|istri|suami|wisuda|sidang|nikah|ulang tahun|ultah|duka|opening|pembukaan|lamaran|anniversary|valentine|syam/

export const OCCASION_INTRO: Record<Occasion, string> = {
  WISUDA: 'Selamat untuk wisudanya! Berikut bunga yang biasa kami sarankan untuk merayakan kelulusan.',
  SIDANG: 'Semoga sidangnya lancar! Berikut pilihan bunga yang manis dan tidak berlebihan untuk hari sidang.',
  PERNIKAHAN: 'Untuk momen pernikahan atau lamaran, berikut bunga yang memberi kesan romantis dan elegan.',
  ULANG_TAHUN: 'Untuk ulang tahun orang tersayang, berikut bunga yang hangat dan penuh makna.',
  DUKA: 'Turut berduka cita. Berikut bunga yang pantas untuk menyampaikan belasungkawa dengan hormat.',
  GRAND_OPENING: 'Selamat untuk usaha barunya! Berikut bunga yang membawa doa kesuksesan dan keberuntungan.',
  UMUM: 'Berikut bunga favorit pelanggan kami yang cocok untuk berbagai momen.',
}
