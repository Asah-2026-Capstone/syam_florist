import { Clock, MapPin, Phone } from 'lucide-react'
import { ShopMap } from '@/components/shared/shop-map'
import { PageHeader, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useStaticSeo } from '@/lib/seo'
import { Skeleton } from '@/components/ui/skeleton'
import { useShopSetting } from '@/hooks/queries'
import { SHOP_INFO } from '@/lib/shop-info'
import { formatPhone } from '@/lib/format'

const HOURS = [
  { day: 'Senin – Jumat', time: '08.00 – 20.00 WIB' },
  { day: 'Sabtu', time: '08.00 – 20.00 WIB' },
  { day: 'Minggu', time: '09.00 – 17.00 WIB' },
]

export default function Kontak() {
  useStaticSeo('/kontak')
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
          <ShopMap frameClassName="aspect-square sm:aspect-[4/3] lg:aspect-auto lg:h-[560px]" />
        </div>
      </div>
    </div>
  )
}
