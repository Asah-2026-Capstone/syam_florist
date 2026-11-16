import * as React from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Send, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { useCreateReview } from '@/hooks/queries'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { cn } from '@/lib/utils'

const LABELS = ['', 'Kurang puas', 'Cukup', 'Puas', 'Sangat puas', 'Luar biasa']

export function ReviewForm({ code, phone, reviewed }: { code: string; phone: string; reviewed: boolean }) {
  const create = useCreateReview()
  const [rating, setRating] = React.useState(0)
  const [hover, setHover] = React.useState(0)
  const [comment, setComment] = React.useState('')
  const [error, setError] = React.useState<{ rating?: string; comment?: string }>({})
  const [done, setDone] = React.useState(reviewed)

  if (done) {
    return (
      <Card className="border-gold/40">
        <CardContent className="flex items-start gap-3 pt-space-md md:pt-6">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 animate-bloom text-available" aria-hidden="true" />
          <div>
            <p className="font-display text-headline-sm text-primary">Terima kasih atas ulasan Anda</p>
            <p className="text-body-sm text-on-surface-variant">Ulasan tampil di beranda setelah diperiksa admin.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof error = {}
    if (rating < 1) next.rating = 'Pilih jumlah bintang.'
    if (comment.trim().length < 10) next.comment = 'Tulis ulasan minimal 10 karakter.'
    setError(next)
    if (next.rating || next.comment) return
    create.mutate(
      { code, phone, rating, comment: comment.trim() },
      {
        onSuccess: () => {
          setDone(true)
          toast.success('Ulasan terkirim', { description: 'Terima kasih sudah berbagi pengalaman Anda.' })
        },
        onError: (err) => {
          const fields = err instanceof ApiError ? err.fields : undefined
          if (fields?.comment || fields?.rating) setError({ comment: fields.comment, rating: fields.rating })
          toast.error('Ulasan gagal dikirim', { description: errorMessage(err) })
        },
      },
    )
  }

  const shown = hover || rating
  return (
    <Card className="border-gold/40">
      <CardHeader>
        <CardTitle>Bagaimana bunganya?</CardTitle>
        <CardDescription>Pesanan Anda sudah selesai. Ulasan Anda membantu pelanggan lain memilih.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Nilai</legend>
            <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
                  <input
                    type="radio"
                    name="rating"
                    value={n}
                    checked={rating === n}
                    onChange={() => setRating(n)}
                    className="peer sr-only"
                    aria-label={`${n} bintang, ${LABELS[n].toLowerCase()}`}
                    aria-invalid={n === 1 && !!error.rating ? true : undefined}
                  />
                  <Star
                    className={cn(
                      'size-9 rounded-md text-gold transition-transform duration-200 ease-spring peer-focus-visible:ring-2 peer-focus-visible:ring-secondary/60',
                      n <= shown ? 'scale-110 fill-current' : 'fill-transparent opacity-50',
                    )}
                    aria-hidden="true"
                  />
                </label>
              ))}
              <span className="ml-2 min-w-24 font-display text-[19px] italic text-gold-deep" aria-live="polite">
                {LABELS[shown]}
              </span>
            </div>
            {error.rating && (
              <p className="text-body-sm text-error" role="alert">
                {error.rating}
              </p>
            )}
          </fieldset>
          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between text-label-lg">
              Ulasan
              <span className="font-normal text-on-surface-variant">{comment.length}/500</span>
            </span>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={4}
              aria-invalid={!!error.comment || undefined}
              placeholder="Contoh: bunganya segar dan rapi, diambil tepat waktu."
            />
            {error.comment && (
              <span className="text-body-sm text-error" role="alert">
                {error.comment}
              </span>
            )}
          </label>
          <Button type="submit" loading={create.isPending} loadingText="Mengirim ulasan...">
            <Send aria-hidden="true" />
            Kirim Ulasan
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
