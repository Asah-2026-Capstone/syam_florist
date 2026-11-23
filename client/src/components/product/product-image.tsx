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

/**
 * Gambar bingkai 4:5 dengan srcset, lazy loading, dan cadangan bila gambar gagal dimuat.
 * Foto ditampilkan utuh (object-contain, tanpa crop) agar seluruh rangkaian terlihat;
 * ruang kosong diisi salinan foto yang sama dalam versi buram supaya tidak tampak berbingkai polos.
 */
export function ProductImage({ src, alt, width = 640, sizes = '(min-width: 1024px) 25vw, 50vw', eager, className, imgClassName }: ProductImageProps) {
  const [failed, setFailed] = React.useState(false)
  const [loaded, setLoaded] = React.useState(false)
  const url = src ? imageUrl(src, width, false) : undefined
  return (
    <div className={cn('relative aspect-[4/5] overflow-hidden bg-surface-container', className)}>
      {!loaded && !failed && src && <div className="absolute inset-0 animate-pulse bg-surface-container-highest" aria-hidden="true" />}
      {src && !failed ? (
        <>
          <img
            src={url}
            alt=""
            aria-hidden="true"
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className={cn('absolute inset-0 size-full scale-150 object-cover blur-2xl brightness-75 transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
          />
          <img
            src={url}
            srcSet={imageSrcSet(src, undefined, false)}
            sizes={sizes}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            // Bila gambar sudah ada di cache, event load bisa terjadi sebelum React memasang onLoad
            ref={(img) => {
              if (img?.complete && img.naturalWidth > 0) setLoaded(true)
            }}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn('relative size-full object-contain transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
          />
        </>
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 text-on-surface-variant">
          <Flower2 className="size-8" aria-hidden="true" />
          <span className="text-body-sm">Foto belum tersedia</span>
        </div>
      )}
    </div>
  )
}
