import * as React from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { MessageSquareQuote, Star, Trash2 } from 'lucide-react'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useAdminReviews, useReviewMutations } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/format'
import type { AdminReview } from '@/lib/types'
import { cn } from '@/lib/utils'

function PublishSwitch({ review }: { review: AdminReview }) {
  const { publish } = useReviewMutations()
  const [optimistic, setOptimistic] = React.useState<boolean | null>(null)
  const checked = optimistic ?? review.isPublished
  const onChange = (value: boolean) => {
    setOptimistic(value)
    publish.mutate(
      { id: review.id, value },
      {
        onSuccess: () => toast.success(value ? 'Ulasan ditampilkan di beranda' : 'Ulasan disembunyikan dari beranda'),
        onError: (e) => toast.error('Status ulasan gagal diubah', { description: errorMessage(e) }),
        onSettled: () => setOptimistic(null),
      },
    )
  }
  return (
    <label className="flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} disabled={publish.isPending && publish.variables?.id === review.id} aria-label={`Tampilkan ulasan ${review.customerName} di beranda`} />
      <span className={cn('text-label-md', checked ? 'text-available' : 'text-on-surface-variant')}>{checked ? 'Tampil' : 'Disembunyikan'}</span>
    </label>
  )
}

export default function Ulasan() {
  const query = useAdminReviews()
  const { remove } = useReviewMutations()
  const [toDelete, setToDelete] = React.useState<AdminReview | null>(null)
  const pending = (query.data ?? []).filter((r) => !r.isPublished).length

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-headline-md">Ulasan Pelanggan</h1>
        <p className="max-w-2xl text-body-md text-on-surface-variant">
          Ulasan dikirim pelanggan dari halaman Cek Pesanan setelah pesanan Selesai. Ulasan baru disembunyikan dulu; nyalakan
          sakelar agar tampil di beranda.
        </p>
      </div>

      {query.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Memuat ulasan">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Ulasan belum bisa dimuat" />
      ) : query.data.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote aria-hidden="true" />}
          title="Belum ada ulasan"
          description="Ulasan muncul di sini setelah pelanggan dengan pesanan Selesai menulisnya di halaman Cek Pesanan."
        />
      ) : (
        <>
          <p className="text-body-sm text-on-surface-variant" aria-live="polite">
            {query.data.length} ulasan{pending > 0 && `, ${pending} menunggu ditampilkan`}
          </p>
          <ul className="flex flex-col gap-3">
            {query.data.map((r) => (
              <li
                key={r.id}
                className={cn(
                  'flex flex-col gap-3 rounded-2xl border bg-surface-container-lowest p-4 shadow-card md:flex-row md:items-start md:gap-6 md:p-5',
                  r.isPublished ? 'border-outline-variant' : 'border-gold/60',
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-title-md">{r.customerName}</span>
                    <span className="flex gap-0.5 text-gold" role="img" aria-label={`${r.rating} dari 5 bintang`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={cn('size-4', i < r.rating ? 'fill-current' : 'opacity-30')} aria-hidden="true" />
                      ))}
                    </span>
                    {!r.isPublished && <Badge variant="outline">Baru</Badge>}
                  </div>
                  <p className="text-body-md text-on-surface">{r.comment}</p>
                  <p className="text-body-sm text-on-surface-variant">
                    {formatDateTime(r.createdAt)}
                    {r.order && (
                      <>
                        {', pesanan '}
                        <Link to={`/admin/pesanan/${r.order.id}`} className="font-semibold text-secondary underline-offset-2 hover:underline">
                          {r.order.code}
                        </Link>
                        {` (${r.order.productNameSnapshot})`}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                  <PublishSwitch review={r} />
                  <Button variant="ghost" size="sm" className="text-error hover:bg-error-container" onClick={() => setToDelete(r)}>
                    <Trash2 aria-hidden="true" />
                    Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus ulasan dari {toDelete?.customerName}?</DialogTitle>
            <DialogDescription>Ulasan dihapus permanen. Untuk sekadar menyembunyikannya dari beranda, matikan sakelar Tampil.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              loadingText="Menghapus..."
              onClick={() =>
                toDelete &&
                remove.mutate(toDelete.id, {
                  onSuccess: () => {
                    toast.success('Ulasan dihapus')
                    setToDelete(null)
                  },
                  onError: (e) => toast.error('Ulasan gagal dihapus', { description: errorMessage(e) }),
                })
              }
            >
              Hapus Ulasan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
