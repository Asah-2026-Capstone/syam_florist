// Perancang pesanan custom: pelanggan memilih kategori, bunga, warna, dan bentuk secara visual,
// lalu melihat pratinjau buket yang ikut berubah. Hasilnya disimpan sebagai teks di kolom pesanan custom.
import * as React from 'react'
import { Check, Sparkles } from 'lucide-react'
import { ProductImage } from '@/components/product/product-image'
import { Input } from '@/components/ui/input'
import { CATEGORY_MEDIA } from '@/lib/category-media'
import { CATEGORY_LABEL } from '@/lib/labels'
import { CATEGORIES, type Category } from '@/lib/types'
import { cn } from '@/lib/utils'
import { COLORS, FLOWERS, FlowerArt, FlowerHead, type FlowerKind } from './flowers'

const MAX_COLORS = 3
const FIELD_MAX = 100

type Wrap = 'bulat' | 'panjang' | 'box' | 'keranjang'
const WRAPS: { value: Wrap; label: string }[] = [
  { value: 'bulat', label: 'Buket bulat' },
  { value: 'panjang', label: 'Buket memanjang' },
  { value: 'box', label: 'Bunga dalam box' },
  { value: 'keranjang', label: 'Keranjang' },
]
type Size = 'Kecil' | 'Sedang' | 'Besar'
const SIZES: { value: Size; hint: string }[] = [
  { value: 'Kecil', hint: '± 5 tangkai' },
  { value: 'Sedang', hint: '± 10 tangkai' },
  { value: 'Besar', hint: '± 20 tangkai' },
]
// Kategori yang bentuknya sudah tetap (bukan buket genggam)
const FIXED_FORM: Partial<Record<Category, string>> = {
  KARANGAN_PAPAN: 'Papan ucapan',
  STANDING_FLOWER: 'Standing flower',
  DEKORASI_ACARA: 'Dekorasi',
}

function splitList(value: string) {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export interface CustomDesignerProps {
  category: Category | undefined
  flowers: string
  colors: string
  shape: string
  onCategory: (value: Category) => void
  onFlowers: (value: string) => void
  onColors: (value: string) => void
  onShape: (value: string) => void
  errors: { category?: string; flowers?: string; colors?: string; shape?: string }
}

export function CustomDesigner(props: CustomDesignerProps) {
  const { category, errors } = props

  // Pilihan awal dibaca dari isian form, sehingga tetap utuh saat pelanggan berpindah jenis pesanan
  const [kinds, setKinds] = React.useState<FlowerKind[]>(() =>
    FLOWERS.filter((f) => splitList(props.flowers).includes(f.name)).map((f) => f.kind),
  )
  const [extra, setExtra] = React.useState(() => splitList(props.flowers).filter((n) => !FLOWERS.some((f) => f.name === n)).join(', '))
  const [colorNames, setColorNames] = React.useState<string[]>(() => COLORS.filter((c) => splitList(props.colors).includes(c.name)).map((c) => c.name))
  const [wrap, setWrap] = React.useState<Wrap>(() => WRAPS.find((w) => props.shape.startsWith(w.label))?.value ?? 'bulat')
  const [size, setSize] = React.useState<Size>(() => SIZES.find((s) => props.shape.includes(s.value.toLowerCase()))?.value ?? 'Sedang')

  const fixedForm = category ? FIXED_FORM[category] : undefined

  const emitFlowers = (nextKinds: FlowerKind[], nextExtra: string) =>
    props.onFlowers([...FLOWERS.filter((f) => nextKinds.includes(f.kind)).map((f) => f.name), ...splitList(nextExtra)].join(', '))

  const emitShape = (nextWrap: Wrap, nextSize: Size, form = fixedForm) =>
    props.onShape(`${form ?? WRAPS.find((w) => w.value === nextWrap)!.label}, ukuran ${nextSize.toLowerCase()}`)

  // Bentuk ikut tercatat sejak awal dan menyesuaikan saat kategori berganti
  const { onShape } = props
  React.useEffect(() => {
    if (category) onShape(`${fixedForm ?? WRAPS.find((w) => w.value === wrap)!.label}, ukuran ${size.toLowerCase()}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category])

  const toggleKind = (kind: FlowerKind) => {
    const next = kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind]
    setKinds(next)
    emitFlowers(next, extra)
  }

  const toggleColor = (name: string) => {
    let next = colorNames.includes(name) ? colorNames.filter((c) => c !== name) : [...colorNames, name]
    if (next.length > MAX_COLORS) next = next.slice(1)
    setColorNames(next)
    props.onColors(next.join(', '))
  }

  const flowerText = [...FLOWERS.filter((f) => kinds.includes(f.kind)).map((f) => f.name), ...splitList(extra)].join(', ')
  const extraRoom = Math.max(0, FIELD_MAX - FLOWERS.filter((f) => kinds.includes(f.kind)).reduce((n, f) => n + f.name.length + 2, 0))

  return (
    <div className="flex flex-col gap-8">
      {/* 1. Kategori */}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-display text-headline-sm text-primary">Mau dirangkai sebagai apa?</legend>
        <div role="radiogroup" aria-label="Kategori dasar" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CATEGORIES.map((c, i) => {
            const active = category === c
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={active}
                id={i === 0 ? 'customBaseCategory' : undefined}
                aria-invalid={i === 0 && !!errors.category ? true : undefined}
                onClick={() => props.onCategory(c)}
                className={cn(
                  'group flex flex-col gap-2 rounded-[1.25rem] p-1.5 text-left transition-[background-color,box-shadow] duration-200',
                  active ? 'bg-surface-container-lowest shadow-selected' : 'hover:bg-surface-container-lowest/80',
                )}
              >
                <span className="relative block overflow-hidden rounded-arch">
                  <ProductImage
                    src={CATEGORY_MEDIA[c].image}
                    alt=""
                    width={320}
                    sizes="(min-width: 640px) 200px, 45vw"
                    className="aspect-square"
                    imgClassName={cn('transition-transform duration-700 ease-standard', active ? 'scale-105' : 'group-hover:scale-105')}
                  />
                  <span
                    className={cn(
                      'absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-secondary text-on-secondary transition-all duration-300 ease-spring',
                      active ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
                    )}
                    aria-hidden="true"
                  >
                    <Check className="size-4" />
                  </span>
                </span>
                <span className="px-1.5 pb-1">
                  <span className="block font-display text-[20px] font-semibold leading-tight text-primary">{CATEGORY_LABEL[c]}</span>
                  <span className="block text-body-sm text-on-surface-variant">{CATEGORY_MEDIA[c].caption}</span>
                </span>
              </button>
            )
          })}
        </div>
        {errors.category && (
          <p className="text-body-sm text-error" role="alert">
            {errors.category}
          </p>
        )}
      </fieldset>

      <div className="grid gap-8 md:grid-cols-[1fr_300px] md:items-start">
        <div className="flex flex-col gap-8">
          {/* 2. Bunga */}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-display text-headline-sm text-primary">Pilih bunganya</legend>
            <p className="-mt-1 text-body-sm text-on-surface-variant">Boleh lebih dari satu. Ketuk lagi untuk membatalkan.</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {FLOWERS.map((f, i) => {
                const active = kinds.includes(f.kind)
                const tint = COLORS.find((c) => c.name === colorNames[0])?.hex
                return (
                  <button
                    key={f.kind}
                    type="button"
                    aria-pressed={active}
                    id={i === 0 ? 'customFlowerType' : undefined}
                    aria-invalid={i === 0 && !!errors.flowers ? true : undefined}
                    onClick={() => toggleKind(f.kind)}
                    className={cn(
                      'group relative flex flex-col items-center gap-1 rounded-2xl border px-2 pb-3 pt-2 text-center transition-[background-color,border-color,box-shadow] duration-200 active:animate-pop',
                      active ? 'border-transparent bg-surface-container-lowest shadow-selected' : 'border-outline-variant bg-surface-container-lowest/60 hover:border-gold',
                    )}
                  >
                    <FlowerArt
                      kind={f.kind}
                      color={tint}
                      className={cn('size-16 transition-transform duration-500 ease-spring', active ? '-translate-y-0.5 scale-110' : 'group-hover:-rotate-6')}
                    />
                    <span className="text-label-lg text-on-surface">{f.name}</span>
                    <span className="text-[12px] leading-4 text-on-surface-variant">{f.note}</span>
                    {active && (
                      <span className="absolute right-2 top-2 flex size-5 animate-bloom items-center justify-center rounded-full bg-secondary text-on-secondary" aria-hidden="true">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-label-lg">
                Bunga lain <span className="font-normal text-on-surface-variant">(opsional)</span>
              </span>
              <Input
                value={extra}
                maxLength={extraRoom}
                onChange={(e) => {
                  setExtra(e.target.value)
                  emitFlowers(kinds, e.target.value)
                }}
                placeholder="Contoh: eucalyptus, gerbera"
              />
            </label>
            {errors.flowers && (
              <p className="text-body-sm text-error" role="alert">
                {errors.flowers}
              </p>
            )}
          </fieldset>

          {/* 3. Warna */}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-display text-headline-sm text-primary">Warna yang diinginkan</legend>
            <p className="-mt-1 text-body-sm text-on-surface-variant">Pilih sampai {MAX_COLORS} warna. Warna pertama menjadi warna utama.</p>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c, i) => {
                const order = colorNames.indexOf(c.name)
                const active = order >= 0
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={active}
                    id={i === 0 ? 'customColor' : undefined}
                    aria-invalid={i === 0 && !!errors.colors ? true : undefined}
                    onClick={() => toggleColor(c.name)}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-4 text-label-lg transition-[background-color,border-color,box-shadow] duration-200',
                      active ? 'border-transparent bg-surface-container-lowest shadow-selected' : 'border-outline-variant bg-surface-container-lowest/60 hover:border-gold',
                    )}
                  >
                    <span
                      className={cn('relative flex size-8 items-center justify-center rounded-full border border-on-surface/15 transition-transform duration-300 ease-spring', active && 'scale-110')}
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    >
                      {active && <span className="text-[11px] font-bold text-on-surface mix-blend-luminosity">{order + 1}</span>}
                    </span>
                    {c.name}
                  </button>
                )
              })}
            </div>
            {errors.colors && (
              <p className="text-body-sm text-error" role="alert">
                {errors.colors}
              </p>
            )}
          </fieldset>

          {/* 4. Bentuk & ukuran */}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-display text-headline-sm text-primary">Bentuk & ukuran</legend>
            {fixedForm ? (
              <p className="-mt-1 text-body-sm text-on-surface-variant">Bentuk {fixedForm.toLowerCase()} sudah mengikuti kategori. Pilih ukurannya saja.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {WRAPS.map((w) => {
                  const active = wrap === w.value
                  return (
                    <button
                      key={w.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setWrap(w.value)
                        emitShape(w.value, size)
                      }}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-label-md transition-[background-color,border-color,box-shadow] duration-200',
                        active ? 'border-transparent bg-surface-container-lowest text-primary shadow-selected' : 'border-outline-variant bg-surface-container-lowest/60 text-on-surface-variant hover:border-gold',
                      )}
                    >
                      <WrapIcon wrap={w.value} className="h-12 w-12" />
                      {w.label}
                    </button>
                  )
                })}
              </div>
            )}
            <div role="radiogroup" aria-label="Ukuran" className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-container p-1">
              {SIZES.map((s) => {
                const active = size === s.value
                return (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setSize(s.value)
                      emitShape(wrap, s.value)
                    }}
                    className={cn(
                      'flex min-h-12 flex-col items-center justify-center rounded-xl px-2 py-1.5 transition-[background-color,box-shadow,color] duration-200',
                      active ? 'bg-surface-container-lowest text-primary shadow-card' : 'text-on-surface-variant hover:text-primary',
                    )}
                  >
                    <span className="text-label-lg">{s.value}</span>
                    <span className="text-[12px] leading-4">{s.hint}</span>
                  </button>
                )
              })}
            </div>
            {errors.shape && <p className="text-body-sm text-error">{errors.shape}</p>}
          </fieldset>
        </div>

        {/* Pratinjau */}
        <figure className="flex flex-col gap-3 md:sticky md:top-28">
          <div className="relative overflow-hidden rounded-arch border border-gold/40 bg-gradient-to-b from-gold-pale to-surface-container-lowest p-3">
            <BouquetPreview
              kinds={kinds}
              colors={colorNames.map((n) => COLORS.find((c) => c.name === n)!.hex)}
              form={category ? (FIXED_FORM[category] ? (category as 'KARANGAN_PAPAN' | 'STANDING_FLOWER' | 'DEKORASI_ACARA') : wrap) : wrap}
              size={size}
            />
          </div>
          <figcaption className="flex flex-col gap-1 px-1 text-body-sm text-on-surface-variant">
            <span className="flex items-center gap-1.5 font-display text-[19px] italic text-gold-deep">
              <Sparkles className="size-4" aria-hidden="true" />
              Pratinjau rangkaian
            </span>
            <span>
              {flowerText || 'Belum ada bunga dipilih'}
              {colorNames.length > 0 && ` · ${colorNames.join(', ').toLowerCase()}`}
            </span>
            <span className="text-[12px]">Ilustrasi hanya gambaran. Florist kami akan menyesuaikan dengan bunga segar yang tersedia.</span>
          </figcaption>
        </figure>
      </div>
    </div>
  )
}

function WrapIcon({ wrap, className }: { wrap: Wrap; className?: string }) {
  const stroke = { stroke: 'currentColor', strokeWidth: 1.4, fill: 'none', strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      {wrap === 'bulat' && (
        <>
          <circle cx="24" cy="17" r="11" {...stroke} />
          <path d="M14 22l8 20h4l8-20" {...stroke} />
          <path d="M20 32c2 2 6 2 8 0" {...stroke} />
        </>
      )}
      {wrap === 'panjang' && (
        <>
          <ellipse cx="24" cy="15" rx="8" ry="11" {...stroke} />
          <path d="M16 18l7 26h2l7-26" {...stroke} />
        </>
      )}
      {wrap === 'box' && (
        <>
          <path d="M12 22h24v20H12z" {...stroke} />
          <path d="M10 18h28v4H10z" {...stroke} />
          <circle cx="18" cy="13" r="5" {...stroke} />
          <circle cx="30" cy="13" r="5" {...stroke} />
          <circle cx="24" cy="10" r="5" {...stroke} />
        </>
      )}
      {wrap === 'keranjang' && (
        <>
          <path d="M10 26h28l-4 16H14z" {...stroke} />
          <path d="M14 26c0-14 20-14 20 0" {...stroke} />
          <path d="M16 32h16M17 37h14" {...stroke} />
          <circle cx="20" cy="20" r="4" {...stroke} />
          <circle cx="29" cy="19" r="4" {...stroke} />
        </>
      )}
    </svg>
  )
}

// Posisi kepala bunga pada pratinjau (x, y, ukuran, rotasi)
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

type PreviewForm = Wrap | 'KARANGAN_PAPAN' | 'STANDING_FLOWER' | 'DEKORASI_ACARA'

function BouquetPreview({ kinds, colors, form, size }: { kinds: FlowerKind[]; colors: string[]; form: PreviewForm; size: Size }) {
  const scale = size === 'Kecil' ? 0.86 : size === 'Besar' ? 1.08 : 1
  const count = size === 'Kecil' ? 5 : size === 'Besar' ? 10 : 8
  const main = kinds.filter((k) => k !== 'babybreath')
  const heads = main.length > 0 ? main : kinds
  const filler = kinds.includes('babybreath') && main.length > 0
  const slots = DOME.slice(0, count)
  const tall = form === 'panjang'

  return (
    <svg viewBox="0 0 300 340" role="img" aria-label="Pratinjau ilustrasi rangkaian bunga" className="w-full">
      <g transform={`translate(150 200) scale(${scale}) translate(-150 -200)`}>
        <g className="origin-bottom animate-sway" style={{ transformBox: 'fill-box' }}>
          {/* Daun di belakang */}
          {heads.length > 0 &&
            [-62, -38, -14, 14, 38, 62].map((r) => (
              <path
                key={r}
                d="M150 205c-10-30-6-70 0-92 6 22 10 62 0 92Z"
                fill="#6E8B5E"
                stroke="#4F6B43"
                strokeWidth=".8"
                transform={`rotate(${r} 150 205)${tall ? ' scale(1 1.12)' : ''}`}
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
            <g transform={tall ? 'translate(0 -18) scale(1 1.08)' : undefined}>
              {filler &&
                slots.slice(0, 6).map(([x, y], i) => (
                  <FlowerHead key={`bb-${i}-${kinds.join()}`} kind="babybreath" x={x + (i % 2 ? 24 : -24)} y={y - 8} size={34} delay={i * 30} />
                ))}
              {slots.map(([x, y, s, r], i) => {
                const kind = heads[i % heads.length]
                const color = colors.length ? colors[(i + Math.floor(i / heads.length)) % colors.length] : undefined
                return <FlowerHead key={`${i}-${kind}-${color ?? 'base'}`} kind={kind} color={color} x={x} y={y} size={s} rotate={r} delay={i * 45} />
              })}
            </g>
          )}
        </g>

        <Wrapper form={form} />
      </g>
    </svg>
  )
}

function Wrapper({ form }: { form: PreviewForm }) {
  switch (form) {
    case 'box':
      return (
        <g>
          <rect x="82" y="196" width="136" height="104" rx="8" fill="#5C2D35" />
          <rect x="74" y="188" width="152" height="18" rx="5" fill="#74404A" />
          <rect x="82" y="236" width="136" height="10" fill="#B8903F" />
          <text x="150" y="282" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="16" fontStyle="italic" fill="#F3DFAA">
            Syam Florist
          </text>
        </g>
      )
    case 'keranjang':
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
    case 'KARANGAN_PAPAN':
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
    case 'STANDING_FLOWER':
      return (
        <g stroke="#6B4A2A" strokeWidth="3" strokeLinecap="round">
          <path d="M150 210v110M150 260l-40 66M150 260l40 66" />
          <path d="M120 214h60" stroke="#5C2D35" strokeWidth="8" />
        </g>
      )
    case 'DEKORASI_ACARA':
      return (
        <g>
          <path d="M66 330V200c0-60 168-60 168 0v130" fill="none" stroke="#B8903F" strokeWidth="5" />
          <path d="M66 330h20M214 330h20" stroke="#B8903F" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'panjang':
      return (
        <g>
          <path d="M100 196h100l-38 132h-24z" fill="#F5E5C6" stroke="#B8903F" strokeWidth="1.2" />
          <path d="M100 196l40 132M200 196l-40 132" stroke="#E9D3AE" strokeWidth="1" />
          <path d="M136 268c-14-10-22-4-14 6 6 6 14 0 14-6Zm28 0c14-10 22-4 14 6-6 6-14 0-14-6Z" fill="#5C2D35" />
          <path d="M146 270l-8 24M154 270l8 24" stroke="#5C2D35" strokeWidth="3" strokeLinecap="round" />
          <circle cx="150" cy="268" r="5" fill="#74404A" />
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
