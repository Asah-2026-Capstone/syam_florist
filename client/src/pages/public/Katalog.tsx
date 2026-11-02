import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { ChipRow, FilterChip } from '@/components/shared/filter-chip'
import { PageHeader, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { ProductCard, ProductCardSkeleton } from '@/components/product/product-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { useProducts } from '@/hooks/queries'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { usePageTitle } from '@/hooks/use-page-title'
import { DUMMY_SETTING } from '@/lib/dummy/settings'
import { CATEGORY_LABEL, OCCASION_LABEL } from '@/lib/labels'
import { CATEGORIES, OCCASIONS, type Category } from '@/lib/types'
import { cn } from '@/lib/utils'

function parseEnum<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined
}

function CategoryFilter({ value, onChange }: { value?: Category; onChange: (c?: Category) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
      <FilterChip selected={!value} onClick={() => onChange(undefined)}>
        Semua
      </FilterChip>
      {CATEGORIES.map((c) => (
        <FilterChip key={c} selected={value === c} onClick={() => onChange(value === c ? undefined : c)}>
          {CATEGORY_LABEL[c]}
        </FilterChip>
      ))}
    </div>
  )
}

function AvailabilityToggle({ checked, onChange, id }: { checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-4">
      <Label htmlFor={id} className="cursor-pointer">
        Hanya yang tersedia
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export default function Katalog() {
  usePageTitle('Katalog Buket Bunga Depok')
  const [params, setParams] = useSearchParams()
  const category = parseEnum(params.get('kategori'), CATEGORIES)
  const occasion = parseEnum(params.get('acara'), OCCASIONS)
  const onlyAvailable = params.get('tersedia') === '1'
  const [search, setSearch] = React.useState(params.get('q') ?? '')
  const q = useDebouncedValue(search.trim(), 300)

  const update = React.useCallback(
    (patch: Record<string, string | undefined>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v) next.set(k, v)
            else next.delete(k)
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  React.useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q: q || undefined })
  }, [q, params, update])

  const products = useProducts({ category, occasion, q: q || undefined })
  const items = (products.data ?? []).filter((p) => !onlyAvailable || p.isAvailable)
  const activeCount = [category, occasion, onlyAvailable || undefined, q || undefined].filter(Boolean).length
  const sheetFilterCount = [category, onlyAvailable || undefined].filter(Boolean).length

  const clearAll = () => {
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Katalog Produk"
        title="Buket & rangkaian bunga"
        description="Semua harga dan stok tampil apa adanya. Produk yang sedang habis tetap kami tampilkan agar Anda bisa memesan model serupa lewat pesanan custom."
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Sidebar filter desktop */}
        <aside className="hidden flex-col gap-6 lg:flex" aria-label="Filter produk">
          <div className="flex flex-col gap-3">
            <h2 className="font-display text-headline-sm">Kategori</h2>
            <CategoryFilter value={category} onChange={(c) => update({ kategori: c })} />
          </div>
          <AvailabilityToggle id="tersedia-desktop" checked={onlyAvailable} onChange={(v) => update({ tersedia: v ? '1' : undefined })} />
          <div className="rounded-2xl border border-outline-variant bg-secondary-fixed/40 p-4">
            <p className="font-display text-headline-sm">Tidak menemukan model yang cocok?</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Ajukan pesanan custom dengan foto referensi Anda.</p>
            <Button asChild variant="secondary" className="mt-3 w-full">
              <Link to="/pesan?jenis=custom">Pesan Custom</Link>
            </Button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor="cari-produk" className="sr-only">
                Cari produk
              </label>
              <Input
                id="cari-produk"
                type="search"
                icon={<Search aria-hidden="true" />}
                placeholder="Cari nama atau isi buket, misalnya mawar"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoComplete="off"
              />
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="h-12 lg:hidden" aria-label={`Filter${sheetFilterCount ? `, ${sheetFilterCount} aktif` : ''}`}>
                  <SlidersHorizontal aria-hidden="true" />
                  <span className="hidden sm:inline">Filter</span>
                  {sheetFilterCount > 0 && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-secondary text-label-sm text-on-secondary">
                      {sheetFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom">
                <SheetHeader>
                  <SheetTitle>Filter Produk</SheetTitle>
                  <SheetDescription>Pilih kategori dan ketersediaan.</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  <h3 className="font-body text-label-lg text-on-surface">Kategori</h3>
                  <CategoryFilter value={category} onChange={(c) => update({ kategori: c })} />
                </div>
                <AvailabilityToggle id="tersedia-mobile" checked={onlyAvailable} onChange={(v) => update({ tersedia: v ? '1' : undefined })} />
                <Button variant="ghost" onClick={() => update({ kategori: undefined, tersedia: undefined })}>
                  Hapus filter
                </Button>
              </SheetContent>
            </Sheet>
          </div>

          <ChipRow role="group" aria-label="Filter acara">
            <FilterChip selected={!occasion} onClick={() => update({ acara: undefined })}>
              Semua acara
            </FilterChip>
            {OCCASIONS.map((o) => (
              <FilterChip key={o} selected={occasion === o} onClick={() => update({ acara: occasion === o ? undefined : o })}>
                {OCCASION_LABEL[o]}
              </FilterChip>
            ))}
          </ChipRow>

          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p className="text-body-sm text-on-surface-variant" aria-live="polite">
              {products.isPending ? 'Memuat produk...' : `${items.length} produk`}
              {category && <> · {CATEGORY_LABEL[category]}</>}
              {occasion && <> · {OCCASION_LABEL[occasion]}</>}
            </p>
            {activeCount > 0 && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <X aria-hidden="true" />
                Hapus filter
              </Button>
            )}
          </div>

          {products.isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.isError ? (
            <ErrorState error={products.error} onRetry={() => products.refetch()} retrying={products.isFetching} title="Katalog belum bisa dimuat" />
          ) : items.length === 0 ? (
            <EmptyState
              title="Belum ada produk yang cocok"
              description="Coba ubah kata pencarian atau filter. Anda juga bisa memesan rangkaian custom sesuai keinginan."
              action={
                <>
                  <Button variant="outline" onClick={clearAll}>
                    Hapus filter
                  </Button>
                  <Button asChild variant="whatsapp">
                    <a
                      href={whatsappLink(DUMMY_SETTING.whatsappAdmin, 'Halo Syam Florist, saya ingin memesan rangkaian bunga custom.')}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <WhatsappIcon className="size-5" />
                      Tanya Pesanan Custom
                    </a>
                  </Button>
                </>
              }
            />
          ) : (
            <div className={cn('grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 xl:grid-cols-4', products.isFetching && 'opacity-60')}>
              {items.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} eager={i < 2} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
