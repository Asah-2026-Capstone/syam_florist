import { Badge, type BadgeProps } from '@/components/ui/badge'
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from '@/lib/labels'
import type { OrderSource, OrderStatus, PaymentStatus } from '@/lib/types'

type Variant = NonNullable<BadgeProps['variant']>

const PAYMENT_VARIANT: Record<PaymentStatus, Variant> = {
  MENUNGGU_PEMBAYARAN: 'warning',
  DP: 'dp',
  LUNAS: 'lunas',
}

const ORDER_VARIANT: Record<OrderStatus, Variant> = {
  MENUNGGU_KONFIRMASI: 'neutral',
  DIPROSES: 'info',
  SELESAI: 'success',
  DIBATALKAN: 'danger',
}

export function PaymentStatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  return (
    <Badge variant={PAYMENT_VARIANT[status]} dot className={className}>
      {PAYMENT_STATUS_LABEL[status]}
    </Badge>
  )
}

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <Badge variant={ORDER_VARIANT[status]} dot className={className}>
      {ORDER_STATUS_LABEL[status]}
    </Badge>
  )
}

export function AvailabilityBadge({ available, className }: { available: boolean; className?: string }) {
  return (
    <Badge variant={available ? 'available' : 'soldout'} className={className}>
      {available ? 'Tersedia' : 'Habis'}
    </Badge>
  )
}

export function SourceBadge({ source }: { source: OrderSource }) {
  return <Badge variant={source === 'MANUAL' ? 'accent' : 'outline'}>Sumber: {SOURCE_LABEL[source]}</Badge>
}

/** Label turunan yang tidak ada di enum database */
export function AwaitingEstimateBadge() {
  return <Badge variant="accent">Menunggu Estimasi</Badge>
}

export function AwaitingVerificationBadge() {
  return (
    <Badge variant="warning" dot>
      Menunggu Verifikasi
    </Badge>
  )
}
