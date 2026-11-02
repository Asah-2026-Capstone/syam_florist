import { Clock, ExternalLink, MapPin, Phone } from 'lucide-react'
import { PageHeader, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { usePageTitle } from '@/hooks/use-page-title'
import { Skeleton } from '@/components/ui/skeleton'
import { useShopSetting } from '@/hooks/queries'
import { SHOP_INFO } from '@/lib/shop-info'
import { formatPhone } from '@/lib/format'

// Peta statis dari ubin OpenStreetMap (zoom 16) di sekitar Jl. Margonda Raya, Depok.
const TILE_ZOOM = 16
const TILE_X = 52216
const TILE_Y = 33930
// Posisi toko di dalam grid 3x3 ubin (persen)
const PIN = { left: '39%', top: '34%' }
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=-6.3700,106.8320'

const HOURS = [
  { day: 'Senin – Jumat', time: '08.00 – 20.00 WIB' },
  { day: 'Sabtu', time: '08.00 – 20.00 WIB' },
  { day: 'Minggu', time: '09.00 – 17.00 WIB' },
]

function StaticMap() {
  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-outline-variant bg-surface-container shadow-card sm:aspect-[4/3]">
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 sepia-[.15] saturate-[.85]">
          {[-1, 0, 1].map((dy) =>
            [-1, 0, 1].map((dx) => (
              <img
                key={`${dx}${dy}`}
                src={`https://tile.openstreetmap.org/${TILE_ZOOM}/${TILE_X + dx}/${TILE_Y + dy}.png`}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            )),
          )}
        </div>
        <div className="absolute -translate-x-1/2 -translate-y-full" style={PIN}>
          <div className="flex flex-col items-center">
            <span className="mb-1 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-label-md text-on-primary shadow-card">Syam Florist</span>
            <MapPin className="size-10 fill-secondary text-on-primary drop-shadow" aria-hidden="true" />
          </div>
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
        <span>Peta: © kontributor OpenStreetMap</span>
        <a href={MAPS_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-secondary hover:underline">
          Buka di Google Maps
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  )
}

export default function Kontak() {
  usePageTitle('Kontak & Lokasi Florist Depok')
  const shop = useShopSetting()
  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Kontak & Lokasi"
        title="Mampir ke toko kami"
        description="Silakan datang langsung untuk melihat bunga segar, atau hubungi kami lewat WhatsApp untuk pertanyaan dan pesanan khusus."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-5 text-secondary" aria-hidden="true" />
                Alamat
              </CardTitle>
            </CardHeader>
            <CardContent>
              {shop.data ? (
                <address className="not-italic text-body-md text-on-surface">{shop.data.shopAddress}</address>
              ) : shop.isError ? (
                <p className="text-body-md text-on-surface-variant">Alamat belum bisa dimuat. Silakan muat ulang halaman.</p>
              ) : (
                <Skeleton className="h-12 w-full" />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-5 text-secondary" aria-hidden="true" />
                Jam Operasional
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col">
                {HOURS.map((h) => (
                  <div key={h.day} className="flex justify-between gap-4 border-b border-outline-variant py-3 last:border-0">
                    <dt className="text-body-md">{h.day}</dt>
                    <dd className="text-body-md font-semibold tabular-nums">{h.time}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-body-sm text-on-surface-variant">Saat libur nasional jam buka dapat berubah. Kami umumkan lewat Instagram @{SHOP_INFO.instagram}.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="size-5 text-secondary" aria-hidden="true" />
                WhatsApp
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {shop.data ? <p className="text-body-md">{formatPhone(shop.data.whatsappAdmin)}</p> : <Skeleton className="h-6 w-40" />}
              <Button asChild variant="whatsapp" size="lg">
                <a
                  href={shop.data ? whatsappLink(shop.data.whatsappAdmin, 'Halo Syam Florist, saya ingin bertanya.') : undefined}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsappIcon className="size-5" />
                  Chat WhatsApp
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <StaticMap />
        </div>
      </div>
    </div>
  )
}
