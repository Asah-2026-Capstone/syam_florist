import { Link } from 'react-router-dom'
import { HandHeart, Leaf, MapPin, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/shared/misc'
import { Reveal } from '@/components/shared/reveal'
import { Button } from '@/components/ui/button'
import { useStaticSeo } from '@/lib/seo'
import { SHOP_INFO } from '@/lib/shop-info'
import { imageSrcSet, imageUrl } from '@/lib/images'

const VALUES = [
  {
    icon: Leaf,
    title: 'Segar setiap hari',
    text: 'Bunga kami pilih langsung setiap pagi dan dirangkai mendekati jadwal pengambilan agar tetap segar saat diterima.',
  },
  {
    icon: HandHeart,
    title: 'Dirangkai dengan hati',
    text: 'Setiap buket dikerjakan tangan, dari memilih tangkai sampai mengikat pita, sesuai cerita dan momen Anda.',
  },
  {
    icon: Sparkles,
    title: 'Jujur dan jelas',
    text: 'Harga, stok, dan status pesanan bisa Anda lihat sendiri kapan saja, tanpa perlu menunggu balasan chat.',
  },
]

// Foto asli toko
const STORY_IMAGE = '/images/products/standing-flower-bunga-berdiri-bernuansa-maroon.jpg'

export default function Tentang() {
  useStaticSeo('/tentang')
  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Tentang Kami"
        title={
          <>
            Toko bunga kecil di <em className="font-medium text-secondary">Depok</em>
          </>
        }
      />

      {/* Foto dibatasi lebarnya di desktop agar tingginya seimbang dengan teks di sebelahnya */}
      <section className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-4 text-body-lg text-on-surface-variant">
          <p>
            Syam Florist berawal dari meja kecil di rumah, merangkai buket untuk teman-teman yang sidang dan wisuda di
            kampus sekitar Depok. Dari mulut ke mulut, pesanan terus bertambah hingga kami membuka toko sendiri.
          </p>
          <p>
            Kini kami melayani buket wisuda dan sidang, hadiah ulang tahun, karangan bunga papan, standing flower, sampai
            dekorasi akad. Musim sidang dan wisuda selalu jadi masa tersibuk kami, karena itulah kami membuat website ini:
            agar Anda bisa melihat katalog dan memesan kapan saja tanpa menunggu balasan chat.
          </p>
          <p className="font-display text-headline-sm italic text-primary">
            “Setiap buket membawa cerita. Tugas kami memastikan ceritanya tersampaikan dengan indah.”
          </p>
        </div>
        <Reveal delay={120} className="mx-auto w-full max-w-md overflow-hidden rounded-[1.75rem] border border-outline-variant bg-surface-container-lowest p-2 shadow-card">
          <img
            src={imageUrl(STORY_IMAGE, 720)}
            srcSet={imageSrcSet(STORY_IMAGE)}
            sizes="(min-width: 1280px) 384px, (min-width: 1024px) 352px, (min-width: 448px) 448px, 92vw"
            alt="Buket bunga campuran mawar dan bunga musiman yang baru dirangkai"
            className="aspect-[4/5] w-full rounded-[1.4rem] object-cover"
            loading="lazy"
          />
        </Reveal>
      </section>

      <section className="mt-space-xl" aria-labelledby="nilai-title">
        <Reveal as="h2" id="nilai-title" className="font-display text-headline-md">
          Yang kami pegang
        </Reveal>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }, i) => (
            <Reveal
              as="li"
              key={title}
              delay={i * 90}
              className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-6 shadow-sm"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-secondary-fixed text-secondary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-headline-sm">{title}</h3>
              <p className="text-body-md text-on-surface-variant">{text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <Reveal as="section" className="mt-space-xl rounded-[1.75rem] bg-surface-container-low/80 p-6 md:p-10" aria-labelledby="area-title">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="area-title" className="flex items-center gap-2 font-display text-headline-md">
              <MapPin className="size-6 text-secondary" aria-hidden="true" />
              Area layanan Depok
            </h2>
            <p className="mt-2 max-w-xl text-body-md text-on-surface-variant">
              Pesanan bisa diambil di toko atau kami antar. Untuk luar daftar ini, silakan tanyakan lewat WhatsApp.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/kontak">Lihat Lokasi Toko</Link>
          </Button>
        </div>
        <ul className="mt-6 flex flex-wrap gap-2">
          {SHOP_INFO.serviceAreas.map((area) => (
            <li key={area} className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-label-lg">
              {area}
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  )
}
