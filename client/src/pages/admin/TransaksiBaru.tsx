import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Banknote, CreditCard, PenLine, QrCode, Save, Store } from 'lucide-react'
import { Field, FormErrorSummary } from '@/components/shared/field'
import { Price, RupiahInput } from '@/components/shared/misc'
import { QuantityStepper } from '@/components/shared/quantity-stepper'
import { SegmentedControl } from '@/components/shared/segmented-control'
import { SelectField } from '@/components/shared/select-field'
import { ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useAdminProducts, useCreateManualTransaction, useShopSetting } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/form-errors'
import { formatRupiah } from '@/lib/format'
import { dpAmount } from '@/lib/order-rules'
import { manualTransactionSchema, type ManualTransactionValues } from '@/lib/validation'

const DEFAULTS: ManualTransactionValues = {
  productId: undefined,
  customProductName: '',
  quantity: 1,
  unitPrice: 0,
  paymentMethod: 'TUNAI',
  paymentStatus: 'LUNAS',
  amountPaid: 0,
  customerName: '',
  customerPhone: '',
  notes: '',
  sendSummary: false,
}

export default function TransaksiBaru() {
  const navigate = useNavigate()
  const products = useAdminProducts()
  const dpPercent = useShopSetting().data?.dpPercent ?? 50
  const create = useCreateManualTransaction()
  const [source, setSource] = React.useState<'KATALOG' | 'LAIN'>('KATALOG')
  const [submitted, setSubmitted] = React.useState(false)
  const addAnother = React.useRef(false)

  const form = useForm<ManualTransactionValues>({
    resolver: zodResolver(manualTransactionSchema),
    mode: 'onTouched',
    defaultValues: DEFAULTS,
  })
  const { control, register, watch, setValue, formState } = form
  const errors = formState.errors
  const values = watch()
  const total = (Number(values.quantity) || 0) * (Number(values.unitPrice) || 0)

  // Isi DP 50% otomatis saat status DP dipilih
  React.useEffect(() => {
    if (values.paymentStatus === 'DP' && !form.getValues('amountPaid')) setValue('amountPaid', dpAmount(total, dpPercent))
  }, [values.paymentStatus, total, setValue, form, dpPercent])

  const switchSource = (next: 'KATALOG' | 'LAIN') => {
    setSource(next)
    if (next === 'LAIN') setValue('productId', undefined)
    else setValue('customProductName', '')
  }

  const onSubmit = (data: ManualTransactionValues) => {
    const payload = { ...data, amountPaid: data.paymentStatus === 'DP' ? data.amountPaid : undefined }
    create.mutate(payload, {
      onSuccess: ({ id, code, whatsappSent }) => {
        toast.success('Transaksi tersimpan', {
          description: `${code} · ${formatRupiah(total)}${data.sendSummary && whatsappSent ? ' · Ringkasan sedang dikirim ke WhatsApp' : ''}`,
          action: { label: 'Lihat', onClick: () => navigate(`/admin/pesanan/${id}`) },
        })
        setSubmitted(false)
        if (addAnother.current) {
          form.reset(DEFAULTS)
          setSource('KATALOG')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } else {
          navigate(`/admin/pesanan/${id}`)
        }
      },
      onError: (e) => {
        applyServerErrors(e, form.setError, ['productId', 'customProductName', 'quantity', 'unitPrice', 'amountPaid', 'customerName', 'customerPhone', 'notes'])
        toast.error('Transaksi gagal disimpan', { description: errorMessage(e) })
      },
    })
  }

  const submitWith = (another: boolean) => () => {
    addAnother.current = another
    form.handleSubmit(onSubmit, () => {
      setSubmitted(true)
      toast.error('Periksa kembali isian Anda')
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    })()
  }

  if (products.isError) {
    return <ErrorState error={products.error} onRetry={() => products.refetch()} retrying={products.isFetching} title="Daftar produk belum bisa dimuat" />
  }

  const errorList = submitted ? Object.values(errors).map((e) => e?.message).filter((m): m is string => !!m) : []

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate className="mx-auto flex max-w-3xl flex-col gap-5">
      <p className="text-body-md text-on-surface-variant">
        Catat penjualan langsung di toko atau lewat WhatsApp. Transaksi akan muncul di daftar pesanan dengan label <strong>Sumber: Manual</strong>.
      </p>
      <FormErrorSummary errors={errorList} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="size-5 text-secondary" aria-hidden="true" />
            Produk
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <SegmentedControl
            name="product-source"
            aria-label="Sumber produk"
            value={source}
            onChange={switchSource}
            options={[
              { value: 'KATALOG', label: 'Dari katalog' },
              { value: 'LAIN', label: 'Produk lain', icon: <PenLine aria-hidden="true" /> },
            ]}
          />
          {source === 'KATALOG' ? (
            products.isPending ? (
              <Skeleton className="h-12 w-full" />
            ) : (
              <Field id="productId" label="Pilih produk" required error={errors.customProductName?.message}>
                {(p) => (
                  <Controller
                    control={control}
                    name="productId"
                    render={({ field }) => (
                      <SelectField
                        {...p}
                        ref={field.ref}
                        value={field.value}
                        onBlur={field.onBlur}
                        onValueChange={(v) => {
                          field.onChange(v)
                          const product = products.data?.find((x) => x.id === v)
                          if (product) setValue('unitPrice', product.price, { shouldValidate: true })
                          form.clearErrors('customProductName')
                        }}
                        placeholder="Pilih produk"
                        options={(products.data ?? []).map((x) => ({
                          value: x.id,
                          label: `${x.name} · ${formatRupiah(x.price)}${x.isAvailable ? '' : ' (Habis)'}`,
                        }))}
                      />
                    )}
                  />
                )}
              </Field>
            )
          ) : (
            <Field id="customProductName" label="Nama produk" required error={errors.customProductName?.message}>
              <Input {...register('customProductName')} placeholder="Contoh: Buket Bunga Matahari 3 Tangkai" />
            </Field>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="quantity">Jumlah</Label>
              <Controller
                control={control}
                name="quantity"
                render={({ field }) => (
                  <QuantityStepper id="quantity" value={Number(field.value) || 1} onChange={field.onChange} min={1} max={999} label="produk" className="w-fit" />
                )}
              />
              {errors.quantity?.message && <p className="text-body-sm text-error">{errors.quantity.message}</p>}
            </div>
            <Field id="unitPrice" label="Harga satuan" required error={errors.unitPrice?.message} hint="Terisi otomatis dari produk, bisa disesuaikan.">
              {(p) => (
                <Controller
                  control={control}
                  name="unitPrice"
                  render={({ field }) => <RupiahInput {...p} ref={field.ref} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
                />
              )}
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-on-primary" aria-live="polite">
            <span className="text-label-lg">Total</span>
            <Price value={total} className="text-headline-sm" />
          </div>
          <p className="-mt-3 text-body-sm text-on-surface-variant">Total dihitung otomatis dari jumlah × harga satuan.</p>

          <Field id="notes" label="Catatan komposisi bunga" optional error={errors.notes?.message} counter={`${values.notes?.length ?? 0}/1000`}>
            <Textarea {...register('notes')} maxLength={1000} rows={3} placeholder="Contoh: mawar merah 12 tangkai, baby breath, pita satin merah" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Banknote className="size-5 text-secondary" aria-hidden="true" />
            Pembayaran
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-label-lg">Metode bayar</span>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <SegmentedControl
                  name="paymentMethod"
                  aria-label="Metode bayar"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: 'TUNAI', label: 'Tunai', icon: <Banknote aria-hidden="true" /> },
                    { value: 'TRANSFER', label: 'Transfer', icon: <CreditCard aria-hidden="true" /> },
                    { value: 'QRIS', label: 'QRIS', icon: <QrCode aria-hidden="true" /> },
                  ]}
                />
              )}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label-lg">Status pembayaran</span>
            <Controller
              control={control}
              name="paymentStatus"
              render={({ field }) => (
                <SegmentedControl
                  name="paymentStatus"
                  aria-label="Status pembayaran"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: 'LUNAS', label: 'Lunas' },
                    { value: 'DP', label: 'DP' },
                    { value: 'MENUNGGU_PEMBAYARAN', label: 'Belum bayar' },
                  ]}
                />
              )}
            />
            <p className="text-body-sm text-on-surface-variant">
              {values.paymentStatus === 'LUNAS'
                ? 'Transaksi Lunas langsung masuk ke pendapatan dan berstatus Selesai.'
                : values.paymentStatus === 'DP'
                  ? 'Nominal DP masuk ke pendapatan. Nama pelanggan wajib diisi.'
                  : 'Tidak masuk pendapatan sampai pembayaran dicatat.'}
            </p>
          </div>
          {values.paymentStatus === 'DP' && (
            <Field id="amountPaid" label="Nominal DP diterima" required error={errors.amountPaid?.message}>
              {(p) => (
                <Controller
                  control={control}
                  name="amountPaid"
                  render={({ field }) => <RupiahInput {...p} ref={field.ref} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
                />
              )}
            </Field>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pelanggan</CardTitle>
          <CardDescription>Opsional untuk pembeli di tempat, wajib bila pembayaran DP.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="customerName"
              label="Nama pelanggan"
              required={values.paymentStatus === 'DP'}
              optional={values.paymentStatus !== 'DP'}
              error={errors.customerName?.message}
            >
              <Input {...register('customerName')} autoComplete="off" placeholder="Contoh: Bu Rina" />
            </Field>
            <Field id="customerPhone" label="Nomor WhatsApp" optional={!values.sendSummary} required={values.sendSummary} error={errors.customerPhone?.message}>
              <Input {...register('customerPhone')} type="tel" inputMode="tel" autoComplete="off" placeholder="0812 3456 7890" />
            </Field>
          </div>
          <div className="flex items-start gap-3">
            <Controller
              control={control}
              name="sendSummary"
              render={({ field }) => (
                <Checkbox id="sendSummary" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
              )}
            />
            <Label htmlFor="sendSummary" className="cursor-pointer font-semibold leading-snug">
              Kirim ringkasan transaksi ke WhatsApp pelanggan
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="lg" onClick={submitWith(true)} disabled={create.isPending}>
          Simpan & Tambah Lagi
        </Button>
        <Button type="button" variant="secondary" size="lg" onClick={submitWith(false)} loading={create.isPending} loadingText="Menyimpan...">
          <Save aria-hidden="true" />
          Simpan Transaksi
        </Button>
      </div>
    </form>
  )
}
