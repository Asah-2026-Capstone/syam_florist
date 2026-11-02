import { toast } from 'sonner'
import { EyeOff, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useProductMutations } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import type { Product } from '@/lib/types'

type Target = Pick<Product, 'id' | 'name' | 'isPublished'> & { orderCount: number }

/** Produk dengan riwayat pesanan tidak bisa dihapus permanen; tawarkan sembunyikan (PRD Bab 6 E). */
export function DeleteProductDialog({ product, onClose, onDeleted }: { product: Target | null; onClose: () => void; onDeleted?: () => void }) {
  const { remove, publish } = useProductMutations()
  if (!product) return null
  const hasOrders = product.orderCount > 0

  const doDelete = () =>
    remove.mutate(product.id, {
      onSuccess: () => {
        toast.success(`${product.name} dihapus`)
        onClose()
        onDeleted?.()
      },
      onError: (e) => toast.error('Produk gagal dihapus', { description: errorMessage(e) }),
    })

  const doHide = () =>
    publish.mutate(
      { id: product.id, value: false },
      {
        onSuccess: () => {
          toast.success(`${product.name} disembunyikan dari katalog`)
          onClose()
        },
        onError: (e) => toast.error('Produk gagal disembunyikan', { description: errorMessage(e) }),
      },
    )

  return (
    <Dialog open={!!product} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{hasOrders ? 'Produk tidak dapat dihapus' : `Hapus ${product.name}?`}</DialogTitle>
          <DialogDescription>
            {hasOrders
              ? `${product.name} sudah memiliki ${product.orderCount} pesanan. Agar riwayat pesanan tetap utuh, produk hanya bisa disembunyikan dari katalog.`
              : 'Produk akan dihapus permanen dan tidak bisa dikembalikan.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          {hasOrders ? (
            product.isPublished ? (
              <Button onClick={doHide} loading={publish.isPending} loadingText="Menyimpan...">
                <EyeOff aria-hidden="true" />
                Sembunyikan dari Katalog
              </Button>
            ) : (
              <Button onClick={onClose}>Mengerti</Button>
            )
          ) : (
            <Button variant="danger" onClick={doDelete} loading={remove.isPending} loadingText="Menghapus...">
              <Trash2 aria-hidden="true" />
              Hapus Permanen
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
