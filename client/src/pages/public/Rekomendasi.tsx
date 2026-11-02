import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Flower2, Info, Lightbulb, RotateCcw, SearchX, Send, ShoppingBag, Sparkles } from 'lucide-react'
import { ProductCard } from '@/components/product/product-card'
import { ProductImage } from '@/components/product/product-image'
import { Field } from '@/components/shared/field'
import { ChipRow, FilterChip } from '@/components/shared/filter-chip'
import { PageHeader, Price } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useAiRecommendation, useProducts } from '@/hooks/queries'
import { usePageTitle } from '@/hooks/use-page-title'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { OCCASION_KEYWORDS } from '@shared/occasion-keywords'
import type { AiFlowerRecommendation, AiRecommendationResult } from '@/lib/types'
import { aiQuestionSchema, type AiQuestionValues } from '@/lib/validation'

const QUICK = [
  { label: 'Wisuda', question: 'Rekomendasi bunga untuk wisuda' },
  { label: 'Sidang', question: 'Bunga yang cocok untuk teman yang sidang skripsi' },
  { label: 'Pernikahan', question: 'Bunga untuk hadiah pernikahan sahabat' },
  { label: 'Ulang Tahun', question: 'Bunga untuk ucapan ulang tahun ibu' },
  { label: 'Duka Cita', question: 'Bunga untuk menyampaikan duka cita' },
  { label: 'Grand Opening', question: 'Bunga untuk grand opening toko teman' },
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
          <p className="text-label-lg text-primary">Asisten sedang memilihkan bunga untuk Anda...</p>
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

function FlowerCard({ item, index }: { item: AiFlowerRecommendation; index: number }) {
  const p = item.product
  return (
    <article
      className="flex animate-fade-up flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5 shadow-sm"
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-label-lg text-on-secondary">{index + 1}</span>
        <div>
          <h3 className="font-display text-headline-sm">{item.flowerName}</h3>
          <p className="text-body-sm text-on-surface-variant">{item.definition}</p>
        </div>
      </div>
      <p className="flex gap-2 rounded-xl bg-primary-fixed/40 p-3 text-body-sm text-on-surface">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          <strong className="font-bold">Kenapa cocok: </strong>
          {item.reason}
        </span>
      </p>
      {p ? (
        <div className="mt-auto flex flex-col gap-3 rounded-xl border border-outline-variant p-3">
          <div className="flex gap-3">
            <ProductImage src={p.imageUrls[0]} alt={p.name} width={160} sizes="96px" className="w-20 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="line-clamp-2 text-title-md text-on-surface">{p.name}</p>
              <Price value={p.price} className="text-label-lg text-secondary" />
              {item.productReason && <p className="mt-1 line-clamp-2 text-body-sm text-on-surface-variant">{item.productReason}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/produk/${p.slug}`}>Lihat Produk</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to={`/pesan?produk=${p.slug}`}>
                <ShoppingBag aria-hidden="true" />
                Pesan
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-auto rounded-xl border border-dashed border-outline-variant p-3 text-body-sm text-on-surface-variant">
          Belum ada produk siap jadi dengan bunga ini.{' '}
          <Link to="/pesan?jenis=custom" className="font-semibold text-secondary underline underline-offset-2">
            Pesan custom
          </Link>
        </div>
      )}
    </article>
  )
}

function Result({ result }: { result: AiRecommendationResult }) {
  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      <div className="flex gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <p className="text-body-lg text-on-surface">{result.intro}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {result.items.map((item, i) => (
          <FlowerCard key={item.flowerName} item={item} index={i} />
        ))}
      </div>
      <p className="flex gap-2 text-body-sm text-on-surface-variant">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {result.note}
      </p>
    </div>
  )
}

export default function Rekomendasi() {
  usePageTitle('Rekomendasi Bunga AI')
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
        description="Ceritakan acara dan untuk siapa bunganya. Asisten kami akan menyarankan hingga tiga jenis bunga beserta produk yang tersedia di katalog."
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
          hint="Contoh: bunga untuk sidang skripsi sahabat, suka warna pastel."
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
              'Sebutkan acaranya: wisuda, sidang, pernikahan, ulang tahun, duka, atau pembukaan usaha.',
              'Ceritakan untuk siapa: ibu, sahabat, pasangan, dosen, atau rekan kerja.',
              'Tambahkan selera warna atau anggaran bila ada, agar saran lebih pas.',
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
