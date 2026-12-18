// Isi Data Pesanan: keranjang (rangkaian custom + produk katalog) dan data pemesan.
// Ada minimal satu rangkaian custom → seluruh pesanan mengikuti alur custom (docs/SPEK-CUSTOM.md).
import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Controller, useFieldArray, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AlertTriangle, CalendarDays, Clock, Flower2, Info, Package, Palette, Pencil, Plus, Send, Store, Trash2, Truck } from 'lucide-react'
import { CustomItemDetails, draftView } from '@/components/order/custom-parts'
import { ProductPicker } from '@/components/order/product-picker'
import { ProductImage } from '@/components/product/product-image'
import { Field, FormErrorSummary } from '@/components/shared/field'
import { ImageUpload } from '@/components/shared/image-upload'
import { PageHeader, Price } from '@/components/shared/misc'
import { QuantityStepper } from '@/components/shared/quantity-stepper'
import { SegmentedControl } from '@/components/shared/segmented-control'
import { SelectField } from '@/components/shared/select-field'
import { ErrorState } from '@/components/shared/states'
import { AvailabilityBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useCreateOrder, useCustomOptions, useProducts, useShopSetting } from '@/hooks/queries'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { cart, draftEstimate, draftToCustomItem, useOrderCart, type CustomItemPayload } from '@/lib/custom-draft'
import { formatPriceRangeCompact, formatPriceRangeShort, hasFixedPrice, type PriceRange } from '@/lib/custom-estimate'
import { SUNDAY_HOURS, openHoursFor, pickupDateBounds, timeSlotsFor } from '@/lib/dates'
import { applyServerErrors } from '@/lib/form-errors'
import { formatDate, formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL, CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL, METHOD_LABEL } from '@/lib/labels'
import { MAX_ORDER_ITEMS, dpAmount } from '@/lib/order-rules'
import { useStaticSeo } from '@/lib/seo'
import { MAX_CUSTOM_ITEMS, type CustomOptions, type Product } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MAX_REFERENCE_FILES, makeOrderSchema, type OrderFormValues } from '@/lib/validation'

const ORDER_FIELDS = [
  'items',
  'customerName',
  'customerPhone',
  'pickupDate',
  'pickupTime',
  'method',
  'deliveryAddress',
  'cardMessage',
  'referenceText',
] as const

function collectErrors(errors: FieldErrors<OrderFormValues>): string[] {
  const messages: string[] = []
  // Pesan bisa bersarang, misalnya items[1].productId atau items.root
  const walk = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    const { message } = value as { message?: unknown }
    if (typeof message === 'string' && message) {
      messages.push(message)
      return
    }
    for (const [key, child] of Object.entries(value)) if (key !== 'ref') walk(child)
  }
  walk(errors)
  return [...new Set(messages)]
}

type SelectedLine = { product: Product; quantity: number }

/** Rangkaian custom di keranjang beserta tampilan & perkiraannya */
interface CustomLine {
  index: number
  title: string
  view: NonNullable<ReturnType<typeof draftView>>
  estimate: PriceRange | null
  payload: CustomItemPayload | null
}

function focusFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.focus({ preventScroll: true })
    }
  })
}

function Section({ title, icon, children, step }: { title: string; icon: React.ReactNode; children: React.ReactNode; step: number }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-3 space-y-0">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-fixed/70 text-primary [&_svg]:size-5">{icon}</span>
        <CardTitle>
          <span className="sr-only">Bagian {step}: </span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  )
}

/** Satu rangkaian custom di keranjang */
function CustomItemCard({ line, onEdit, onRemove }: { line: CustomLine; onEdit: () => void; onRemove: () => void }) {
  return (
    <li className="rounded-xl border border-outline-variant bg-surface-container-low/70 p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed text-primary">
          <Palette className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-title-md text-primary">{line.title}</p>
          <p className="text-body-sm tabular-nums text-on-surface-variant">
            {line.estimate ? `Perkiraan ${formatPriceRangeCompact(line.estimate)}` : 'Perkiraan belum tersedia'}
          </p>
        </div>
      </div>
      <details className="group mt-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          <span className="text-label-lg text-secondary underline-offset-2 hover:underline">
            <span className="group-open:hidden">Lihat rincian</span>
            <span className="hidden group-open:inline">Sembunyikan rincian</span>
          </span>
          {/* Tombol di dalam summary tidak membuka/menutup rincian */}
          <span className="flex items-center" onClick={(e) => e.preventDefault()}>
            <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
              <Pencil aria-hidden="true" />
              Ubah
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onRemove} aria-label={`Hapus ${line.title} dari pesanan`} className="px-3 text-error hover:bg-error-container">
              <Trash2 aria-hidden="true" />
            </Button>
          </span>
        </summary>
        <CustomItemDetails item={line.view} />
      </details>
    </li>
  )
}

function Summary({
  lines,
  customLines,
  catalogTotal,
  estimate,
  method,
  pickup,
  pending,
}: {
  lines: SelectedLine[]
  customLines: CustomLine[]
  catalogTotal: number
  estimate: PriceRange | null
  method: OrderFormValues['method'] | undefined
  pickup: string
  pending: boolean
}) {
  const dpPercent = useShopSetting().data?.dpPercent ?? 50
  const isCustom = customLines.length > 0
  const empty = !isCustom && lines.length === 0
  // Total yang langsung dibayar: katalog, atau katalog + buket berharga pasti; null = menunggu harga dari admin
  const payTotal = !isCustom ? catalogTotal : allFixedPrice(customLines) && estimate ? estimate.min : null
  return (
    <Card className="lg:sticky lg:top-28">
      <CardHeader>
        <CardTitle>Ringkasan Pesanan</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {empty ? (
          <p className="text-body-sm text-on-surface-variant">Belum ada produk atau rangkaian custom.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {customLines.map((c) => (
              <li key={`custom-${c.index}`} className="flex justify-between gap-3 text-body-sm">
                <span className="min-w-0">
                  <span className="block font-semibold text-on-surface">Custom · {c.title}</span>
                  <span className="block text-on-surface-variant">{c.view.flowers.join(', ')}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{c.estimate ? formatPriceRangeShort(c.estimate) : '-'}</span>
              </li>
            ))}
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex gap-3">
                <ProductImage src={product.imageUrls[0]} alt={product.name} width={160} sizes="56px" className="w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-label-lg">{product.name}</p>
                  <p className="text-body-sm text-on-surface-variant">
                    {quantity} × {formatRupiah(product.price)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        <dl className="flex flex-col gap-2 border-t border-outline-variant pt-4 text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Jadwal</dt>
            <dd className="text-right font-semibold">{pickup || '-'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Penerimaan</dt>
            <dd className="font-semibold">{method ? METHOD_LABEL[method] : '-'}</dd>
          </div>
        </dl>

        <dl className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          {payTotal === null ? (
            <>
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt className="text-body-md">Perkiraan total</dt>
                <dd key={estimate ? `${estimate.min}-${estimate.max}` : 'none'} className="animate-fade-up text-right text-title-md tabular-nums text-primary">
                  {estimate ? formatPriceRangeCompact(estimate) : '-'}
                </dd>
              </div>
              <div className="rounded-xl bg-secondary-fixed/50 p-3 text-body-sm text-on-secondary-container">
                DP dihitung setelah harga final dikirim admin. Kirim pesanan tanpa bayar dulu.
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between">
                <dt className="text-body-md">Total</dt>
                <dd>
                  <Price value={payTotal} className="text-headline-sm text-primary" />
                </dd>
              </div>
              <div className="flex justify-between text-body-sm text-on-surface-variant">
                <dt>DP {dpPercent}% yang perlu ditransfer</dt>
                <dd className="font-bold tabular-nums text-secondary">{formatRupiah(dpAmount(payTotal, dpPercent))}</dd>
              </div>
            </>
          )}
          {method === 'DIANTAR' && <p className="text-body-sm text-on-surface-variant">Ongkos kirim dikonfirmasi admin lewat WhatsApp.</p>}
        </dl>

        <Button type="submit" form="order-form" variant="secondary" size="lg" loading={pending} loadingText="Mengirim pesanan..." className="hidden w-full md:inline-flex">
          <Send aria-hidden="true" />
          Kirim Pesanan
        </Button>
        <p className="hidden text-center text-body-sm text-on-surface-variant md:block">Harga final dihitung ulang oleh sistem saat pesanan dikirim.</p>
      </CardContent>
    </Card>
  )
}

/** Semua rangkaian custom berharga pasti (buket bunga tanpa "bunga lain"): langsung bayar seperti produk katalog */
function allFixedPrice(customLines: CustomLine[]) {
  return customLines.length > 0 && customLines.every((c) => c.payload && hasFixedPrice(c.payload))
}

function toCustomLines(drafts: ReturnType<typeof useOrderCart>['customItems'], options: CustomOptions | undefined): CustomLine[] {
  if (!options) return []
  return drafts.flatMap((d, index) => {
    const view = draftView(d, options)
    if (!view) return []
    return [
      {
        index,
        title: view.kind === 'BUKET' ? `${CUSTOM_KIND_LABEL[view.kind]} · ${view.sizeHint}` : `${CUSTOM_KIND_LABEL[view.kind]} ${CUSTOM_SIZE_LABEL[view.size].toLowerCase()}`,
        view,
        estimate: draftEstimate(d, options),
        payload: draftToCustomItem(d),
      },
    ]
  })
}

export default function Pesan() {
  useStaticSeo('/pesan')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const slugParam = params.get('produk')
  const products = useProducts()
  const shop = useShopSetting().data
  const createOrder = useCreateOrder()
  const orderCart = useOrderCart()
  const customOptions = useCustomOptions()
  const customLines = toCustomLines(orderCart.customItems, customOptions.data)
  const isCustom = orderCart.customItems.length > 0
  const schema = React.useMemo(() => makeOrderSchema(), [])
  const [submitted, setSubmitted] = React.useState(false)
  const [pickerOpen, setPickerOpen] = React.useState(false)

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      type: isCustom ? 'CUSTOM' : 'PRODUK',
      // Produk katalog dari keranjang (dipilih lewat panel bergambar)
      items: orderCart.items,
      customerName: '',
      customerPhone: '',
      pickupDate: '',
      pickupTime: '',
      method: 'AMBIL_TOKO',
      deliveryAddress: '',
      cardMessage: '',
      referenceText: '',
      referenceFiles: [],
    },
  })
  const { register, control, watch, setValue, formState, trigger, getFieldState } = form
  const values = watch()
  const errors = formState.errors
  const itemRows = useFieldArray({ control, name: 'items' })

  // Jenis pesanan mengikuti isi keranjang: ada rangkaian custom → CUSTOM (H+2, Menunggu Harga)
  React.useEffect(() => {
    setValue('type', isCustom ? 'CUSTOM' : 'PRODUK')
    if (getFieldState('pickupDate').isTouched) trigger('pickupDate')
  }, [isCustom, setValue, trigger, getFieldState])

  // Produk katalog tersimpan di keranjang agar tidak hilang saat pelanggan pindah ke wizard custom atau katalog
  const itemsKey = JSON.stringify(values.items ?? [])
  React.useEffect(() => {
    cart.setItems((JSON.parse(itemsKey) as OrderFormValues['items']).filter((i) => i.productId).map((i) => ({ productId: i.productId, quantity: Number(i.quantity) || 1 })))
  }, [itemsKey])

  // Tambah produk dari ?produk=slug (tombol Pesan di detail produk)
  const paramProduct = products.data?.find((p) => p.slug === slugParam)
  React.useEffect(() => {
    if (!paramProduct?.isAvailable) return
    const rows = form.getValues('items')
    if (rows.some((r) => r.productId === paramProduct.id) || rows.length >= MAX_ORDER_ITEMS) return
    itemRows.append({ productId: paramProduct.id, quantity: 1 }, { shouldFocus: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramProduct])

  const lines: SelectedLine[] = (values.items ?? []).flatMap((item) => {
    const product = products.data?.find((p) => p.id === item.productId)
    return product ? [{ product, quantity: Number(item.quantity) || 1 }] : []
  })
  const catalogTotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)
  const estimate: PriceRange | null =
    isCustom && customLines.length === orderCart.customItems.length && customLines.every((c) => c.estimate)
      ? {
          min: catalogTotal + customLines.reduce((s, c) => s + c.estimate!.min, 0),
          max: catalogTotal + customLines.reduce((s, c) => s + c.estimate!.max, 0),
        }
      : null
  const fixedPrice = isCustom && allFixedPrice(customLines)
  const canAddRow = itemRows.fields.length < MAX_ORDER_ITEMS
  const bounds = pickupDateBounds(isCustom ? 'CUSTOM' : 'PRODUK')
  // Slot jam mengikuti tanggal: Minggu hanya 09.00–17.00
  const timeSlots = timeSlotsFor(values.pickupDate)
  const hours = openHoursFor(values.pickupDate)
  React.useEffect(() => {
    if (values.pickupTime && !timeSlots.includes(values.pickupTime)) setValue('pickupTime', '', { shouldValidate: true })
  }, [values.pickupDate]) // eslint-disable-line react-hooks/exhaustive-deps
  const hasCatalog = lines.length > 0

  const editCustom = (index: number) => {
    cart.editCustom(index)
    navigate('/pesan/custom?langkah=3&ubah=1')
  }

  const onSubmit = (data: OrderFormValues) => {
    const customItems = customLines.map((c) => c.payload)
    if (customItems.some((c) => !c) || customLines.length !== orderCart.customItems.length) {
      toast.error('Ada rangkaian custom yang belum lengkap', { description: 'Buka rangkaian tersebut lalu lengkapi bunga dan warnanya.' })
      return
    }
    const items = data.items.filter((i) => i.productId)
    createOrder.mutate(
      { ...data, items, customItems: customItems as CustomItemPayload[] },
      {
        onSuccess: ({ code }) => {
          cart.clear()
          toast.success('Pesanan berhasil dikirim', { description: `Kode pesanan Anda ${code}.` })
          navigate(`/pesan/sukses/${code}`)
        },
        onError: (error) => {
          // Pilihan rangkaian custom yang baru dinonaktifkan: buka rangkaian itu di wizard untuk dipilih ulang
          const customField = error instanceof ApiError ? Object.keys(error.fields ?? {}).find((k) => k.startsWith('customItems.')) : undefined
          if (customField) {
            const index = Number(customField.split('.')[1]) || 0
            const step = /\.(kind|size)$/.test(customField) ? 1 : 2
            toast.error('Pilihan rangkaian perlu diperbarui', { description: errorMessage(error) })
            customOptions.refetch()
            cart.editCustom(index)
            navigate(`/pesan/custom?langkah=${step}&ubah=1`)
            return
          }
          if (error instanceof ApiError && error.code === 'PRODUCT_UNAVAILABLE') {
            // Server menandai baris yang habis, misalnya "items.1.productId"
            if (!applyServerErrors(error, form.setError, ORDER_FIELDS)) form.setError('items.0.productId', { message: error.message })
            products.refetch()
            focusFirstError()
          } else if (applyServerErrors(error, form.setError, ORDER_FIELDS)) {
            focusFirstError()
          }
          toast.error('Pesanan gagal dikirim', { description: errorMessage(error) })
        },
      },
    )
  }

  const onInvalid = () => {
    setSubmitted(true)
    toast.error('Periksa kembali isian Anda', { description: 'Ada kolom yang belum sesuai.' })
    focusFirstError()
  }

  if (products.isError) {
    return (
      <div className="container-page py-12">
        <ErrorState error={products.error} onRetry={() => products.refetch()} retrying={products.isFetching} title="Form pemesanan belum bisa dimuat" />
      </div>
    )
  }

  const errorList = submitted ? collectErrors(errors) : []
  const refFilesError =
    (errors.referenceFiles as { message?: string } | undefined)?.message ??
    (Array.isArray(errors.referenceFiles) ? errors.referenceFiles.find((e) => e?.message)?.message : undefined)
  const pickup = values.pickupDate ? `${formatDate(values.pickupDate)}${values.pickupTime ? `, ${values.pickupTime} WIB` : ''}` : ''

  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Form Pemesanan"
        title="Pesan bunga Anda"
        description={
          isCustom && !fixedPrice
            ? 'Isi data pemesan dan jadwal. Belum perlu bayar: admin akan mengirim harga final lewat WhatsApp.'
            : 'Isi data di bawah ini. Setelah pesanan terkirim, Anda akan mendapat kode pesanan dan instruksi transfer DP.'
        }
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <form id="order-form" onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-5 lg:col-span-8">
          <FormErrorSummary errors={errorList} />

          <Section step={1} title="Isi Pesanan" icon={<Flower2 aria-hidden="true" />}>
            {customOptions.isPending && orderCart.customItems.length > 0 && <Skeleton className="h-24 w-full rounded-xl" />}
            {customLines.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-label-lg">Rangkaian custom</p>
                <ul className="flex flex-col gap-3" aria-label="Rangkaian custom">
                  {customLines.map((line) => (
                    <CustomItemCard
                      key={line.index}
                      line={line}
                      onEdit={() => editCustom(line.index)}
                      onRemove={() => {
                        cart.removeCustom(line.index)
                        toast.success(`${line.title} dihapus dari pesanan`)
                      }}
                    />
                  ))}
                </ul>
              </div>
            )}

            {paramProduct && !paramProduct.isAvailable && (
              <p role="status" className="flex gap-2 rounded-xl border border-warning/30 bg-warning-container px-4 py-3 text-body-sm text-warning">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {paramProduct.name} sedang habis. Silakan pilih produk lain atau rancang rangkaian custom.
              </p>
            )}

            {itemRows.fields.length > 0 && (
              <div className="flex flex-col gap-2">
                {isCustom && <p className="text-label-lg">Produk katalog</p>}
                {products.isPending ? (
                  <Skeleton className="h-28 w-full rounded-xl" />
                ) : (
                  <ul className="flex flex-col gap-3" aria-label="Produk yang dipesan">
                    {itemRows.fields.map((row, index) => {
                      const product = products.data?.find((p) => p.id === values.items?.[index]?.productId)
                      const rowErrors = errors.items?.[index]
                      if (!product) return null
                      return (
                        <li key={row.id} className="flex flex-col gap-2 rounded-xl border border-outline-variant bg-surface-container-low/70 p-3">
                          <div className="flex gap-3">
                            <ProductImage src={product.imageUrls[0]} alt={product.name} width={200} sizes="80px" className="aspect-[4/5] w-20 shrink-0 rounded-lg" />
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="line-clamp-2 text-title-md">{product.name}</p>
                                  <p className="text-body-sm text-on-surface-variant">{CATEGORY_LABEL[product.category]}</p>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => itemRows.remove(index)}
                                  aria-label={`Hapus ${product.name} dari pesanan`}
                                  className="-mr-1 -mt-1 shrink-0 px-2.5 text-error hover:bg-error-container"
                                >
                                  <Trash2 aria-hidden="true" />
                                </Button>
                              </div>
                              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                                <span className="flex items-center gap-2">
                                  <Price value={product.price} className="text-label-lg text-secondary" />
                                  {!product.isAvailable && <AvailabilityBadge available={false} />}
                                </span>
                                <Controller
                                  control={control}
                                  name={`items.${index}.quantity`}
                                  render={({ field }) => (
                                    <QuantityStepper id={`items.${index}.quantity`} value={Number(field.value) || 1} onChange={field.onChange} min={1} max={99} label={product.name} />
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                          {(rowErrors?.productId?.message ?? rowErrors?.quantity?.message) && (
                            <p className="text-body-sm text-error" role="alert">
                              {rowErrors?.productId?.message ?? rowErrors?.quantity?.message}
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* Pesanan masih kosong: dua pilihan bergambar besar */}
            {itemRows.fields.length === 0 && !isCustom && (
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  id="items"
                  aria-invalid={errors.items?.message ? true : undefined}
                  onClick={() => setPickerOpen(true)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-surface-container-lowest p-5 text-center transition-colors hover:bg-surface-container-low',
                    errors.items?.message ? 'border-error' : 'border-outline-variant',
                  )}
                >
                  <Package className="size-8 text-primary" aria-hidden="true" />
                  <span className="text-title-md text-primary">Pilih dari katalog</span>
                  <span className="text-body-sm text-on-surface-variant">Buket siap jadi dengan harga pasti</span>
                </button>
                <Link
                  to="/pesan/custom"
                  className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-outline-variant bg-surface-container-lowest p-5 text-center transition-colors hover:bg-surface-container-low"
                >
                  <Palette className="size-8 text-primary" aria-hidden="true" />
                  <span className="text-title-md text-primary">Rancang custom</span>
                  <span className="text-body-sm text-on-surface-variant">Pilih bunga & warna sendiri</span>
                </Link>
              </div>
            )}
            {(errors.items?.root?.message ?? errors.items?.message) && (
              <p className="text-body-sm text-error" role="alert">
                {errors.items?.root?.message ?? errors.items?.message}
              </p>
            )}

            {!products.isPending && (itemRows.fields.length > 0 || isCustom) && (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={!canAddRow} onClick={() => setPickerOpen(true)}>
                  <Package aria-hidden="true" />
                  Tambah produk katalog
                </Button>
                {orderCart.customItems.length < MAX_CUSTOM_ITEMS && (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/pesan/custom">
                      <Plus aria-hidden="true" />
                      Tambah rangkaian custom
                    </Link>
                  </Button>
                )}
              </div>
            )}

            <ProductPicker
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              products={products.data ?? []}
              selectedIds={(values.items ?? []).map((i) => i.productId)}
              max={MAX_ORDER_ITEMS}
              onToggle={(p) => {
                const index = (form.getValues('items') ?? []).findIndex((i) => i.productId === p.id)
                if (index >= 0) itemRows.remove(index)
                else {
                  itemRows.append({ productId: p.id, quantity: 1 }, { shouldFocus: false })
                  form.clearErrors('items')
                }
              }}
            />

            {isCustom && (
              <p className="flex gap-2 rounded-xl bg-secondary-fixed/50 px-4 py-3 text-body-sm text-on-secondary-container">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {fixedPrice
                  ? 'Pesanan berisi rangkaian custom: minimal H+2. Harga buket sudah pasti, jadi DP langsung dibayar dalam 15 menit setelah pesanan dikirim.'
                  : 'Pesanan berisi rangkaian custom: minimal H+2. Kirim pesanan tanpa bayar dulu; admin mengirim harga final lewat WhatsApp, lalu DP dibayar dalam 15 menit.'}
              </p>
            )}
          </Section>

          <Section step={2} title="Data Pemesan" icon={<Store aria-hidden="true" />}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="customerName" label="Nama lengkap" required error={errors.customerName?.message}>
                <Input {...register('customerName')} autoComplete="name" placeholder="Contoh: Nadia Putri" />
              </Field>
              <Field id="customerPhone" label="Nomor WhatsApp" required error={errors.customerPhone?.message} hint="Diawali 08 atau 62. Admin akan membalas konfirmasi pembayaran ke nomor ini.">
                <Input {...register('customerPhone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />
              </Field>
            </div>
          </Section>

          <Section step={3} title="Jadwal & Penerimaan" icon={<CalendarDays aria-hidden="true" />}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="pickupDate"
                label={values.method === 'DIANTAR' ? 'Tanggal pengiriman' : 'Tanggal pengambilan'}
                required
                error={errors.pickupDate?.message}
                hint={`Paling cepat ${formatDate(bounds.min)} (${isCustom ? 'H+2' : 'H+1'}).`}
              >
                <Input {...register('pickupDate')} type="date" min={bounds.min} max={bounds.max} icon={<CalendarDays aria-hidden="true" />} />
              </Field>
              <Field id="pickupTime" label="Jam" required error={errors.pickupTime?.message} hint={`Slot ${hours.open}–${hours.close} WIB, setiap 30 menit. Minggu ${SUNDAY_HOURS.open}–${SUNDAY_HOURS.close}.`}>
                {(fieldProps) => (
                  <Controller
                    control={control}
                    name="pickupTime"
                    render={({ field }) => (
                      <SelectField
                        {...fieldProps}
                        ref={field.ref}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="Pilih jam"
                        options={timeSlots.map((s) => ({ value: s, label: `${s} WIB` }))}
                      />
                    )}
                  />
                )}
              </Field>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-label-lg" id="method-label">
                Metode penerimaan
              </span>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <SegmentedControl
                    name="method"
                    aria-label="Metode penerimaan"
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'AMBIL_TOKO', label: 'Ambil di Toko', icon: <Store aria-hidden="true" /> },
                      { value: 'DIANTAR', label: 'Diantar', icon: <Truck aria-hidden="true" /> },
                    ]}
                  />
                )}
              />
            </div>
            {values.method === 'DIANTAR' ? (
              <Field
                id="deliveryAddress"
                label="Alamat pengiriman"
                required
                error={errors.deliveryAddress?.message}
                hint="Tulis lengkap dengan patokan. Ongkos kirim dikonfirmasi admin lewat WhatsApp."
              >
                <Textarea {...register('deliveryAddress')} autoComplete="street-address" maxLength={300} placeholder="Contoh: Jl. Margonda Raya No. 100, Beji, Depok (depan minimarket)" />
              </Field>
            ) : (
              <p className="flex gap-2 text-body-sm text-on-surface-variant">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Ambil di toko: {shop?.shopAddress ?? 'alamat toko sedang dimuat...'}
              </p>
            )}
          </Section>

          {/* Ucapan & referensi untuk produk katalog; rangkaian custom punya kartu ucapan & foto sendiri */}
          {(hasCatalog || !isCustom) && (
            <Section step={4} title={isCustom ? 'Ucapan & Referensi Produk Katalog' : 'Ucapan & Referensi'} icon={<Palette aria-hidden="true" />}>
              <Field id="cardMessage" label="Ucapan kartu" optional error={errors.cardMessage?.message} counter={`${values.cardMessage?.length ?? 0}/200`}>
                <Textarea {...register('cardMessage')} maxLength={200} rows={3} placeholder="Contoh: Selamat wisuda, Sarjana Hebat!" />
              </Field>
              <Field id="referenceText" label="Deskripsi referensi desain" optional error={errors.referenceText?.message} counter={`${values.referenceText?.length ?? 0}/1000`}>
                <Textarea {...register('referenceText')} maxLength={1000} rows={3} placeholder="Contoh: seperti foto, tetapi kertasnya warna krem." />
              </Field>
              <div className="flex flex-col gap-2">
                <span className="text-label-lg">
                  Gambar referensi <span className="font-normal text-on-surface-variant">(opsional, maks. {MAX_REFERENCE_FILES} gambar)</span>
                </span>
                <Controller
                  control={control}
                  name="referenceFiles"
                  render={({ field }) => (
                    <ImageUpload
                      id="referenceFiles"
                      files={field.value}
                      onChange={field.onChange}
                      max={MAX_REFERENCE_FILES}
                      invalid={!!refFilesError}
                      describedBy={refFilesError ? 'referenceFiles-error' : undefined}
                    />
                  )}
                />
                {refFilesError && (
                  <p id="referenceFiles-error" className="text-body-sm text-error" role="alert">
                    {refFilesError}
                  </p>
                )}
              </div>
            </Section>
          )}
        </form>

        <aside className="lg:col-span-4" aria-label="Ringkasan pesanan">
          <Summary
            lines={lines}
            customLines={customLines}
            catalogTotal={catalogTotal}
            estimate={estimate}
            method={values.method}
            pickup={pickup}
            pending={createOrder.isPending}
          />
        </aside>
      </div>

      {/* Bar kirim di HP */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 shadow-bar backdrop-blur md:hidden">
        <div className="container-page flex items-center gap-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="text-body-sm text-on-surface-variant">{isCustom && !fixedPrice ? 'Perkiraan total' : 'Total'}</p>
            {isCustom && !fixedPrice ? (
              <p className="truncate text-title-md tabular-nums text-primary">{estimate ? formatPriceRangeShort(estimate) : '-'}</p>
            ) : isCustom ? (
              estimate ? <Price value={estimate.min} className="text-title-md text-primary" /> : <p className="text-title-md text-primary">-</p>
            ) : (
              <Price value={catalogTotal} className="text-title-md text-primary" />
            )}
          </div>
          <Button type="submit" form="order-form" variant="secondary" loading={createOrder.isPending} loadingText="Mengirim..." className="flex-1">
            <Send aria-hidden="true" />
            Kirim Pesanan
          </Button>
        </div>
      </div>
    </div>
  )
}
