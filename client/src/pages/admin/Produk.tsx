import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { EyeOff, Package, PackagePlus, Pencil, Search, Trash2 } from 'lucide-react'
import { DeleteProductDialog } from '@/components/admin/delete-product-dialog'
import { ProductImage } from '@/components/product/product-image'
import { SelectField } from '@/components/shared/select-field'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAdminProducts, useProductMutations } from '@/hooks/queries'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { errorMessage } from '@/lib/api/errors'
import { formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL } from '@/lib/labels'
import { CATEGORIES, type Category, type Product } from '@/lib/types'
import { cn } from '@/lib/utils'

type Row = Product & { orderCount: number }
const ALL = 'SEMUA'

function AvailabilitySwitch({ product }: { product: Row }) {
  const { availability } = useProductMutations()
  const [optimistic, setOptimistic] = React.useState<boolean | null>(null)
  const checked = optimistic ?? product.isAvailable
  const pending = availability.isPending && availability.variables?.id === product.id
  const onChange = (value: boolean) => {
    setOptimistic(value)
    availability.mutate(
      { id: product.id, value },
      {
        onSuccess: () => toast.success(`${product.name} ditandai ${value ? 'Tersedia' : 'Habis'}`),
        onError: (e) => toast.error('Status stok gagal diubah', { description: errorMessage(e) }),
        onSettled: () => setOptimistic(null),
      },
    )
  }
  return (
    <div className="flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} disabled={pending} aria-label={`${product.name}: ${checked ? 'Tersedia' : 'Habis'}`} />
      <span className={cn('w-16 text-label-md', checked ? 'text-available' : 'text-soldout')}>{checked ? 'Tersedia' : 'Habis'}</span>
    </div>
  )
}

export default function Produk() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = React.useState(params.get('q') ?? '')
  const q = useDebouncedValue(search.trim(), 300)
  const categoryParam = params.get('kategori')
  const category = categoryParam && (CATEGORIES as readonly string[]).includes(categoryParam) ? (categoryParam as Category) : undefined
  const query = useAdminProducts({ q: q || undefined, category })
  const [toDelete, setToDelete] = React.useState<Row | null>(null)

  const setCategory = (v: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (v === ALL) next.delete('kategori')
        else next.set('kategori', v)
        return next
      },
      { replace: true },
    )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="flex-1">
          <label htmlFor="cari-produk-admin" className="sr-only">
            Cari produk
          </label>
          <Input
            id="cari-produk-admin"
            type="search"
            icon={<Search aria-hidden="true" />}
            placeholder="Cari nama produk"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <SelectField
            aria-label="Filter kategori"
            value={category ?? ALL}
            onValueChange={setCategory}
            className="min-w-48"
            options={[{ value: ALL, label: 'Semua kategori' }, ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
          />
          <Button asChild variant="secondary" className="h-12 shrink-0">
            <Link to="/admin/produk/baru">
              <PackagePlus aria-hidden="true" />
              <span className="hidden sm:inline">Tambah Produk</span>
              <span className="sm:hidden">Tambah</span>
            </Link>
          </Button>
        </div>
      </div>

      {query.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Memuat produk">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl md:h-16" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Daftar produk belum bisa dimuat" />
      ) : query.data.length === 0 ? (
        <EmptyState
          icon={<Package aria-hidden="true" />}
          title={q || category ? 'Produk tidak ditemukan' : 'Belum ada produk'}
          description={q || category ? 'Coba kata kunci atau kategori lain.' : 'Tambahkan produk pertama agar tampil di katalog.'}
          action={
            <Button asChild variant="secondary">
              <Link to="/admin/produk/baru">Tambah Produk</Link>
            </Button>
          }
        />
      ) : (
        <div className={cn('transition-opacity', query.isFetching && 'opacity-60')}>
          <p className="mb-3 text-body-sm text-on-surface-variant" aria-live="polite">
            {query.data.length} produk
          </p>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead>Stok</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductImage src={p.imageUrls[0]} alt="" width={120} sizes="48px" className="w-12 shrink-0 rounded-lg" />
                        <div className="min-w-0">
                          <Link to={`/admin/produk/${p.id}/edit`} className="line-clamp-1 font-bold text-primary hover:text-secondary hover:underline">
                            {p.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1.5 text-body-sm text-on-surface-variant">
                            Terjual {p.soldCount}
                            {!p.isPublished && (
                              <Badge variant="neutral">
                                <EyeOff className="size-3" aria-hidden="true" />
                                Disembunyikan
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{CATEGORY_LABEL[p.category]}</TableCell>
                    <TableCell className="text-right font-bold tabular-nums">{formatRupiah(p.price)}</TableCell>
                    <TableCell>
                      <AvailabilitySwitch product={p} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon">
                          <Link to={`/admin/produk/${p.id}/edit`} aria-label={`Ubah ${p.name}`}>
                            <Pencil aria-hidden="true" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setToDelete(p)} aria-label={`Hapus ${p.name}`} className="text-error hover:bg-error-container">
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 md:hidden">
            {query.data.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 shadow-sm">
                <div className="flex gap-3">
                  <ProductImage src={p.imageUrls[0]} alt="" width={160} sizes="64px" className="w-16 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/produk/${p.id}/edit`} className="-my-2.5 line-clamp-2 py-2.5 font-bold text-primary">
                      {p.name}
                    </Link>
                    <p className="text-body-sm text-on-surface-variant">{CATEGORY_LABEL[p.category]}</p>
                    <p className="text-label-lg tabular-nums text-secondary">{formatRupiah(p.price)}</p>
                  </div>
                </div>
                {!p.isPublished && (
                  <Badge variant="neutral" className="w-fit">
                    <EyeOff className="size-3" aria-hidden="true" />
                    Disembunyikan dari katalog
                  </Badge>
                )}
                <div className="flex items-center justify-between border-t border-outline-variant pt-3">
                  <AvailabilitySwitch product={p} />
                  <div className="flex gap-1">
                    <Button asChild variant="ghost" size="icon">
                      <Link to={`/admin/produk/${p.id}/edit`} aria-label={`Ubah ${p.name}`}>
                        <Pencil aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setToDelete(p)} aria-label={`Hapus ${p.name}`} className="text-error hover:bg-error-container">
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <DeleteProductDialog product={toDelete} onClose={() => setToDelete(null)} />
    </div>
  )
}
