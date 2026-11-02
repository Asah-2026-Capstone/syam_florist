import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, ClipboardList, Flower2, Sparkles, Store, Truck, Wallet } from 'lucide-react'
import { LeafSprig, SprigDivider } from '@/components/shared/botanical'
import { Eyebrow, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { ProductCard, ProductCardSkeleton } from '@/components/product/product-card'
import { ProductImage } from '@/components/product/product-image'
import { Button } from '@/components/ui/button'
import { useProducts } from '@/hooks/queries'
import { usePageTitle } from '@/hooks/use-page-title'
import { DUMMY_SETTING } from '@/lib/dummy/settings'
import { imageSrcSet, imageUrl, unsplash } from '@/lib/images'
import { CATEGORY_LABEL } from '@/lib/labels'
import type { Category } from '@/lib/types'

const HERO_IMAGE = unsplash('1563241527-3004b7be0ffd')

const CATEGORY_TILES: { category: Category; image: string; caption: string }[] = [
  { category: 'BUKET_MAWAR', image: unsplash('1494972308805-463bc619d34e'), caption: 'Wisuda & ulang tahun' },
  { category: 'BUKET_LILI', image: unsplash('1523694576729-dc99e9c0f9b4'), caption: 'Sidang & hadiah' },
  { category: 'BUKET_UANG', image: unsplash('1567696153798-9111f9cd3d0d'), caption: 'Pernikahan & kado' },
  { category: 'KARANGAN_PAPAN', image: unsplash('1455659817273-f96807779a8a'), caption: 'Ucapan selamat' },
  { category: 'STANDING_FLOWER', image: unsplash('1530092285049-1c42085fd395'), caption: 'Duka cita' },
  { category: 'DEKORASI_ACARA', image: unsplash('1519225421980-715cb0215aed'), caption: 'Akad & lamaran' },
]

const STEPS = [
  {
    icon: ClipboardList,
    title: 'Pilih buket',
    text: 'Lihat katalog lengkap dengan harga dan stok, atau ajukan pesanan custom sesuai keinginan Anda.',
  },
  {
    icon: CalendarCheck,
    title: 'Isi data & jadwal',
    text: 'Tentukan tanggal dan jam pengambilan, ambil di toko atau diantar, lalu tulis ucapan kartu.',
  },
  {
    icon: Wallet,
    title: 'Transfer DP 50%',
    text: 'Transfer DP sesuai instruksi, unggah bukti, dan pantau status pesanan kapan saja.',
  },
]

const QUICK_QUESTIONS = ['Bunga untuk wisuda', 'Bunga untuk sidang skripsi', 'Hadiah ulang tahun ibu', 'Ucapan grand opening']

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <LeafSprig className="pointer-events-none absolute -left-10 top-6 hidden h-80 -rotate-12 lg:block" />
      <div className="container-page grid items-center gap-8 py-8 md:py-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-16">
        <div className="flex animate-fade-up flex-col gap-5">
          <Eyebrow>Florist di Depok</Eyebrow>
          <h1 className="font-display text-display-md text-primary lg:text-display-lg">
            Rangkai momen berharga dengan bunga <em className="font-medium text-secondary">segar</em>
          </h1>
          <p className="max-w-xl text-body-lg text-on-surface-variant">
            Buket wisuda, sidang, pernikahan, hingga karangan bunga papan. Lihat harga dan stok langsung di katalog, lalu
            pesan online tanpa menunggu balasan chat.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/katalog">
                Lihat Katalog
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="whatsapp">
              <a
                href={whatsappLink(DUMMY_SETTING.whatsappAdmin, 'Halo Syam Florist, saya ingin bertanya tentang buket bunga.')}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsappIcon className="size-5" />
                Tanya via WhatsApp
              </a>
            </Button>
          </div>
          <ul className="mt-2 grid grid-cols-1 gap-3 text-body-sm text-on-surface-variant sm:grid-cols-3">
            {[
              { icon: Flower2, text: 'Bunga segar setiap hari' },
              { icon: Store, text: 'Ambil di toko' },
              { icon: Truck, text: 'Diantar area Depok' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-fixed/70 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -inset-3 -z-10 rotate-2 rounded-[2rem] bg-secondary-fixed/60" aria-hidden="true" />
          <div className="overflow-hidden rounded-[1.75rem] border border-outline-variant bg-surface-container-lowest p-2 shadow-card">
            <img
              src={imageUrl(HERO_IMAGE, 720)}
              srcSet={imageSrcSet(HERO_IMAGE, [480, 720, 960, 1200])}
              sizes="(min-width: 1024px) 45vw, 90vw"
              alt="Buket bunga mawar peach dan krisan putih dibungkus kertas kraft"
              className="aspect-[4/5] w-full rounded-[1.4rem] object-cover"
              fetchPriority="high"
            />
          </div>
          <div className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/95 px-4 py-3 shadow-card backdrop-blur sm:left-6">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-on-secondary">
              <CalendarCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-label-lg text-primary">Pesan mulai H+1</p>
              <p className="text-body-sm text-on-surface-variant">Pesanan custom mulai H+2</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SectionTitle({ eyebrow, title, action }: { eyebrow: string; title: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="font-display text-headline-md md:text-headline-lg">{title}</h2>
        <SprigDivider />
      </div>
      {action}
    </div>
  )
}

function Categories() {
  return (
    <section className="container-page py-space-xl" aria-labelledby="kategori-title">
      <SectionTitle eyebrow="Kategori" title={<span id="kategori-title">Cari sesuai kebutuhan</span>} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        {CATEGORY_TILES.map((tile, i) => (
          <li key={tile.category} className="animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
            <Link
              to={`/katalog?kategori=${tile.category}`}
              className="group relative block overflow-hidden rounded-2xl border border-outline-variant bg-surface-container shadow-sm transition-shadow duration-300 hover:shadow-md"
            >
              <ProductImage
                src={tile.image}
                alt=""
                width={360}
                sizes="(min-width: 1024px) 16vw, 45vw"
                imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-primary/20 to-transparent" aria-hidden="true" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-display text-headline-sm leading-tight text-on-primary">{CATEGORY_LABEL[tile.category]}</p>
                <p className="text-body-sm text-on-primary/85">{tile.caption}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function FeaturedProducts() {
  const products = useProducts()
  const featured = (products.data ?? []).filter((p) => p.isAvailable).sort((a, b) => b.soldCount - a.soldCount).slice(0, 4)

  return (
    <section className="bg-surface-container-low/70 py-space-xl" aria-labelledby="unggulan-title">
      <div className="container-page">
        <SectionTitle
          eyebrow="Produk Unggulan"
          title={<span id="unggulan-title">Paling sering dipesan</span>}
          action={
            <Button asChild variant="ghost">
              <Link to="/katalog">
                Lihat semua
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          }
        />
        {products.isPending ? (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-[70%] shrink-0 sm:w-auto">
                <ProductCardSkeleton />
              </div>
            ))}
          </div>
        ) : products.isError ? (
          <ErrorState error={products.error} onRetry={() => products.refetch()} retrying={products.isFetching} title="Produk unggulan belum bisa dimuat" />
        ) : featured.length === 0 ? (
          <EmptyState
            title="Produk unggulan sedang disiapkan"
            description="Semua produk unggulan sedang habis. Lihat katalog lengkap atau ajukan pesanan custom."
            action={
              <Button asChild variant="outline">
                <Link to="/katalog">Lihat Katalog</Link>
              </Button>
            }
          />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {featured.map((p, i) => (
              <div key={p.id} className="w-[70%] shrink-0 snap-start sm:w-auto">
                <ProductCard product={p} index={i} eager={i < 2} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function HowToOrder() {
  return (
    <section className="container-page py-space-xl" aria-labelledby="cara-title">
      <SectionTitle eyebrow="Cara Pemesanan" title={<span id="cara-title">Tiga langkah mudah</span>} />
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li
            key={title}
            className="relative flex animate-fade-up flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-space-md shadow-sm md:p-6"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-on-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-display text-headline-md text-secondary/40" aria-hidden="true">
                0{i + 1}
              </span>
            </div>
            <h3 className="font-display text-headline-sm">
              <span className="sr-only">Langkah {i + 1}: </span>
              {title}
            </h3>
            <p className="text-body-md text-on-surface-variant">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="secondary" size="lg">
          <Link to="/pesan">Mulai Pesan</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/cek-pesanan">Cek Status Pesanan</Link>
        </Button>
      </div>
    </section>
  )
}

function AiCallout() {
  return (
    <section className="container-page pb-space-xl" aria-labelledby="ai-title">
      <div className="relative overflow-hidden rounded-[1.75rem] bg-primary px-6 py-10 text-on-primary md:px-12 md:py-14">
        <LeafSprig className="pointer-events-none absolute -right-4 -top-6 h-64 text-on-primary/10 md:h-80" />
        <div className="relative flex max-w-2xl flex-col gap-4">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-on-primary/10 px-3 py-1 text-label-md uppercase text-on-primary">
            <Sparkles className="size-4" aria-hidden="true" />
            Rekomendasi AI
          </p>
          <h2 id="ai-title" className="font-display text-headline-md text-on-primary md:text-headline-lg">
            Bingung memilih bunga yang <em className="font-medium text-secondary-container">pas</em>?
          </h2>
          <p className="text-body-lg text-on-primary/80">
            Ceritakan acaranya, asisten kami akan menyarankan hingga tiga jenis bunga beserta maknanya dan produk yang
            tersedia di katalog.
          </p>
          <ul className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map((q) => (
              <li key={q}>
                <Link
                  to={`/rekomendasi?q=${encodeURIComponent(q)}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-on-primary/25 px-4 text-label-lg text-on-primary transition-colors hover:bg-on-primary/10"
                >
                  {q}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" variant="secondary" className="mt-2 w-full sm:w-fit">
            <Link to="/rekomendasi">
              <Sparkles aria-hidden="true" />
              Coba Rekomendasi AI
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

export default function Beranda() {
  usePageTitle('Buket Bunga Wisuda, Sidang, dan Acara di Depok')
  return (
    <>
      <Hero />
      <Categories />
      <FeaturedProducts />
      <HowToOrder />
      <AiCallout />
    </>
  )
}
