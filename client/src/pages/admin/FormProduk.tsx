import * as React from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { ArrowLeft, ExternalLink, PackageX, Save, Star, Trash2, X } from 'lucide-react'
import { DeleteProductDialog } from '@/components/admin/delete-product-dialog'
import { Field, FormErrorSummary } from '@/components/shared/field'
import { FilterChip } from '@/components/shared/filter-chip'
import { ImageUpload } from '@/components/shared/image-upload'
import { RupiahInput } from '@/components/shared/misc'
import { SelectField } from '@/components/shared/select-field'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useAdminProduct, useProductMutations } from '@/hooks/queries'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/form-errors'
import { imageUrl } from '@/lib/images'
import { CATEGORY_LABEL, OCCASION_LABEL } from '@/lib/labels'
import { CATEGORIES, OCCASIONS, type Product } from '@/lib/types'
import { slugify } from '@/lib/utils'
import { productFormSchema, type ProductFormValues } from '@/lib/validation'

const MAX_IMAGES = 6

function ProductForm({ product }: { product?: Product & { orderCount: number } }) {
  const navigate = useNavigate()
  const { create, update } = useProductMutations()
  const [submitted, setSubmitted] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const editing = !!product
  const mutation = editing ? update : create

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: 'onTouched',
    defaultValues: {
      name: product?.name ?? '',
      category: product?.category,
      occasions: product?.occasions ?? [],
      price: product?.price ?? 0,
      description: product?.description ?? '',
      imageUrls: product?.imageUrls ?? [],
      newImages: [],
      isAvailable: product?.isAvailable ?? true,
      isPublished: product?.isPublished ?? true,
    },
  })
  const { control, register, watch, formState, setValue } = form
  const errors = formState.errors
  const values = watch()

  const onSubmit = (data: ProductFormValues) => {
    const onError = (e: unknown) => {
      applyServerErrors(e, form.setError, ['name', 'category', 'occasions', 'price', 'description', 'newImages'])
      toast.error('Produk gagal disimpan', { description: errorMessage(e) })
    }
    if (editing) {
      update.mutate(
        { id: product.id, values: data },
        {
          onSuccess: (saved) => {
            toast.success('Produk disimpan', { description: saved.name })
            form.reset({ ...data, imageUrls: saved.imageUrls, newImages: [] })
            setSubmitted(false)
          },
          onError,
        },
      )
    } else {
      create.mutate(data, {
        onSuccess: (saved) => {
          toast.success('Produk ditambahkan', { description: saved.name })
          navigate('/admin/produk')
        },
        onError,
      })
    }
  }

  const onInvalid = () => {
    setSubmitted(true)
    toast.error('Periksa kembali isian produk')
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }

  const errorList = submitted
    ? [errors.name, errors.category, errors.occasions, errors.price, errors.description, errors.newImages]
        .map((e) => e?.message)
        .filter((m): m is string => !!m)
    : []

  const removeExisting = (url: string) => setValue('imageUrls', values.imageUrls.filter((u) => u !== url), { shouldDirty: true, shouldValidate: submitted })
  const makeCover = (url: string) => setValue('imageUrls', [url, ...values.imageUrls.filter((u) => u !== url)], { shouldDirty: true })

  const saveButton = (
    <Button type="submit" form="product-form" variant="secondary" loading={mutation.isPending} loadingText="Menyimpan...">
      <Save aria-hidden="true" />
      Simpan Produk
    </Button>
  )

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost">
          <Link to="/admin/produk">
            <ArrowLeft aria-hidden="true" />
            Kembali
          </Link>
        </Button>
        <div className="flex gap-2">
          {editing && product.isPublished && (
            <Button asChild variant="outline">
              <Link to={`/produk/${product.slug}`} target="_blank" aria-label="Lihat di katalog">
                <ExternalLink aria-hidden="true" />
                <span className="hidden sm:inline">Lihat di Katalog</span>
              </Link>
            </Button>
          )}
          {saveButton}
        </div>
      </div>

      <form id="product-form" onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-5">
        <FormErrorSummary errors={errorList} />

        <Card>
          <CardHeader>
            <CardTitle>Informasi Produk</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field
              id="name"
              label="Nama produk"
              required
              error={errors.name?.message}
              counter={`${values.name.length}/80`}
              hint={values.name ? `Alamat halaman: /produk/${slugify(values.name) || '...'}` : 'Slug dibuat otomatis dari nama.'}
            >
              <Input {...register('name')} maxLength={80} placeholder="Contoh: Buket Mawar Merah Wisuda Elegan" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="category" label="Kategori" required error={errors.category?.message}>
                {(p) => (
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <SelectField
                        {...p}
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
              <Field id="price" label="Harga" required error={errors.price?.message} hint="Minimal Rp 10.000, kelipatan Rp 1.000.">
                {(p) => (
                  <Controller
                    control={control}
                    name="price"
                    render={({ field }) => <RupiahInput {...p} ref={field.ref} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
                  />
                )}
              </Field>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-label-lg" id="occasions-label">
                Cocok untuk acara<span className="text-error" aria-hidden="true">*</span>
              </span>
              <Controller
                control={control}
                name="occasions"
                render={({ field }) => (
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-labelledby="occasions-label"
                    aria-invalid={errors.occasions ? true : undefined}
                    aria-describedby={errors.occasions ? 'occasions-error' : undefined}
                  >
                    {OCCASIONS.map((o) => {
                      const selected = field.value.includes(o)
                      return (
                        <FilterChip
                          key={o}
                          selected={selected}
                          onClick={() => field.onChange(selected ? field.value.filter((x) => x !== o) : [...field.value, o])}
                        >
                          {OCCASION_LABEL[o]}
                        </FilterChip>
                      )
                    })}
                  </div>
                )}
              />
              {errors.occasions?.message && (
                <p id="occasions-error" role="alert" className="text-body-sm text-error">
                  {errors.occasions.message}
                </p>
              )}
            </div>
            <Field id="description" label="Deskripsi" required error={errors.description?.message} counter={`${values.description.length}/2000`}>
              <Textarea {...register('description')} rows={5} maxLength={2000} placeholder="Jelaskan isi buket, jumlah tangkai, warna kertas, dan momen yang cocok." />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gambar Produk</CardTitle>
            <CardDescription>Gambar pertama menjadi foto sampul. Maksimal {MAX_IMAGES} gambar, otomatis dikompres ke WebP.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {values.imageUrls.length > 0 && (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Gambar tersimpan">
                {values.imageUrls.map((url, i) => (
                  <li key={url.slice(-48) + i} className="relative aspect-square overflow-hidden rounded-xl border border-outline-variant bg-surface-container">
                    <img src={imageUrl(url, 320, false)} alt={`Gambar produk ${i + 1}`} loading="lazy" decoding="async" className="size-full object-contain" />
                    {i === 0 ? (
                      <span className="absolute left-1 top-1 rounded-full bg-primary px-2 py-0.5 text-label-md text-on-primary">Sampul</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => makeCover(url)}
                        aria-label={`Jadikan gambar ${i + 1} sebagai sampul`}
                        className="absolute left-1 top-1 flex size-11 items-center justify-center rounded-full bg-surface-container-lowest/90 text-primary hover:bg-surface-container-lowest"
                      >
                        <Star className="size-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeExisting(url)}
                      aria-label={`Hapus gambar ${i + 1}`}
                      className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-primary/80 text-on-primary hover:bg-primary"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Controller
              control={control}
              name="newImages"
              render={({ field }) => (
                <ImageUpload
                  id="newImages"
                  files={field.value}
                  onChange={field.onChange}
                  max={MAX_IMAGES}
                  existingCount={values.imageUrls.length}
                  invalid={!!errors.newImages}
                  describedBy={errors.newImages ? 'newImages-error' : undefined}
                />
              )}
            />
            {errors.newImages?.message && (
              <p id="newImages-error" role="alert" className="text-body-sm text-error">
                {errors.newImages.message}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-outline-variant p-4">
              <div>
                <Label htmlFor="isAvailable">Stok tersedia</Label>
                <p className="text-body-sm text-on-surface-variant">Bila dimatikan, produk tampil dengan label Habis dan tombol Pesan nonaktif.</p>
              </div>
              <Controller control={control} name="isAvailable" render={({ field }) => <Switch id="isAvailable" checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-outline-variant p-4">
              <div>
                <Label htmlFor="isPublished">Tampilkan di katalog</Label>
                <p className="text-body-sm text-on-surface-variant">Matikan untuk menyembunyikan produk tanpa menghapusnya.</p>
              </div>
              <Controller
                control={control}
                name="isPublished"
                render={({ field }) => (
                  <Switch
                    id="isPublished"
                    checked={field.value}
                    onCheckedChange={(v) => {
                      field.onChange(v)
                      if (submitted) form.trigger('newImages')
                    }}
                  />
                )}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {editing ? (
            <Button type="button" variant="ghost" className="text-error hover:bg-error-container" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden="true" />
              Hapus Produk
            </Button>
          ) : (
            <span />
          )}
          {saveButton}
        </div>
      </form>

      {editing && (
        <DeleteProductDialog
          product={deleting ? product : null}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate('/admin/produk')}
        />
      )}
    </div>
  )
}

export default function FormProduk() {
  const { id } = useParams()
  const query = useAdminProduct(id)

  if (!id) return <ProductForm />
  if (query.isPending) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-5" aria-busy="true" aria-label="Memuat produk">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    )
  }
  if (query.isError) {
    return query.error instanceof ApiError && query.error.code === 'NOT_FOUND' ? (
      <EmptyState
        icon={<PackageX aria-hidden="true" />}
        title="Produk tidak ditemukan"
        description="Produk mungkin sudah dihapus."
        action={
          <Button asChild>
            <Link to="/admin/produk">Kembali ke Daftar Produk</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Produk belum bisa dimuat" />
    )
  }
  return <ProductForm key={query.data.id} product={query.data} />
}
