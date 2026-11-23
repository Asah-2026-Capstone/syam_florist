import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { AvailabilityBadge } from '@/components/shared/status-badge'
import { Price } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { revealProps, useReveal } from '@/hooks/use-reveal'
import { CATEGORY_LABEL, OCCASION_LABEL } from '@/lib/labels'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'

interface ProductCardProps {
  product: Product
  index?: number
  showOrderButton?: boolean
  eager?: boolean
  className?: string
}

export function ProductCard({ product, index = 0, showOrderButton = true, eager, className }: ProductCardProps) {
  const soldOut = !product.isAvailable
  const [revealRef, shown] = useReveal<HTMLElement>()
  return (
    <article
      ref={revealRef}
      // Berurutan per baris (maks 4 kolom), supaya kartu ke-20 tidak menunggu lama
      {...revealProps(shown, (index % 4) * 70)}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-gold/25 bg-surface-container-lowest shadow-card transition-[box-shadow,transform] duration-300 ease-standard hover:-translate-y-1 hover:shadow-card-hover',
        className,
      )}
      data-index={index}
    >
      <Link to={`/produk/${product.slug}`} className="flex flex-1 flex-col rounded-[1.5rem] focus-visible:ring-offset-0">
        <div className="relative p-2 pb-0">
          <ProductImage
            src={product.imageUrls[0]}
            alt={product.name}
            eager={eager}
            className="rounded-t-[999px] rounded-b-[1rem]"
            imgClassName={cn('transition-transform duration-700 ease-standard group-hover:scale-[1.05]', soldOut && 'grayscale opacity-60')}
          />
          <AvailabilityBadge available={product.isAvailable} className="absolute bottom-3 left-4 shadow-card" />
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3 pb-2 md:p-4 md:pb-2">
          <p className="font-display text-[16px] italic text-gold-deep">{CATEGORY_LABEL[product.category]}</p>
          <h3 className="line-clamp-2 font-display text-[22px] font-semibold leading-tight text-primary">{product.name}</h3>
          <p className="line-clamp-1 text-body-sm text-on-surface-variant">
            {product.occasions.map((o) => OCCASION_LABEL[o]).join(', ')}
          </p>
          <Price value={product.price} className="mt-auto pt-1 text-title-md text-secondary" />
        </div>
      </Link>
      {showOrderButton && (
        <div className="px-3 pb-3 md:px-4 md:pb-4">
          {soldOut ? (
            <Button variant="outline" size="sm" className="w-full" disabled aria-label={`${product.name} sedang habis`}>
              Stok Habis
            </Button>
          ) : (
            <Button asChild variant="secondary" size="sm" className="w-full">
              <Link to={`/pesan?produk=${product.slug}`} aria-label={`Pesan ${product.name}`}>
                <ShoppingBag aria-hidden="true" />
                Pesan
              </Link>
            </Button>
          )}
        </div>
      )}
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[1.5rem] border border-gold/25 bg-surface-container-lowest p-2">
      <Skeleton className="aspect-[4/5] w-full rounded-t-[999px] rounded-b-[1rem]" />
      <div className="flex flex-col gap-2 p-2 pt-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-2 h-11 w-full md:h-9" />
      </div>
    </div>
  )
}

export function ProductGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5', className)}>{children}</div>
}
