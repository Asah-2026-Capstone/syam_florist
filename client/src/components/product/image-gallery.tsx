import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { imageUrl } from '@/lib/images'
import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'

/** Foto utama + thumbnail; geser kiri-kanan di HP */
export function ImageGallery({ images, alt, dimmed }: { images: string[]; alt: string; dimmed?: boolean }) {
  const [active, setActive] = React.useState(0)
  const touchX = React.useRef<number | null>(null)
  const count = images.length
  const go = (i: number) => setActive((i + count) % count)

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest p-2 shadow-card"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1))
          touchX.current = null
        }}
      >
        <ProductImage
          key={images[active]}
          src={images[active]}
          alt={`${alt}, foto ${active + 1} dari ${Math.max(count, 1)}`}
          width={960}
          sizes="(min-width: 1024px) 55vw, 100vw"
          eager
          className="rounded-xl"
          imgClassName={cn('animate-in fade-in duration-300', dimmed && 'grayscale opacity-60')}
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Foto sebelumnya"
              className="absolute left-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest/90 text-primary shadow-card transition-colors hover:bg-surface-container-lowest"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Foto berikutnya"
              className="absolute right-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest/90 text-primary shadow-card transition-colors hover:bg-surface-container-lowest"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <p className="absolute bottom-4 right-4 rounded-full bg-primary/75 px-2.5 py-1 text-label-md text-on-primary" aria-live="polite">
              {active + 1} / {count}
            </p>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="flex gap-2" role="tablist" aria-label="Pilih foto">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Lihat foto ${i + 1}`}
              onClick={() => setActive(i)}
              className={cn(
                'size-16 overflow-hidden rounded-xl border-2 bg-surface-container transition-all duration-200 md:size-20',
                i === active ? 'border-secondary' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <img src={imageUrl(src, 160, false)} alt="" className="size-full object-contain" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
