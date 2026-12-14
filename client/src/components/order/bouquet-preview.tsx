// Pratinjau ilustrasi rangkaian custom: bunga & warna terpilih disusun di atas wadah sesuai jenis rangkaian.
import type { CustomKind, CustomSize } from '@/lib/types'
import { FlowerHead, type FlowerKind } from './flowers'

// Posisi kepala bunga (x, y, ukuran, rotasi)
const DOME: [number, number, number, number][] = [
  [150, 92, 54, -4],
  [104, 112, 50, -14],
  [196, 112, 50, 12],
  [128, 146, 52, 6],
  [174, 146, 52, -8],
  [78, 150, 46, -22],
  [222, 150, 46, 20],
  [150, 176, 48, 2],
  [104, 182, 44, -10],
  [196, 182, 44, 12],
]

const SIZE_SCALE: Record<CustomSize, number> = { KECIL: 0.86, SEDANG: 1, BESAR: 1.08 }
const SIZE_COUNT: Record<CustomSize, number> = { KECIL: 5, SEDANG: 8, BESAR: 10 }

export function BouquetPreview({
  kinds,
  colors,
  heads: pairs,
  kind = 'BUKET',
  size = 'SEDANG',
}: {
  kinds: FlowerKind[]
  /** Hex berurutan, warna utama lebih dulu */
  colors: string[]
  /** Buket bunga: bunga + warnanya sendiri; jumlah tangkai menentukan porsi di pratinjau (menggantikan kinds & colors) */
  heads?: { kind: FlowerKind; color: string; quantity: number }[]
  kind?: CustomKind
  size?: CustomSize
}) {
  const main = kinds.filter((k) => k !== 'babybreath')
  const heads = pairs ? pairs.map((p) => p.kind) : main.length > 0 ? main : kinds
  const filler = !pairs && kinds.includes('babybreath') && main.length > 0
  const slots = DOME.slice(0, SIZE_COUNT[size])
  // Porsi tiap pasangan bunga-warna sebanding jumlah tangkainya, minimal satu kepala bunga
  const weighted = pairs?.flatMap((p) => Array.from({ length: Math.max(1, Math.min(p.quantity, 10)) }, () => p)) ?? []
  const pairAt = (i: number) => {
    const list = pairs ?? []
    if (i < list.length) return list[i]
    return weighted[Math.floor(((i - list.length) * weighted.length) / Math.max(1, slots.length - list.length)) % weighted.length]
  }

  return (
    <svg viewBox="0 0 300 340" role="img" aria-label="Pratinjau ilustrasi rangkaian bunga" className="w-full">
      <g transform={`translate(150 200) scale(${SIZE_SCALE[size]}) translate(-150 -200)`}>
        <g className="origin-bottom animate-sway" style={{ transformBox: 'fill-box' }}>
          {heads.length > 0 &&
            [-62, -38, -14, 14, 38, 62].map((r) => (
              <path
                key={r}
                d="M150 205c-10-30-6-70 0-92 6 22 10 62 0 92Z"
                fill="#6E8B5E"
                stroke="#4F6B43"
                strokeWidth=".8"
                transform={`rotate(${r} 150 205)`}
                opacity=".9"
              />
            ))}

          {heads.length === 0 ? (
            <g opacity=".45">
              {slots.map(([x, y, s], i) => (
                <circle key={i} cx={x} cy={y} r={s / 2.6} fill="none" stroke="#B8903F" strokeDasharray="3 4" />
              ))}
              <text x="150" y="140" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="12" fill="#86621F">
                Pilih bunga untuk melihat
              </text>
              <text x="150" y="156" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="12" fill="#86621F">
                pratinjau rangkaian
              </text>
            </g>
          ) : (
            <g>
              {filler &&
                slots.slice(0, 6).map(([x, y], i) => (
                  <FlowerHead key={`bb-${i}-${kinds.join()}`} kind="babybreath" x={x + (i % 2 ? 24 : -24)} y={y - 8} size={34} delay={i * 30} />
                ))}
              {slots.map(([x, y, s, r], i) => {
                const pair = pairs ? pairAt(i) : undefined
                const flower = pair ? pair.kind : heads[i % heads.length]
                const color = pair ? pair.color : colors.length ? colors[(i + Math.floor(i / heads.length)) % colors.length] : undefined
                return <FlowerHead key={`${i}-${flower}-${color ?? 'base'}`} kind={flower} color={color} x={x} y={y} size={s} rotate={r} delay={i * 45} />
              })}
            </g>
          )}
        </g>

        <Container kind={kind} />
      </g>
    </svg>
  )
}

function Container({ kind }: { kind: CustomKind }) {
  switch (kind) {
    case 'BUNGA_MEJA':
      return (
        <g>
          <path d="M78 200h144l-16 96H94z" fill="#A9784A" stroke="#6B4A2A" strokeWidth="1.2" />
          {[218, 238, 258, 278].map((y) => (
            <path key={y} d={`M${84 + (y - 200) / 6} ${y}h${132 - (y - 200) / 3}`} stroke="#6B4A2A" strokeWidth="1" />
          ))}
          {[100, 125, 150, 175, 200].map((x) => (
            <path key={x} d={`M${x} 200l${(150 - x) / 8} 96`} stroke="#6B4A2A" strokeWidth=".8" opacity=".6" />
          ))}
          <path d="M78 200h144" stroke="#6B4A2A" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'PAPAN':
      return (
        <g>
          <rect x="60" y="196" width="180" height="98" rx="6" fill="#FFFAF3" stroke="#B8903F" strokeWidth="2" />
          <text x="150" y="238" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="20" fontWeight="600" fill="#5C2D35">
            Selamat & Sukses
          </text>
          <text x="150" y="262" textAnchor="middle" fontFamily="Manrope, sans-serif" fontSize="10" fill="#6E5550">
            ucapan Anda di sini
          </text>
          <path d="M84 294v34M216 294v34" stroke="#6B4A2A" strokeWidth="4" strokeLinecap="round" />
        </g>
      )
    case 'STANDING':
      return (
        <g stroke="#6B4A2A" strokeWidth="3" strokeLinecap="round">
          <path d="M150 210v110M150 260l-40 66M150 260l40 66" />
          <path d="M120 214h60" stroke="#5C2D35" strokeWidth="8" />
        </g>
      )
    default:
      return (
        <g>
          <path d="M86 196h128l-46 128h-36z" fill="#F5E5C6" stroke="#B8903F" strokeWidth="1.2" />
          <path d="M86 196l64 128M214 196l-64 128" stroke="#E9D3AE" strokeWidth="1" />
          <path d="M136 262c-14-10-22-4-14 6 6 6 14 0 14-6Zm28 0c14-10 22-4 14 6-6 6-14 0-14-6Z" fill="#5C2D35" />
          <path d="M146 264l-8 24M154 264l8 24" stroke="#5C2D35" strokeWidth="3" strokeLinecap="round" />
          <circle cx="150" cy="262" r="5" fill="#74404A" />
        </g>
      )
  }
}
