// Wizard pesanan custom 3 langkah (docs/SPEK-CUSTOM.md, desain "Pesan custom").
// Hanya buket bunga yang memilih bunga & warna di langkah 2; jenis lain dari langkah 1 langsung ke langkah 3.
// Langkah aktif ada di URL (?langkah=1|2|3) sehingga tombol kembali browser berjalan wajar.
// Pilihan tersimpan di draf; langkah 3 memasukkan draf ke keranjang pesanan.
import * as React from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, ChevronLeft, X } from 'lucide-react'
import { toast } from 'sonner'
import { WizardSteps } from '@/components/order/custom-parts'
import { StepDetails, StepFlowers, StepKind, type StepProps } from '@/components/order/custom-steps'
import { ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCustomOptions, useShopSetting } from '@/hooks/queries'
import { cart, detailErrors, draftEstimate, isStep1Done, isStep2Done, pruneDraft, useCustomDraft, useOrderCart, type DetailErrors } from '@/lib/custom-draft'
import { formatPriceRangeShort } from '@/lib/custom-estimate'
import { CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL } from '@/lib/labels'
import { useStaticSeo } from '@/lib/seo'
import { MAX_CUSTOM_ITEMS, needsFlowerStep } from '@/lib/types'

type Step = 1 | 2 | 3

function parseStep(value: string | null): Step {
  return value === '2' ? 2 : value === '3' ? 3 : 1
}

function focusFirstInvalid() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"]')
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el?.focus({ preventScroll: true })
  })
}

export default function PesanCustom() {
  useStaticSeo('/pesan/custom')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const requested = parseStep(params.get('langkah'))
  const options = useCustomOptions()
  const whatsapp = useShopSetting().data?.whatsappAdmin
  const { draft, update } = useCustomDraft()
  const orderCart = useOrderCart()
  const editing = orderCart.editing !== null
  const [errors, setErrors] = React.useState<StepProps['errors']>({})
  const [detailErr, setDetailErr] = React.useState<DetailErrors>({})
  const [removedNotice, setRemovedNotice] = React.useState(false)

  // Mode ubah hanya bila dibuka dari tombol "Ubah" di halaman pesanan (?ubah=1). Masuk dari tautan lain = rangkaian baru.
  React.useEffect(() => {
    if (!params.has('ubah')) cart.startNewCustom()
    // Hanya saat halaman pertama dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Langkah yang belum boleh dibuka (misalnya dari tautan lama) dialihkan ke langkah yang belum lengkap
  const flowerStep = !isStep1Done(draft) || needsFlowerStep(draft.kind)
  const step: Step = requested >= 2 && !isStep1Done(draft) ? 1 : requested === 2 && !flowerStep ? 3 : requested === 3 && !isStep2Done(draft) ? 2 : requested
  const setStepParam = React.useCallback(
    (n: Step, replace = false) =>
      setParams(
        (p) => {
          p.set('langkah', String(n))
          return p
        },
        { replace },
      ),
    [setParams],
  )
  React.useEffect(() => {
    if (step !== requested) setStepParam(step, true)
  }, [step, requested, setStepParam])

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setErrors({})
    setDetailErr({})
    // Peringatan dari langkah sebelumnya (misalnya "Maksimal 3 warna") tidak relevan lagi
    toast.dismiss()
  }, [step])

  // Bunga/warna yang dinonaktifkan admin sejak draf dibuat dibuang dari pilihan
  React.useEffect(() => {
    if (!options.data) return
    const patch = pruneDraft(draft, options.data)
    if (patch) {
      update(patch)
      setRemovedNotice(true)
    }
  }, [options.data, draft, update])

  const estimate = draftEstimate(draft, options.data)
  const go = (next: Step) => setStepParam(next)

  // ← mundur satu langkah (langkah 1: ke halaman pesan); Tutup langsung ke halaman pesan. Draf tetap tersimpan.
  const close = () => navigate('/pesan')
  const back = () => (step === 3 && !flowerStep ? go(1) : step > 1 ? go((step - 1) as Step) : close())

  const next = () => {
    const e: StepProps['errors'] = {}
    if (step === 1) {
      if (!draft.kind || draft.kind === 'DEKORASI') e.kind = 'Pilih jenis rangkaian.'
      if (!draft.size) e.size = 'Pilih ukuran rangkaian.'
    } else {
      if (draft.flowerIds.length === 0) e.flowers = 'Pilih minimal satu bunga.'
      if (draft.colorIds.length === 0) e.colors = 'Pilih minimal satu warna.'
    }
    setErrors(e)
    if (Object.keys(e).length > 0) return focusFirstInvalid()
    // Papan, standing flower, bunga meja, dan buket uang tidak memilih bunga: langsung ke detail
    go(step === 1 && draft.kind && draft.kind !== 'DEKORASI' && !needsFlowerStep(draft.kind) ? 3 : ((step + 1) as Step))
  }

  const full = !editing && orderCart.customItems.length >= MAX_CUSTOM_ITEMS
  const addToOrder = (then: 'pesan' | 'katalog') => {
    if (full) {
      toast.error(`Maksimal ${MAX_CUSTOM_ITEMS} rangkaian custom per pesanan`, {
        description: 'Hapus salah satu rangkaian di halaman pesanan untuk menambah yang baru.',
      })
      return
    }
    const e = detailErrors(draft)
    setDetailErr(e)
    if (Object.keys(e).length > 0) return focusFirstInvalid()
    if (!cart.commitDraft()) return go(flowerStep ? 2 : 1)
    if (then === 'pesan') {
      navigate('/pesan')
    } else {
      toast.success(editing ? 'Rangkaian custom diperbarui' : 'Rangkaian custom ditambahkan ke pesanan', {
        description: 'Pilih produk lain dari katalog, lalu buka halaman Pesan untuk mengirim.',
        action: { label: 'Lihat pesanan', onClick: () => navigate('/pesan') },
      })
      navigate('/katalog')
    }
  }

  // Ringkasan di bar bawah
  const chosenKind = draft.kind && draft.kind !== 'DEKORASI' ? draft.kind : undefined
  const barCaption =
    step === 1
      ? [chosenKind && CUSTOM_KIND_LABEL[chosenKind], draft.size && CUSTOM_SIZE_LABEL[draft.size]].filter(Boolean).join(' · ') || 'Pilih jenis dan ukuran'
      : `${draft.flowerIds.length} bunga · ${draft.colorIds.length} warna`
  const barValue = estimate ? formatPriceRangeShort(estimate) : '-'

  let body: React.ReactNode
  if (options.isPending) {
    body = (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat pilihan rangkaian">
        <Skeleton className="h-12 w-3/4" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    )
  } else if (options.isError) {
    body = <ErrorState error={options.error} onRetry={() => options.refetch()} retrying={options.isFetching} title="Pilihan rangkaian belum bisa dimuat" />
  } else {
    const props = { draft, update, options: options.data, errors }
    body =
      step === 1 ? (
        <StepKind {...props} whatsapp={whatsapp} />
      ) : step === 2 ? (
        <StepFlowers {...props} estimate={estimate} removedNotice={removedNotice} />
      ) : (
        <StepDetails draft={draft} update={update} options={options.data} estimate={estimate} errors={detailErr} onEdit={() => go(flowerStep ? 2 : 1)} />
      )
  }

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#wizard"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface-container-lowest focus:px-4 focus:py-2"
      >
        Lompat ke konten
      </a>
      <header className="sticky top-0 z-30 bg-primary text-on-primary shadow-header">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-2 sm:px-4">
          <button
            type="button"
            onClick={back}
            aria-label={step > 1 ? 'Kembali ke langkah sebelumnya' : 'Kembali ke halaman pesan'}
            className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-on-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-primary"
          >
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <p className="min-w-0 flex-1 truncate text-title-md">{editing ? 'Ubah rangkaian custom' : 'Pesan custom'}</p>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup, kembali ke halaman pesan"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-label-lg transition-colors hover:bg-on-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-primary"
          >
            <X className="size-5" aria-hidden="true" />
            Tutup
          </button>
        </div>
      </header>

      <main id="wizard" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-40 pt-5 sm:px-6 md:pt-8">
        <WizardSteps step={step} skipFlowers={!flowerStep} />
        <div key={step} className="animate-fade-up">
          {body}
        </div>
      </main>

      {options.isSuccess && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 shadow-bar backdrop-blur">
          <div className="mx-auto max-w-5xl px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
            {step < 3 ? (
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1" aria-live="polite">
                  {step === 1 ? (
                    // Langkah 1: cukup pilihan yang sudah dibuat, perkiraan harga baru muncul di langkah 2
                    <p className="truncate text-title-md text-primary">{barCaption}</p>
                  ) : (
                    <>
                      <p className="truncate text-body-sm text-on-surface-variant">{barCaption}</p>
                      <p className="truncate text-title-md tabular-nums text-primary">{barValue}</p>
                    </>
                  )}
                </div>
                <Button type="button" size="lg" onClick={next} className="shrink-0">
                  Lanjut
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
                <Button type="button" size="lg" onClick={() => addToOrder('pesan')} className="w-full sm:flex-1">
                  {editing ? 'Simpan ke pesanan' : 'Tambah ke pesanan'}
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={() => addToOrder('katalog')} className="w-full sm:flex-1">
                  {editing ? 'Simpan lalu pilih produk lain' : 'Tambah lalu pilih produk lain'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
