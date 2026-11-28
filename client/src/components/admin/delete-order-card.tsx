// Hapus pesanan permanen, khusus Superadmin: untuk pesanan spam, palsu, atau uji coba.
// Kode pesanan harus diketik ulang agar tidak terhapus karena salah klik.
import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useDeleteOrder } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import type { AdminOrderDetail } from '@/lib/api/admin'

export function DeleteOrderCard({ order }: { order: Pick<AdminOrderDetail, 'id' | 'code' | 'paymentStatus' | 'customerName'> }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Card className="border border-error/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-error">
          <AlertTriangle className="size-5" aria-hidden="true" />
          Zona Berbahaya
        </CardTitle>
        <CardDescription>Khusus Superadmin. Gunakan untuk pesanan spam, palsu, atau uji coba.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button type="button" variant="ghost" className="w-full justify-center text-error hover:bg-error-container" onClick={() => setOpen(true)}>
          <Trash2 aria-hidden="true" />
          Hapus Pesanan
        </Button>
      </CardContent>
      <DeleteOrderDialog order={order} open={open} onClose={() => setOpen(false)} />
    </Card>
  )
}

function DeleteOrderDialog({
  order,
  open,
  onClose,
}: {
  order: Pick<AdminOrderDetail, 'id' | 'code' | 'paymentStatus' | 'customerName'>
  open: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  const remove = useDeleteOrder(order.id)
  const [typed, setTyped] = React.useState('')
  const matches = typed.trim().toUpperCase() === order.code
  const paid = order.paymentStatus === 'DP' || order.paymentStatus === 'LUNAS'

  React.useEffect(() => {
    if (!open) setTyped('')
  }, [open])

  const doDelete = (e: React.FormEvent) => {
    e.preventDefault()
    if (!matches) return
    remove.mutate(typed, {
      onSuccess: () => {
        toast.success(`Pesanan ${order.code} dihapus`)
        navigate('/admin/pesanan', { replace: true })
      },
      onError: (err) => toast.error('Pesanan gagal dihapus', { description: errorMessage(err) }),
    })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !remove.isPending && onClose()}>
      <DialogContent>
        <form onSubmit={doDelete} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Hapus pesanan {order.code}?</DialogTitle>
            <DialogDescription>
              Pesanan atas nama {order.customerName} akan dihapus permanen beserta rincian, bukti transfer, riwayat status, dan ulasannya. Tindakan ini
              tidak bisa dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {paid && (
            <p className="flex gap-2 rounded-xl bg-error-container px-4 py-3 text-body-sm text-error" role="note">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Pesanan ini sudah dibayar. Pendapatan dan jumlah terjual di laporan akan berkurang. Untuk pesanan asli yang batal, lebih baik ubah statusnya
              menjadi Dibatalkan.
            </p>
          )}

          <div className="flex flex-col gap-2">
            <label htmlFor="confirm-delete-code" className="text-label-lg">
              Ketik <span className="font-bold tracking-wide text-primary">{order.code}</span> untuk konfirmasi
            </label>
            <Input
              id="confirm-delete-code"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={order.code}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="uppercase"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={remove.isPending}>
              Batal
            </Button>
            <Button type="submit" variant="danger" disabled={!matches} loading={remove.isPending} loadingText="Menghapus...">
              <Trash2 aria-hidden="true" />
              Hapus Permanen
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
