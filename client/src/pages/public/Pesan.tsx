import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Controller, useFieldArray, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AlertTriangle, CalendarDays, Clock, Flower2, Info, Package, Palette, Plus, Send, Store, Trash2, Truck } from 'lucide-react'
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
import { useCreateOrder, useProducts, useShopSetting } from '@/hooks/queries'
import { usePageTitle } from '@/hooks/use-page-title'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/form-errors'
import { TIME_SLOTS, pickupDateBounds } from '@/lib/dates'
import { formatDate, formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL, METHOD_LABEL } from '@/lib/labels'
import { MAX_ORDER_ITEMS, dpAmount } from '@/lib/order-rules'
import { CATEGORIES, type Product } from '@/lib/types'
import { MAX_REFERENCE_FILES, makeOrderSchema, type OrderFormValues } from '@/lib/validation'

const ORDER_FIELDS = [
  'items',
  'customBaseCategory',
  'customFlowerType',
  'customColor',
  'customShape',
  'customNotes',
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

function Summary({
  values,
  lines,
  total,
  pending,
}: {
  values: Partial<OrderFormValues>
  lines: SelectedLine[]
  total: number
  pending: boolean
}) {
  const dpPercent = useShopSetting().data?.dpPercent ?? 50
  const isCustom = values.type === 'CUSTOM'
  return (
    <Card className="lg:sticky lg:top-28">
      <CardHeader>
        <CardTitle>Ringkasan Pesanan</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isCustom ? (
          <div className="flex gap-3">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed text-secondary">
              <Palette className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-title-md">Pesanan Custom</p>
              <p className="text-body-sm text-on-surface-variant">
                {values.customBaseCategory ? CATEGORY_LABEL[values.customBaseCategory] : 'Kategori belum dipilih'}
              </p>
            </div>
          </div>
        ) : lines.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex gap-3">
                <ProductImage src={product.imageUrls[0]} alt={product.name} width={160} sizes="64px" className="w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-title-md">{product.name}</p>
                  <p className="text-body-sm text-on-surface-variant">
                    {quantity} × {formatRupiah(product.price)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-sm text-on-surface-variant">Belum ada produk yang dipilih.</p>
        )}

        <dl className="flex flex-col gap-2 border-t border-outline-variant pt-4 text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Jadwal</dt>
            <dd className="text-right font-semibold">
              {values.pickupDate ? formatDate(values.pickupDate) : '-'}
              {values.pickupTime ? `, ${values.pickupTime} WIB` : ''}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Penerimaan</dt>
            <dd className="font-semibold">{values.method ? METHOD_LABEL[values.method] : '-'}</dd>
          </div>
        </dl>

        <dl className="flex flex-col gap-2 border-t border-outline-variant pt-4">
          {isCustom ? (
            <div className="rounded-xl bg-secondary-fixed/50 p-3 text-body-sm text-on-secondary-container">
              Harga custom akan kami hitung dan kirim lewat WhatsApp. Status awal pesanan: <strong>Menunggu Estimasi</strong>.
            </div>
          ) : (
            <>
              <div className="flex justify-between">
                <dt className="text-body-md">Total</dt>
                <dd>
                  <Price value={total} className="text-headline-sm text-primary" />
                </dd>
              </div>
              <div className="flex justify-between text-body-sm text-on-surface-variant">
                <dt>DP {dpPercent}% yang perlu ditransfer</dt>
                <dd className="font-bold tabular-nums text-secondary">{formatRupiah(dpAmount(total, dpPercent))}</dd>
              </div>
            </>
          )}
          {values.method === 'DIANTAR' && <p className="text-body-sm text-on-surface-variant">Ongkos kirim dikonfirmasi admin lewat WhatsApp.</p>}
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

export default function Pesan() {
  usePageTitle('Form Pemesanan')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const slugParam = params.get('produk')
  const products = useProducts()
  const shop = useShopSetting().data
  const createOrder = useCreateOrder()
  const schema = React.useMemo(() => makeOrderSchema(), [])
  const [submitted, setSubmitted] = React.useState(false)

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      type: params.get('jenis') === 'custom' ? 'CUSTOM' : 'PRODUK',
      items: [{ productId: '', quantity: 1 }],
      customerName: '',
      customerPhone: '',
      pickupDate: '',
      pickupTime: '',
      method: 'AMBIL_TOKO',
      deliveryAddress: '',
      cardMessage: '',
      referenceText: '',
      customFlowerType: '',
      customColor: '',
      customShape: '',
      customNotes: '',
      referenceFiles: [],
    },
  })
  const { register, control, watch, setValue, formState, trigger, getFieldState } = form
  const values = watch()
  const errors = formState.errors
  const itemRows = useFieldArray({ control, name: 'items' })

  // Isi produk otomatis dari ?produk=slug
  const paramProduct = products.data?.find((p) => p.slug === slugParam)
  React.useEffect(() => {
    if (paramProduct?.isAvailable && !form.getValues('items.0.productId')) {
      setValue('type', 'PRODUK')
      setValue('items.0.productId', paramProduct.id)
    }
  }, [paramProduct, setValue, form])

  // Validasi ulang tanggal saat jenis pesanan berganti (H+1 vs H+2)
  React.useEffect(() => {
    if (getFieldState('pickupDate').isTouched) trigger('pickupDate')
  }, [values.type, trigger, getFieldState])

  const lines: SelectedLine[] = (values.items ?? []).flatMap((item) => {
    const product = products.data?.find((p) => p.id === item.productId)
    return product ? [{ product, quantity: Number(item.quantity) || 1 }] : []
  })
  const total = values.type === 'CUSTOM' ? 0 : lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)
  const chosenIds = new Set((values.items ?? []).map((i) => i.productId).filter(Boolean))
  const availableCount = (products.data ?? []).filter((p) => p.isAvailable).length
  const canAddRow = itemRows.fields.length < Math.min(MAX_ORDER_ITEMS, availableCount)
  const bounds = pickupDateBounds(values.type ?? 'PRODUK')

  const onSubmit = (data: OrderFormValues) => {
    createOrder.mutate(data, {
      onSuccess: ({ code }) => {
        toast.success('Pesanan berhasil dikirim', { description: `Kode pesanan Anda ${code}.` })
        navigate(`/pesan/sukses/${code}`)
      },
      onError: (error) => {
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
    })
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
  const isCustom = values.type === 'CUSTOM'
  const refFilesError =
    (errors.referenceFiles as { message?: string } | undefined)?.message ??
    (Array.isArray(errors.referenceFiles) ? errors.referenceFiles.find((e) => e?.message)?.message : undefined)

  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Form Pemesanan"
        title="Pesan bunga Anda"
        description="Isi data di bawah ini. Setelah pesanan terkirim, Anda akan mendapat kode pesanan dan instruksi transfer DP."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <form id="order-form" onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-5 lg:col-span-8">
          <FormErrorSummary errors={errorList} />

          <Section step={1} title="Jenis Pesanan" icon={<Flower2 aria-hidden="true" />}>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <SegmentedControl
                  name="type"
                  aria-label="Jenis pesanan"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: 'PRODUK', label: 'Produk Siap Jadi', icon: <Package aria-hidden="true" />, description: 'Pilih dari katalog' },
                    { value: 'CUSTOM', label: 'Custom', icon: <Palette aria-hidden="true" />, description: 'Sesuai keinginan Anda' },
                  ]}
                />
              )}
            />

            {!isCustom ? (
              <>
                {paramProduct && !paramProduct.isAvailable && (
                  <p role="status" className="flex gap-2 rounded-xl border border-warning/30 bg-warning-container px-4 py-3 text-body-sm text-warning">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {paramProduct.name} sedang habis. Silakan pilih produk lain atau ajukan pesanan custom.
                  </p>
                )}
                {products.isPending ? (
                  <Skeleton className="h-12 w-full" />
                ) : (
                  <ul className="flex flex-col gap-4" aria-label="Produk yang dipesan">
                    {itemRows.fields.map((row, index) => {
                      const product = products.data?.find((p) => p.id === values.items?.[index]?.productId)
                      const rowErrors = errors.items?.[index]
                      const number = itemRows.fields.length > 1 ? ` ${index + 1}` : ''
                      return (
                        <li key={row.id} className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-low/70 p-3 sm:p-4">
                          <div className="flex items-end gap-2">
                            <Field id={`items.${index}.productId`} label={`Produk${number}`} required error={rowErrors?.productId?.message} className="min-w-0 flex-1">
                              {(fieldProps) => (
                                <Controller
                                  control={control}
                                  name={`items.${index}.productId`}
                                  render={({ field }) => (
                                    <SelectField
                                      {...fieldProps}
                                      ref={field.ref}
                                      value={field.value || undefined}
                                      onValueChange={field.onChange}
                                      onBlur={field.onBlur}
                                      placeholder="Pilih produk dari katalog"
                                      options={(products.data ?? []).map((p) => {
                                        const takenElsewhere = p.id !== field.value && chosenIds.has(p.id)
                                        return {
                                          value: p.id,
                                          disabled: !p.isAvailable || takenElsewhere,
                                          label: `${p.name} · ${formatRupiah(p.price)}${!p.isAvailable ? ' (Habis)' : takenElsewhere ? ' (sudah dipilih)' : ''}`,
                                        }
                                      })}
                                    />
                                  )}
                                />
                              )}
                            </Field>
                            {itemRows.fields.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => itemRows.remove(index)}
                                aria-label={`Hapus ${product?.name ?? `produk ${index + 1}`} dari pesanan`}
                                className="shrink-0 px-3 text-error hover:bg-error-container"
                              >
                                <Trash2 aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                          {product && (
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                              <div className="flex flex-1 gap-3">
                                <ProductImage src={product.imageUrls[0]} alt={product.name} width={200} sizes="80px" className="w-20 shrink-0 rounded-lg" />
                                <div className="min-w-0">
                                  <p className="text-title-md">{product.name}</p>
                                  <p className="text-body-sm text-on-surface-variant">{CATEGORY_LABEL[product.category]}</p>
                                  <div className="mt-1 flex flex-wrap items-center gap-2">
                                    <Price value={product.price} className="text-label-lg text-secondary" />
                                    <AvailabilityBadge available={product.isAvailable} />
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="text-label-lg">Jumlah</span>
                                <Controller
                                  control={control}
                                  name={`items.${index}.quantity`}
                                  render={({ field }) => (
                                    <QuantityStepper id={`items.${index}.quantity`} value={Number(field.value) || 1} onChange={field.onChange} min={1} max={99} label={product.name} />
                                  )}
                                />
                              </div>
                            </div>
                          )}
                          {rowErrors?.quantity?.message && <p className="text-body-sm text-error">{rowErrors.quantity.message}</p>}
                        </li>
                      )
                    })}
                  </ul>
                )}
                {(errors.items?.root?.message ?? errors.items?.message) && (
                  <p className="text-body-sm text-error" role="alert">
                    {errors.items?.root?.message ?? errors.items?.message}
                  </p>
                )}
                {!products.isPending && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canAddRow}
                      onClick={() => itemRows.append({ productId: '', quantity: 1 }, { focusName: `items.${itemRows.fields.length}.productId` })}
                    >
                      <Plus aria-hidden="true" />
                      Tambah produk lain
                    </Button>
                    <span className="text-body-sm text-on-surface-variant">
                      {itemRows.fields.length >= MAX_ORDER_ITEMS
                        ? `Maksimal ${MAX_ORDER_ITEMS} produk per pesanan.`
                        : 'Bisa memesan beberapa produk sekaligus.'}
                    </span>
                  </div>
                )}
                <p className="text-body-sm text-on-surface-variant">
                  Tidak menemukan yang cocok?{' '}
                  <Link to="/katalog" className="font-semibold text-secondary underline underline-offset-2">
                    Lihat katalog
                  </Link>{' '}
                  atau pilih <strong>Custom</strong>.
                </p>
              </>
            ) : (
              <>
                <Field id="customBaseCategory" label="Kategori dasar" required error={errors.customBaseCategory?.message}>
                  {(fieldProps) => (
                  <Controller
                    control={control}
                    name="customBaseCategory"
                    render={({ field }) => (
                      <SelectField
                        {...fieldProps}
                        ref={field.ref}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="Pilih kategori"
                        options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
                      />
                    )}
                  />
                  )}
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="customFlowerType" label="Jenis bunga" required error={errors.customFlowerType?.message}>
                    <Input {...register('customFlowerType')} placeholder="Contoh: mawar putih dan baby breath" />
                  </Field>
                  <Field id="customColor" label="Warna" required error={errors.customColor?.message}>
                    <Input {...register('customColor')} placeholder="Contoh: putih dan hijau sage" />
                  </Field>
                </div>
                <Field id="customShape" label="Bentuk & ukuran" optional error={errors.customShape?.message}>
                  <Input {...register('customShape')} placeholder="Contoh: buket bulat ukuran sedang" />
                </Field>
                <Field
                  id="customNotes"
                  label="Catatan desain"
                  optional
                  error={errors.customNotes?.message}
                  counter={`${values.customNotes?.length ?? 0}/1000`}
                >
                  <Textarea {...register('customNotes')} maxLength={1000} placeholder="Ceritakan desain yang Anda inginkan: kertas pembungkus, pita, tema, dan lainnya." />
                </Field>
                <p className="flex gap-2 rounded-xl bg-secondary-fixed/50 px-4 py-3 text-body-sm text-on-secondary-container">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  Pesanan custom minimal H+2. Kami akan mengirim estimasi harga lewat WhatsApp setelah pesanan masuk.
                </p>
              </>
            )}
          </Section>

          <Section step={2} title="Data Pemesan" icon={<Store aria-hidden="true" />}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="customerName" label="Nama lengkap" required error={errors.customerName?.message}>
                <Input {...register('customerName')} autoComplete="name" placeholder="Contoh: Nadia Putri" />
              </Field>
              <Field id="customerPhone" label="Nomor WhatsApp" required error={errors.customerPhone?.message} hint="Diawali 08 atau 62. Notifikasi pesanan dikirim ke nomor ini.">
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
              <Field id="pickupTime" label="Jam" required error={errors.pickupTime?.message} hint="Slot 08.00–20.00 WIB, setiap 30 menit.">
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
                      options={TIME_SLOTS.map((s) => ({ value: s, label: `${s} WIB` }))}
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

          <Section step={4} title="Ucapan & Referensi" icon={<Palette aria-hidden="true" />}>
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
        </form>

        <aside className="lg:col-span-4" aria-label="Ringkasan pesanan">
          <Summary values={values} lines={lines} total={total} pending={createOrder.isPending} />
        </aside>
      </div>

      {/* Bar kirim di HP */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 shadow-bar backdrop-blur md:hidden">
        <div className="container-page flex items-center gap-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="text-body-sm text-on-surface-variant">{isCustom ? 'Harga' : 'Total'}</p>
            {isCustom ? (
              <p className="text-label-lg text-secondary">Menunggu estimasi</p>
            ) : (
              <Price value={total} className="text-title-md text-primary" />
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
