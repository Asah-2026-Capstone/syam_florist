// Ilustrasi bunga untuk pesanan custom. Warna kelopak bisa diganti; batang & daun tetap hijau.
// Daftar bunga yang bisa dipilih ada di database (GET /api/custom/options); di sini hanya gambarnya.

export type FlowerKind = 'mawar' | 'lili' | 'tulip' | 'matahari' | 'krisan' | 'anggrek' | 'babybreath' | 'hortensia' | 'daun'

export interface FlowerOption {
  kind: FlowerKind
  name: string
  note: string
  /** Warna bawaan bila pelanggan belum memilih warna */
  base: string
  /** false = warnanya khas (misalnya bunga matahari selalu kuning) */
  tintable: boolean
}

export const FLOWERS: FlowerOption[] = [
  { kind: 'mawar', name: 'Mawar', note: 'Cinta & apresiasi', base: '#B3263A', tintable: true },
  { kind: 'lili', name: 'Lily', note: 'Ketulusan', base: '#FFFDF8', tintable: true },
  { kind: 'tulip', name: 'Tulip', note: 'Kebahagiaan', base: '#E58FA4', tintable: true },
  { kind: 'matahari', name: 'Matahari', note: 'Semangat', base: '#F2C744', tintable: false },
  { kind: 'krisan', name: 'Krisan', note: 'Doa & harapan', base: '#FFFDF8', tintable: true },
  { kind: 'anggrek', name: 'Anggrek', note: 'Keanggunan', base: '#8B5FA8', tintable: true },
  { kind: 'babybreath', name: "Baby's breath", note: 'Pemanis buket', base: '#FFFDF8', tintable: false },
  { kind: 'hortensia', name: 'Hortensia', note: 'Rasa syukur', base: '#7F9BD6', tintable: true },
  // Daun pelengkap (ruskus, sridago): selalu hijau
  { kind: 'daun', name: 'Daun', note: 'Daun pelengkap', base: '#6E8B5E', tintable: false },
]

/**
 * Kunci ilustrasi dari database (Flower.illustrationKey) ke gambar SVG di sini.
 * Bunga baru tanpa ilustrasi memakai krisan sebagai bentuk bunga umum.
 */
export function toFlowerKind(key: string | null | undefined): FlowerKind {
  return FLOWERS.some((f) => f.kind === key) ? (key as FlowerKind) : 'krisan'
}

const LINE = 'rgba(59,30,36,.45)'
const LEAF = '#6E8B5E'
const LEAF_DARK = '#4F6B43'

function Stem({ top = 30 }: { top?: number }) {
  return (
    <g>
      <path d={`M32 62V${top}`} stroke={LEAF_DARK} strokeWidth="2" strokeLinecap="round" />
      <path d="M32 50c-6-1-11-5-12-11 6 0 11 4 12 11Z" fill={LEAF} stroke={LEAF_DARK} strokeWidth=".8" />
      <path d="M32 44c6-1 10-4 11-10-6 0-10 4-11 10Z" fill={LEAF} stroke={LEAF_DARK} strokeWidth=".8" />
    </g>
  )
}

function Head({ kind, color }: { kind: FlowerKind; color: string }) {
  switch (kind) {
    case 'mawar':
      return (
        <g stroke={LINE} strokeWidth=".9" strokeLinejoin="round">
          <path d="M17 25c0-9 7-15 15-15s15 6 15 15c0 8-7 13-15 13s-15-5-15-13Z" fill={color} />
          <path d="M19 28c3 5 8 7 13 7s10-2 13-7" fill="none" />
          <path d="M23 21c2-5 6-7 10-6 5 1 7 5 5 9-2 3-6 4-9 2" fill="none" />
          <path d="M28 20c2-2 5-2 6 0s0 4-2 4" fill="none" />
          <path d="M17 25c4 2 6 6 6 10M47 25c-4 2-6 6-6 10" fill="none" />
        </g>
      )
    case 'lili':
      return (
        <g stroke={LINE} strokeWidth=".9" strokeLinejoin="round">
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <path key={r} d="M32 24c-4-6-4-15 0-21 4 6 4 15 0 21Z" fill={color} transform={`rotate(${r} 32 24)`} />
          ))}
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <path key={`v${r}`} d="M32 22v-12" stroke="rgba(142,68,82,.35)" fill="none" transform={`rotate(${r} 32 24)`} />
          ))}
          {[-30, 0, 30].map((r) => (
            <g key={`s${r}`} transform={`rotate(${r} 32 24)`}>
              <path d="M32 24v-9" stroke="#86621F" />
              <circle cx="32" cy="14" r="1.6" fill="#A0522D" stroke="none" />
            </g>
          ))}
        </g>
      )
    case 'tulip':
      return (
        <g stroke={LINE} strokeWidth=".9" strokeLinejoin="round">
          <path d="M21 14c0 13 4 22 11 22s11-9 11-22l-6 6-5-10-5 10-6-6Z" fill={color} />
          <path d="M32 10c-3 7-4 16 0 26M32 10c3 7 4 16 0 26" fill="none" />
        </g>
      )
    case 'matahari':
      return (
        <g stroke={LINE} strokeWidth=".7" strokeLinejoin="round">
          {Array.from({ length: 16 }).map((_, i) => (
            <path key={i} d="M32 23c-2.6-4-2.6-11 0-15 2.6 4 2.6 11 0 15Z" fill={color} transform={`rotate(${i * 22.5} 32 23)`} />
          ))}
          <circle cx="32" cy="23" r="7.5" fill="#6B3E1F" />
          <circle cx="32" cy="23" r="4.5" fill="#4A2A14" stroke="none" />
        </g>
      )
    case 'krisan':
      return (
        <g stroke={LINE} strokeWidth=".6" strokeLinejoin="round">
          {Array.from({ length: 20 }).map((_, i) => (
            <path key={i} d="M32 23c-1.8-4-1.8-11 0-14 1.8 3 1.8 10 0 14Z" fill={color} transform={`rotate(${i * 18} 32 23)`} />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={`i${i}`} d="M32 23c-1.2-2.5-1.2-6 0-8 1.2 2 1.2 5.5 0 8Z" fill={color} transform={`rotate(${i * 30 + 15} 32 23)`} />
          ))}
          <circle cx="32" cy="23" r="3" fill="#D9A93A" />
        </g>
      )
    case 'anggrek':
      return (
        <g stroke={LINE} strokeWidth=".9" strokeLinejoin="round">
          <path d="M32 22c-2-6-1-12 0-15 1 3 2 9 0 15Z" fill={color} />
          <path d="M32 24c-5 4-11 6-14 5 2-3 8-6 14-5ZM32 24c5 4 11 6 14 5-2-3-8-6-14-5Z" fill={color} />
          <path d="M31 23c-6-4-12-11-12-15 5 0 11 6 13 14ZM33 23c6-4 12-11 12-15-5 0-11 6-13 14Z" fill={color} />
          <path d="M28 26c1 6 7 7 8 0-2-2-6-2-8 0Z" fill="#8E4452" />
          <circle cx="32" cy="23.5" r="1.6" fill="#F3DFAA" />
        </g>
      )
    case 'babybreath':
      return (
        <g>
          <path d="M32 34c-3-6-9-9-14-12M32 34c0-8-2-14-6-20M32 34c2-8 6-14 11-17M32 34c4-4 9-6 14-6" stroke={LEAF_DARK} strokeWidth="1" fill="none" />
          {[
            [18, 22], [16, 18], [21, 17], [26, 14], [23, 11], [29, 10], [43, 17], [40, 13], [46, 13], [46, 28], [49, 24], [44, 24], [30, 15], [36, 12], [20, 26],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.4 : 1.9} fill={color} stroke={LINE} strokeWidth=".5" />
          ))}
        </g>
      )
    case 'hortensia':
      return (
        <g stroke={LINE} strokeWidth=".5" strokeLinejoin="round">
          <path d="M16 26c0-10 7-16 16-16s16 6 16 16c0 7-7 11-16 11s-16-4-16-11Z" fill={color} opacity=".55" />
          {[
            [22, 22], [28, 17], [35, 16], [41, 21], [26, 28], [32, 24], [39, 28], [20, 30], [44, 29], [33, 32],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 90, 180, 270].map((r) => (
                <path key={r} d="M0 0c-1.6-1.6-1.6-4 0-4.6 1.6.6 1.6 3 0 4.6Z" fill={color} transform={`rotate(${r + i * 12})`} />
              ))}
              <circle r=".7" fill="#F3DFAA" stroke="none" />
            </g>
          ))}
        </g>
      )
    case 'daun':
      return (
        <g stroke={LEAF_DARK} strokeWidth=".8" strokeLinejoin="round">
          <path d="M32 36c0-9-1-18 0-26" fill="none" />
          {[
            [-1, 30], [1, 26], [-1, 22], [1, 18], [-1, 14],
          ].map(([side, y], i) => (
            <path
              key={i}
              d={side < 0 ? `M32 ${y}c-4-1-9-4-10-9 5 0 9 4 10 9Z` : `M32 ${y}c4-1 9-4 10-9-5 0-9 4-10 9Z`}
              fill={i % 2 === 0 ? color : LEAF}
            />
          ))}
          <path d="M32 10c-2-2-2-5 0-7 2 2 2 5 0 7Z" fill={color} />
        </g>
      )
  }
}

/** Satu tangkai bunga lengkap (64×64) */
export function FlowerArt({ kind, color, className, withStem = true }: { kind: FlowerKind; color?: string; className?: string; withStem?: boolean }) {
  const option = FLOWERS.find((f) => f.kind === kind)!
  const fill = option.tintable && color ? color : option.base
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      {withStem && <Stem top={34} />}
      <Head kind={kind} color={fill} />
    </svg>
  )
}

/** Kepala bunga saja, untuk disusun di pratinjau buket */
export function FlowerHead({ kind, color, x, y, size, rotate = 0, delay = 0 }: { kind: FlowerKind; color?: string; x: number; y: number; size: number; rotate?: number; delay?: number }) {
  const option = FLOWERS.find((f) => f.kind === kind)!
  const fill = option.tintable && color ? color : option.base
  const scale = size / 40
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <g className="animate-bloom" style={{ transformOrigin: 'center', transformBox: 'fill-box', animationDelay: `${delay}ms` }}>
        <g transform="translate(-32 -23)">
          <Head kind={kind} color={fill} />
        </g>
      </g>
    </g>
  )
}
