// Saran pesanan custom di rekomendasi AI: bila pertanyaan menyebut nama bunga ("mau buket yang ada lily-nya"),
// bunga itu dicocokkan dengan stok bunga satuan pesanan custom (tabel Flower & Color yang aktif).
// Pencocokan memakai kata kunci, bukan model, sehingga tetap jalan walau layanan AI sedang mati.
import type { AiCustomFlower, AiCustomSuggestion } from '@shared/types'
import { formatRupiah } from '@shared/format'
import { prisma } from '../lib/prisma'

/** Nama lain/ejaan umum per bunga (kunci: nama bunga huruf kecil). Nama bunga sendiri selalu dicocokkan. */
const FLOWER_ALIASES: Record<string, string[]> = {
  lily: ['lili', 'lilly', 'lilies', 'lilium', 'lyly'],
  mawar: ['rose', 'roses'],
  matahari: ['sunflower', 'sunflowers', 'bunga matahari'],
  tulip: ['tulips'],
  aster: ['asters'],
  pikok: ['baby breath', 'babys breath', 'baby s breath', 'babybreath', 'gypsophila'],
  calimero: ['kalimero'],
  'daun ruskus': ['ruskus'],
  'daun sridago': ['sridago'],
}

/** Bunga yang sering ditanyakan tetapi mungkin belum ada di stok custom (dipakai untuk memberi tahu "belum tersedia") */
const KNOWN_FLOWERS: [string, string[]][] = [
  ['Anggrek', ['anggrek', 'orchid', 'orchids']],
  ['Melati', ['melati', 'jasmine']],
  ['Krisan', ['krisan', 'chrysanthemum']],
  ['Peony', ['peony', 'peonies']],
  ['Hydrangea', ['hydrangea', 'hortensia']],
  ['Gerbera', ['gerbera']],
  ['Anyelir', ['anyelir', 'carnation', 'carnations']],
  ['Lavender', ['lavender']],
  ['Daisy', ['daisy', 'daisies']],
  ['Edelweiss', ['edelweiss', 'edelweis']],
  ['Dahlia', ['dahlia']],
  ['Lisianthus', ['lisianthus']],
  ['Sedap Malam', ['sedap malam']],
]

/** Kata warna dalam bahasa Inggris → nama warna di tabel Color (huruf kecil) */
const COLOR_ALIASES: Record<string, string> = {
  pink: 'merah muda',
  white: 'putih',
  red: 'merah',
  yellow: 'kuning',
  purple: 'ungu',
  blue: 'biru',
  green: 'hijau',
}

/** Huruf kecil, selain huruf & angka jadi spasi, diapit spasi agar pencocokan per kata utuh */
function normalize(text: string) {
  return ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `
}

function mentions(text: string, term: string) {
  return text.includes(normalize(term))
}

/** Bunga & warna yang disebut di pertanyaan. null bila pertanyaan tidak menyebut bunga apa pun. */
export async function matchCustomFlowers(question: string): Promise<AiCustomSuggestion | null> {
  const text = normalize(question)
  const [flowers, colors] = await Promise.all([
    prisma.flower.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
    prisma.color.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
  ])
  const colorById = new Map(colors.map((c) => [c.id, c]))

  // Warna yang disebut, urut sesuai posisinya di kalimat. Nama terpanjang dicek dulu ("merah muda" sebelum "merah").
  const colorTerms = [
    ...colors.map((c) => [c.name.toLowerCase(), c.id] as const),
    ...Object.entries(COLOR_ALIASES).flatMap(([alias, name]) => {
      const c = colors.find((x) => x.name.toLowerCase() === name)
      return c ? [[alias, c.id] as const] : []
    }),
  ].sort((a, b) => b[0].length - a[0].length)
  let rest = text
  const mentionedColors: { id: string; at: number }[] = []
  for (const [term, id] of colorTerms) {
    const at = rest.indexOf(normalize(term))
    if (at < 0) continue
    mentionedColors.push({ id, at })
    // Hapus agar "merah" tidak ikut cocok di dalam "merah muda"
    rest = rest.replace(normalize(term), ' '.repeat(normalize(term).length))
  }
  mentionedColors.sort((a, b) => a.at - b.at)

  const matched: AiCustomFlower[] = []
  const unavailable: string[] = []
  const matchedTerms = new Set<string>()
  for (const f of flowers) {
    const terms = [f.name.toLowerCase(), ...(FLOWER_ALIASES[f.name.toLowerCase()] ?? [])]
    const hit = terms.filter((t) => mentions(text, t))
    if (hit.length === 0) continue
    hit.forEach((t) => matchedTerms.add(t))
    const available = f.colorIds.filter((id) => colorById.has(id))
    // Warna pertama yang disebut dan tersedia untuk bunga ini; bila tidak ada, warna pertama bunga itu
    const colorId = mentionedColors.find((c) => available.includes(c.id))?.id ?? available[0]
    const color = colorId ? colorById.get(colorId) : undefined
    if (!color) {
      unavailable.push(f.name)
      continue
    }
    matched.push({
      id: f.id,
      name: f.name,
      meaning: f.meaning,
      illustrationKey: f.illustrationKey,
      pricePerStem: f.pricePerStem,
      color: { id: color.id, name: color.name, hex: color.hex },
    })
  }
  for (const [name, terms] of KNOWN_FLOWERS) {
    // Lewati bila istilahnya ternyata bunga yang tersedia (misalnya admin menambah "Anggrek" ke stok)
    if (terms.some((t) => mentions(text, t) && !matchedTerms.has(t)) && !flowers.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      unavailable.push(name)
    }
  }

  if (matched.length === 0 && unavailable.length === 0) return null
  return { flowers: matched, unavailable, message: suggestionMessage(matched, unavailable, flowers.map((f) => f.name)) }
}

function joinNames(names: string[]) {
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}`
}

function suggestionMessage(matched: AiCustomFlower[], unavailable: string[], allNames: string[]) {
  const parts: string[] = []
  if (matched.length > 0) {
    const list = joinNames(matched.map((f) => `${f.name} (${formatRupiah(f.pricePerStem)}/tangkai)`))
    parts.push(`${list} tersedia sebagai bunga satuan. Anda bisa merangkai buket sendiri lewat pesanan custom: pilih warna dan jumlah tangkainya.`)
  }
  if (unavailable.length > 0) {
    parts.push(`${joinNames(unavailable)} belum tersedia saat ini.`)
    if (matched.length === 0 && allNames.length > 0) parts.push(`Bunga yang tersedia untuk pesanan custom: ${joinNames(allNames)}.`)
  }
  return parts.join(' ')
}
