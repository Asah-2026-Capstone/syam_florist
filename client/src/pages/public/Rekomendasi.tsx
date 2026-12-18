import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Flower2, Info, Lightbulb, Palette, RotateCcw, SearchX, Send, ShoppingBag, Sparkles, Wallet } from 'lucide-react'
import { FlowerArt, toFlowerKind } from '@/components/order/flowers'
import { ProductCard } from '@/components/product/product-card'
import { ProductImage } from '@/components/product/product-image'
import { Field } from '@/components/shared/field'
import { ChipRow, FilterChip } from '@/components/shared/filter-chip'
import { PageHeader, Price } from '@/components/shared/misc'
import { AvailabilityBadge } from '@/components/shared/status-badge'
import { revealProps, useReveal } from '@/hooks/use-reveal'
import { cart } from '@/lib/custom-draft'
import { CATEGORY_LABEL } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useAiRecommendation, useProducts } from '@/hooks/queries'
import { useStaticSeo } from '@/lib/seo'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { OCCASION_KEYWORDS } from '@shared/occasion-keywords'
import type { AiCustomSuggestion, AiRecommendationResult, AiRecommendedProduct, Occasion } from '@/lib/types'
import { aiQuestionSchema, type AiQuestionValues } from '@/lib/validation'

const QUICK = [
  { label: 'Wisuda', question: 'Mau cari buket buat teman wisuda, budget 400rb' },
  { label: 'Sidang', question: 'Bunga yang cocok untuk teman yang sidang skripsi' },
  { label: 'Pernikahan', question: 'Bunga untuk hadiah pernikahan sahabat' },
  { label: 'Ulang Tahun', question: 'Kado ulang tahun buat ibu, budget 350rb' },
  { label: 'Romantis', question: 'Bunga untuk dinner bersama pacar' },
  { label: 'Penyemangat', question: 'Sahabat sedang dirawat di rumah sakit' },
  { label: 'Duka Cita', question: 'Mau kirim karangan bunga ke rumah duka' },
  { label: 'Peresmian', question: 'Kantor teman buka cabang baru' },
]

function LoadingState() {
  const [seconds, setSeconds] = React.useState(0)
  React.useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex flex-col gap-4" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-4">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Sparkles className="size-5 animate-pulse" aria-hidden="true" />
        </span>
        <div>
          <p className="text-label-lg text-primary">Asisten sedang mencarikan produk untuk Anda...</p>
          <p className="text-body-sm text-on-surface-variant">
            {seconds < 6 ? 'Biasanya hanya beberapa detik.' : 'Masih memproses, mohon tunggu sebentar lagi.'}
          </p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="mt-2 h-24 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

function FailedState({ error, question, onRetry }: { error: unknown; question: string; onRetry: () => void }) {
  const occasion = OCCASION_KEYWORDS.find(([, re]) => re.test(question.toLowerCase()))?.[0]
  const fallback = useProducts(occasion ? { occasion } : {})
  const items = (fallback.data ?? []).filter((p) => p.isAvailable).slice(0, 4)
  return (
    <div className="flex flex-col gap-6">
      <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-outline-variant bg-secondary-fixed/40 px-6 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-surface-container-lowest text-secondary">
          <Flower2 className="size-7" aria-hidden="true" />
        </span>
        <p className="max-w-lg text-body-lg text-on-surface">{errorMessage(error)}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link to={occasion ? `/katalog?acara=${occasion}` : '/katalog'}>Jelajahi Katalog</Link>
          </Button>
          <Button variant="outline" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            Coba Lagi
          </Button>
        </div>
      </div>
      {items.length > 0 && (
        <section aria-labelledby="fallback-title">
          <h2 id="fallback-title" className="mb-1 font-display text-headline-sm">
            Pilihan dari katalog kami
          </h2>
          <p className="mb-4 text-body-sm text-on-surface-variant">Menampilkan produk sesuai acara.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {items.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/**
 * Satu kartu rekomendasi: makna bunga di bagian atas, lalu foto, nama, harga,
 * alasan cocok, dan tombol. Tanpa teks Gemini, bagian atas menampilkan deskripsi produk.
 */
function RecommendationCard({ item, index }: { item: AiRecommendedProduct; index: number }) {
  const { product: p } = item
  const [revealRef, shown] = useReveal<HTMLElement>()
  const soldOut = !p.isAvailable
  const top = item.meaning ?? item.description
  return (
    <article
      ref={revealRef}
      {...revealProps(shown, index * 90)}
      className="flex flex-col overflow-hidden rounded-[1.5rem] border border-gold/25 bg-surface-container-lowest shadow-card"
    >
      <header className="flex flex-col gap-2 border-b border-gold/20 bg-gold-pale/40 px-5 pb-4 pt-5">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-label-md text-on-primary">{index + 1}</span>
          <span className="text-label-md uppercase tracking-[0.12em] text-gold-deep">{item.meaning ? 'Makna bunga' : 'Tentang produk'}</span>
        </div>
        <p className={cn('font-display text-[19px] leading-snug text-primary', item.meaning ? 'italic' : 'line-clamp-4 text-[17px]')}>
          {top}
        </p>
      </header>

      <Link to={`/produk/${p.slug}`} className="group flex flex-col gap-3 p-4 pb-0 focus-visible:ring-offset-0">
        <div className="relative">
          <ProductImage
            src={p.imageUrls[0]}
            alt={p.name}
            sizes="(min-width: 768px) 30vw, 90vw"
            className="aspect-[4/3] rounded-[1rem]"
            imgClassName={cn('transition-transform duration-700 ease-standard group-hover:scale-[1.04]', soldOut && 'grayscale opacity-60')}
          />
          <AvailabilityBadge available={p.isAvailable} className="absolute bottom-3 left-3 shadow-card" />
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="font-display text-[15px] italic text-gold-deep">{CATEGORY_LABEL[p.category]}</p>
          <h3 className="line-clamp-2 font-display text-[21px] font-semibold leading-tight text-primary group-hover:underline group-hover:underline-offset-4">
            {p.name}
          </h3>
          <Price value={p.price} className="pt-1 text-title-md text-secondary" />
        </div>
      </Link>

      {item.reason && (
        <p className="mx-4 mt-3 flex gap-2 rounded-xl bg-primary-fixed/40 p-3 text-body-sm text-on-surface">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <strong className="font-bold">Kenapa cocok: </strong>
            {item.reason}
          </span>
        </p>
      )}

      <div className="mt-auto grid grid-cols-2 gap-2 p-4">
        <Button asChild variant="outline" size="sm">
          <Link to={`/produk/${p.slug}`}>Lihat Detail</Link>
        </Button>
        {soldOut ? (
          <Button variant="outline" size="sm" disabled aria-label={`${p.name} sedang habis`}>
            Stok Habis
          </Button>
        ) : (
          <Button asChild variant="secondary" size="sm">
            <Link to={`/pesan?produk=${p.slug}`} aria-label={`Pesan ${p.name}`}>
              <ShoppingBag aria-hidden="true" />
              Pesan
            </Link>
          </Button>
        )}
      </div>
    </article>
  )
}

/**
 * Saran merangkai buket custom karena pertanyaan menyebut nama bunga.
 * Tombolnya membuka wizard custom langkah 2 dengan bunga (dan warnanya) sudah terpilih, 1 tangkai per bunga.
 */
function CustomSuggestionCard({ custom, occasion }: { custom: AiCustomSuggestion; occasion: Occasion | null }) {
  const navigate = useNavigate()
  const hasFlowers = custom.flowers.length > 0
  const start = () => {
    cart.startBouquetWith(
      custom.flowers.map((f) => ({ flowerId: f.id, colorId: f.color.id, quantity: 1 })),
      occasion ?? undefined,
    )
    navigate('/pesan/custom?langkah=2')
  }
  return (
    <section
      aria-labelledby="custom-suggestion-title"
      className="flex flex-col gap-4 overflow-hidden rounded-[1.5rem] border border-gold/25 bg-surface-container-lowest p-5 shadow-card md:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-pale text-gold-deep">
          <Palette className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="custom-suggestion-title" className="font-display text-[22px] font-semibold leading-tight text-primary">
            {hasFlowers ? 'Rangkai buket sesuai keinginan' : 'Bunga belum tersedia'}
          </h2>
          <p className="text-body-md text-on-surface-variant">{custom.message}</p>
        </div>
      </div>

      {hasFlowers && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {custom.flowers.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-2xl border border-outline-variant bg-gold-pale/30 p-3">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-surface-container-lowest">
                <FlowerArt kind={toFlowerKind(f.illustrationKey)} color={f.color.hex} className="size-11" />
              </span>
              <div className="flex min-w-0 flex-col">
                <p className="font-display text-[18px] font-semibold leading-tight text-primary">{f.name}</p>
                <p className="text-body-sm italic text-gold-deep">{f.meaning}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-body-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-3 rounded-full border border-outline-variant" style={{ backgroundColor: f.color.hex }} aria-hidden="true" />
                    {f.color.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <Price value={f.pricePerStem} className="font-semibold text-secondary" />
                    /tangkai
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {hasFlowers ? (
          <Button onClick={start} className="sm:w-fit">
            <Flower2 aria-hidden="true" />
            Rangkai Buket Custom
          </Button>
        ) : (
          <Button asChild className="sm:w-fit">
            <Link to="/pesan/custom">
              <Flower2 aria-hidden="true" />
              Lihat Pesanan Custom
            </Link>
          </Button>
        )}
        {hasFlowers && <p className="text-body-sm text-on-surface-variant">Warna dan jumlah tangkai bisa diubah di langkah berikutnya.</p>}
      </div>
    </section>
  )
}

function Result({ result }: { result: AiRecommendationResult }) {
  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      <div className="flex gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <p className="self-center text-body-lg text-on-surface">{result.intro}</p>
      </div>
      {result.custom && <CustomSuggestionCard custom={result.custom} occasion={result.occasion} />}
      {result.overBudget && (
        <p className="flex gap-2 rounded-xl bg-secondary-fixed/40 p-3 text-body-sm text-on-surface">
          <Wallet className="mt-0.5 size-4 shrink-0 text-secondary" aria-hidden="true" />
          <span>
            Harga di bawah ini melebihi anggaran Anda. Untuk anggaran yang lebih pas, coba{' '}
            <Link to="/pesan/custom" className="font-semibold text-secondary underline underline-offset-2">
              pesan rangkaian custom
            </Link>
            .
          </span>
        </p>
      )}
      {result.items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {result.items.map((item, i) => (
            <RecommendationCard key={item.product.id} item={item} index={i} />
          ))}
        </div>
      ) : result.custom ? null : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-outline-variant px-6 py-10 text-center">
          <Flower2 className="size-8 text-secondary" aria-hidden="true" />
          <p className="max-w-md text-body-md text-on-surface-variant">Kami bisa merangkai bunga khusus untuk momen ini sesuai keinginan Anda.</p>
          <Button asChild>
            <Link to="/pesan/custom">Pesan Custom</Link>
          </Button>
        </div>
      )}
      {result.items.length > 0 && result.occasion && (
        <Button asChild variant="outline" className="self-start">
          <Link to={`/katalog?acara=${result.occasion}`}>Lihat semua produk {result.eventLabel}</Link>
        </Button>
      )}
      <p className="flex gap-2 text-body-sm text-on-surface-variant">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {result.note}
          {result.generated && ' Teks penjelasan ditulis oleh AI (Gemini).'}
        </span>
      </p>
    </div>
  )
}

export default function Rekomendasi() {
  useStaticSeo('/rekomendasi')
  const [params] = useSearchParams()
  const mutation = useAiRecommendation()
  const [lastQuestion, setLastQuestion] = React.useState('')
  const resultRef = React.useRef<HTMLDivElement>(null)
  const form = useForm<AiQuestionValues>({
    resolver: zodResolver(aiQuestionSchema),
    defaultValues: { question: params.get('q') ?? '' },
    mode: 'onSubmit',
  })
  const question = form.watch('question') ?? ''

  const { mutate } = mutation
  const ask = React.useCallback(
    (values: AiQuestionValues) => {
      setLastQuestion(values.question)
      mutate(values.question, {
        onSettled: () => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      })
    },
    [mutate],
  )

  // Pertanyaan dari tautan beranda (?q=...) langsung diproses sekali
  const autoAsked = React.useRef(false)
  React.useEffect(() => {
    const q = params.get('q')
    if (q && !autoAsked.current) {
      autoAsked.current = true
      form.handleSubmit(ask)()
    }
  }, [params, form, ask])

  const offTopic = mutation.error instanceof ApiError && mutation.error.code === 'VALIDATION_ERROR'

  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Rekomendasi Bunga AI"
        title={
          <>
            Temukan bunga yang <em className="font-medium text-secondary">tepat</em>
          </>
        }
        description="Ceritakan acara dan anggaran Anda. Asisten kami mengenali kebutuhan Anda dan memilihkan hingga tiga produk yang tersedia di katalog."
      />

      <form
        onSubmit={form.handleSubmit(ask)}
        noValidate
        className="mt-8 flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5 shadow-card md:p-6"
      >
        <Field
          id="question"
          label="Pertanyaan Anda"
          error={form.formState.errors.question?.message}
          counter={`${question.length}/300`}
          hint="Contoh: buket untuk sidang skripsi sahabat, budget 300rb."
        >
          <Textarea
            {...form.register('question')}
            maxLength={300}
            rows={3}
            placeholder="Tulis kebutuhan Anda di sini..."
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                form.handleSubmit(ask)()
              }
            }}
          />
        </Field>
        <div className="flex flex-col gap-2">
          <p className="text-label-lg text-on-surface">Contoh pertanyaan cepat</p>
          <ChipRow>
            {QUICK.map((q) => (
              <FilterChip
                key={q.label}
                selected={question === q.question}
                disabled={mutation.isPending}
                onClick={() => {
                  form.setValue('question', q.question, { shouldValidate: false })
                  form.clearErrors()
                  ask({ question: q.question })
                }}
              >
                {q.label}
              </FilterChip>
            ))}
          </ChipRow>
        </div>
        <Button type="submit" size="lg" loading={mutation.isPending} loadingText="Mencari rekomendasi..." className="sm:w-fit">
          <Send aria-hidden="true" />
          Minta Rekomendasi
        </Button>
      </form>

      <div ref={resultRef} className="mt-8 scroll-mt-24">
        {mutation.isPending ? (
          <LoadingState />
        ) : offTopic ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 px-6 py-10 text-center">
            <SearchX className="size-8 text-secondary" aria-hidden="true" />
            <p className="max-w-lg text-body-md text-on-surface">{errorMessage(mutation.error)}</p>
          </div>
        ) : mutation.isError ? (
          <FailedState error={mutation.error} question={lastQuestion} onRetry={() => ask({ question: lastQuestion })} />
        ) : mutation.data ? (
          <Result result={mutation.data} />
        ) : (
          <div className="grid gap-4 rounded-2xl border border-dashed border-outline-variant p-6 text-body-md text-on-surface-variant md:grid-cols-3">
            {[
              'Sebutkan acaranya: wisuda, sidang, ulang tahun, pernikahan, untuk pasangan, menjenguk, duka, atau pembukaan usaha.',
              'Ceritakan untuk siapa: ibu, sahabat, pasangan, dosen, atau rekan kerja.',
              'Tambahkan anggaran bila ada, misalnya "budget 300rb", agar produk yang tampil sesuai harga.',
            ].map((tip, i) => (
              <p key={tip} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-label-lg text-primary">{i + 1}</span>
                {tip}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
