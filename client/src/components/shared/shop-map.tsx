import { ExternalLink } from 'lucide-react'
import { SHOP_INFO } from '@/lib/shop-info'
import { cn } from '@/lib/utils'

// Google Maps menolak ditampilkan di situs lain tanpa API key, jadi peta memakai embed OpenStreetMap.
// Tombol di bawah peta tetap membuka Google Maps untuk petunjuk arah.
const { lat, lng } = SHOP_INFO.coords
const BBOX = [lng - 0.006, lat - 0.004, lng + 0.006, lat + 0.004].map((n) => n.toFixed(5)).join(',')
const EMBED = `https://www.openstreetmap.org/export/embed.html?bbox=${BBOX}&layer=mapnik&marker=${lat},${lng}`

/** Peta lokasi toko; iframe baru dimuat saat mendekati layar */
export function ShopMap({ className, frameClassName }: { className?: string; frameClassName?: string }) {
  return (
    <figure className={cn('flex flex-col gap-2', className)}>
      <div className={cn('relative overflow-hidden rounded-[1.5rem] border border-gold/40 bg-surface-container shadow-card', frameClassName)}>
        <iframe
          src={EMBED}
          title="Peta lokasi Syam Florist"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 size-full border-0 sepia-[.12]"
        />
      </div>
      <figcaption className="flex justify-end">
        <a
          href={SHOP_INFO.mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-label-lg text-secondary underline-offset-4 hover:underline"
        >
          Buka petunjuk arah di Google Maps
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  )
}
