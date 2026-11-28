// Pemilih produk katalog bergambar untuk form pesanan (pengganti dropdown).
// Ketuk untuk memilih, ketuk lagi untuk membatalkan; jumlah diatur di form setelah panel ditutup.
import * as React from 'react'
import { Check, ChevronUp, Search, SearchX, X } from 'lucide-react'
import { toast } from 'sonner'
import { ProductImage } from '@/components/product/product-image'
import { ChipRow, FilterChip } from '@/components/shared/filter-chip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL } from '@/lib/labels'
import { CATEGORIES, type Category, type Product } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProductPickerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: Product[]
  selectedIds: string[]
  onToggle: (product: Product) => void
  max: number
}

export function ProductPicker({ open, onOpenChange, products, selectedIds, onToggle, max }: ProductPickerProps) {
  const [q, setQ] = React.useState('')
  const [category, setCategory] = React.useState<Category | null>(null)
  const [trayOpen, setTrayOpen] = React.useState(false)

  // Urut sesuai urutan dipilih
  const selected = selectedIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p)

  // Daftar ditutup lagi saat panel ditutup atau semua pilihan dibatalkan
  React.useEffect(() => {
    if (!open || selected.length === 0) setTrayOpen(false)
  }, [open, selected.length])

  // Hanya kategori yang punya produk
  const categories = CATEGORIES.filter((c) => products.some((p) => p.category === c))
  const query = q.trim().toLowerCase()
  const shown = products.filter((p) => (!category || p.category === category) && (!query || p.name.toLowerCase().includes(query)))

  const toggle = (p: Product) => {
    const selected = selectedIds.includes(p.id)
    if (!selected && selectedIds.length >= max) {
      toast.error(`Maksimal ${max} produk berbeda per pesanan`, { description: 'Batalkan salah satu produk untuk memilih yang lain.' })
      return
    }
    onToggle(p)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[90dvh] max-h-[90dvh] gap-0 overflow-hidden p-0 pb-0">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 pb-3 pt-4 sm:px-6">
          <SheetHeader>
            <SheetTitle>Pilih produk katalog</SheetTitle>
            <SheetDescription>Ketuk untuk memilih, ketuk lagi untuk membatalkan. Jumlahnya bisa diatur setelah ini.</SheetDescription>
          </SheetHeader>
          <div className="relative">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama produk" aria-label="Cari produk" icon={<Search aria-hidden="true" />} />
          </div>
          <ChipRow role="group" aria-label="Filter kategori">
            <FilterChip selected={category === null} onClick={() => setCategory(null)}>
              Semua
            </FilterChip>
            {categories.map((c) => (
              <FilterChip key={c} selected={category === c} onClick={() => setCategory(category === c ? null : c)}>
                {CATEGORY_LABEL[c]}
              </FilterChip>
            ))}
          </ChipRow>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-outline-variant bg-surface/60">
          <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
            {shown.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-on-surface-variant">
                <SearchX className="size-10 text-outline" aria-hidden="true" />
                <p className="text-title-md text-on-surface">Produk tidak ditemukan</p>
                <p className="text-body-sm">Coba kata lain atau pilih kategori Semua.</p>
              </div>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Produk katalog">
                {shown.map((p) => {
                  const selected = selectedIds.includes(p.id)
                  const soldOut = !p.isAvailable
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={soldOut}
                        onClick={() => toggle(p)}
                        className={cn(
                          'group flex h-full w-full flex-col overflow-hidden rounded-xl bg-surface-container-lowest text-left shadow-card transition-[box-shadow,transform] duration-200 active:scale-[.98] disabled:cursor-not-allowed',
                          selected ? 'ring-2 ring-primary' : 'hover:shadow-card-hover',
                        )}
                      >
                        <span className="relative block">
                          <ProductImage
                            src={p.imageUrls[0]}
                            alt=""
                            width={320}
                            sizes="(min-width: 1024px) 230px, (min-width: 640px) 30vw, 45vw"
                            className={cn('aspect-[4/5]', soldOut && 'opacity-60 grayscale')}
                          />
                          {selected && (
                            <span className="absolute right-2 top-2 flex size-8 animate-bloom items-center justify-center rounded-full bg-primary text-on-primary shadow-card" aria-hidden="true">
                              <Check className="size-4" />
                            </span>
                          )}
                          {soldOut && (
                            <span className="absolute left-2 top-2 rounded-full bg-error px-2.5 py-1 text-label-md text-white">Habis</span>
                          )}
                        </span>
                        <span className="flex flex-1 flex-col gap-1 p-3">
                          <span className="line-clamp-2 text-label-lg text-on-surface">{p.name}</span>
                          <span className="mt-auto text-label-lg tabular-nums text-secondary">{formatRupiah(p.price)}</span>
                          <span className="sr-only">{soldOut ? 'Habis' : selected ? 'Dipilih' : ''}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="border-t border-outline-variant bg-surface-container-lowest">
          {trayOpen && selected.length > 0 && (
            <div id="selected-tray" className="border-b border-outline-variant">
              <ul className="mx-auto flex max-h-[38dvh] w-full max-w-5xl animate-fade-up flex-col gap-2 overflow-y-auto px-4 py-3 sm:px-6" aria-label="Produk dipilih">
                {selected.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl bg-surface p-2 pr-1">
                    <ProductImage src={p.imageUrls[0]} alt="" width={96} sizes="56px" className="aspect-square w-14 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-label-lg text-on-surface">{p.name}</p>
                      <p className="text-body-sm tabular-nums text-secondary">{formatRupiah(p.price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggle(p)}
                      aria-label={`Batalkan ${p.name}`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            <div className="min-w-0 flex-1" aria-live="polite">
              {selected.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setTrayOpen((o) => !o)}
                  aria-expanded={trayOpen}
                  aria-controls="selected-tray"
                  className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-label-lg text-primary transition-colors hover:bg-primary/5"
                >
                  {selected.length} produk dipilih
                  <ChevronUp className={cn('size-4 transition-transform duration-200', !trayOpen && 'rotate-180')} aria-hidden="true" />
                </button>
              ) : (
                <p className="text-body-sm text-on-surface-variant">Belum ada produk dipilih</p>
              )}
            </div>
            <Button type="button" size="lg" onClick={() => onOpenChange(false)}>
              Selesai
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
