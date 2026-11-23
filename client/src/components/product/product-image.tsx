import * as React from 'react'
import { Flower2 } from 'lucide-react'
import { imageSrcSet, imageUrl } from '@/lib/images'
import { cn } from '@/lib/utils'

interface ProductImageProps {
  src: string | undefined
  alt: string
  width?: number
  sizes?: string
  eager?: boolean
  className?: string
  imgClassName?: string
}

/** Gambar rasio 4:5 dengan srcset, lazy loading, dan cadangan bila gambar gagal dimuat */
export function ProductImage({ src, alt, width = 640, sizes = '(min-width: 1024px) 25vw, 50vw', eager, className, imgClassName }: ProductImageProps) {
  const [failed, setFailed] = React.useState(false)
  const [loaded, setLoaded] = React.useState(false)
  return (
    <div className={cn('relative aspect-[4/5] overflow-hidden bg-surface-container', className)}>
      {!loaded && !failed && src && <div className="absolute inset-0 animate-pulse bg-surface-container-highest" aria-hidden="true" />}
      {src && !failed ? (
        <img
          src={imageUrl(src, width)}
          srcSet={imageSrcSet(src)}
          sizes={sizes}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('size-full object-cover transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 text-on-surface-variant">
          <Flower2 className="size-8" aria-hidden="true" />
          <span className="text-body-sm">Foto belum tersedia</span>
        </div>
      )}
    </div>
  )
}
