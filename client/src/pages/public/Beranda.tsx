import * as React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, Palette, Sparkles, Star } from 'lucide-react'
import { LeafSprig } from '@/components/shared/botanical'
import { BrandSeal, Eyebrow, WhatsappIcon } from '@/components/shared/misc'
import { PetalFall, prefersReducedMotion } from '@/components/shared/petal-fall'
import { Reveal } from '@/components/shared/reveal'
import { ShopMap } from '@/components/shared/shop-map'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { ProductCard, ProductCardSkeleton } from '@/components/product/product-card'
import { ProductImage } from '@/components/product/product-image'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProducts, useReviews, useShopSetting } from '@/hooks/queries'
import { useStaticSeo } from '@/lib/seo'
import { useWaLink } from '@/hooks/use-shop'
import { CATEGORY_MEDIA } from '@/lib/category-media'
import { formatDate } from '@/lib/format'
import { imageSrcSet, imageUrl } from '@/lib/images'
import { CATEGORY_LABEL } from '@/lib/labels'
import { CATEGORIES } from '@/lib/types'
import { cn } from '@/lib/utils'

// Foto asli toko
const HERO_IMAGE = '/images/products/buket-mawar-merah-wisuda-elegan.jpg'

const STEPS = [
  { title: 'Pilih buket', text: 'Pilih dari katalog, atau rancang sendiri bunga, warna, dan bentuknya lewat pesanan custom.' },
  { title: 'Tentukan jadwal', text: 'Pilih tanggal dan jam, ambil di toko atau diantar, lalu tulis ucapan untuk kartunya.' },
  { title: 'Transfer DP 50%', text: 'Unggah bukti transfer dalam 15 menit, lalu konfirmasi ke WhatsApp toko. Kami siapkan bunganya.' },
]

const QUICK_QUESTIONS = ['Bunga untuk wisuda', 'Bunga untuk sidang skripsi', 'Hadiah ulang tahun ibu', 'Ucapan grand opening']

function Hero() {
  // Kelopak jatuh setiap kali Beranda dibuka (kecuali pengguna memilih kurangi gerakan)
  const [petals] = React.useState(() => !prefersReducedMotion())
  return (
    <section className="damask relative overflow-hidden bg-primary text-on-primary">
      {petals && <PetalFall count={8} slow={1.7} opacity={0.65} startDelay={700} />}
      <div className="container-page relative z-[1] grid items-center gap-12 pb-16 pt-10 md:pb-20 md:pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pb-24 lg:pt-16">
        <div className="flex flex-col gap-6">
          <Eyebrow light className="animate-rise-in">
            Florist di Cimanggis, Depok
          </Eyebrow>
          <h1 className="animate-rise-in font-display text-[44px] font-semibold leading-[1.02] tracking-[-0.015em] text-on-primary [animation-delay:120ms] sm:text-display-lg lg:text-display-xl">
            Bunga segar, dirangkai untuk hari yang ingin Anda kenang.
          </h1>
          <p className="max-w-[34rem] animate-rise-in text-body-lg text-on-primary/80 [animation-delay:240ms]">
            Buket wisuda, sidang, pernikahan, hingga karangan bunga papan. Harga dan stok terlihat jelas, dan pesanan bisa
            dikirim tanpa menunggu balasan chat.
          </p>
          <div className="flex animate-rise-in flex-col gap-3 [animation-delay:360ms] sm:flex-row">
            <Button asChild size="lg" variant="gold">
              <Link to="/katalog">
                Lihat Katalog
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline-light">
              <Link to="/pesan?jenis=custom">
                <Palette aria-hidden="true" />
                Rancang Buket Sendiri
              </Link>
            </Button>
          </div>
          <dl className="mt-2 grid max-w-lg animate-rise-in grid-cols-3 divide-x divide-gold-light/25 border-y border-gold-light/25 py-4 [animation-delay:480ms]">
            {[
              ['H+1', 'produk siap jadi'],
              ['H+2', 'pesanan custom'],
              ['Se-Depok', 'bisa diantar'],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col gap-0.5 px-3 first:pl-0">
                <dt className="order-2 text-body-sm text-on-primary/70">{label}</dt>
                <dd className="font-display text-[26px] font-semibold leading-none text-gold-light">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-[420px] lg:mr-0">
          <div className="arch-frame animate-arch-reveal border-[3px] border-gold-light/80 bg-primary-container p-2">
            <img
              src={imageUrl(HERO_IMAGE, 720)}
              srcSet={imageSrcSet(HERO_IMAGE, [480, 720, 960])}
              sizes="(min-width: 1024px) 420px, 90vw"
              alt="Buket bunga mawar peach dan krisan putih dibungkus kertas kraft"
              className="aspect-[4/5] w-full rounded-arch object-cover"
              fetchPriority="high"
            />
          </div>
          <div className="absolute -bottom-8 -left-4 sm:-left-10">
            <div className="gold-sheen animate-seal-in rounded-full [--sheen-delay:1300ms] [animation-delay:500ms]">
              <BrandSeal eager size={144} alt="Segel PT. Syam Florist Jaya Abadi" className="size-28 drop-shadow-[0_10px_24px_rgba(0,0,0,.35)] sm:size-36 md:size-36" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SectionTitle({ eyebrow, title, id, action, className }: { eyebrow: string; title: string; id: string; action?: React.ReactNode; className?: string }) {
  return (
    <Reveal className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="flex max-w-2xl flex-col gap-2">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 id={id} className="font-display text-headline-lg md:text-display-md">
          {title}
        </h2>
      </div>
      {action}
    </Reveal>
  )
}

function Categories() {
  return (
    <section className="container-page py-space-2xl" aria-labelledby="kategori-title">
      <SectionTitle eyebrow="Kategori" id="kategori-title" title="Cari sesuai kebutuhan" />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORIES.map((category, i) => (
          <Reveal as="li" key={category} delay={i * 60}>
            <Link to={`/katalog?kategori=${category}`} className="group flex flex-col gap-3 rounded-arch">
              <span className="arch-frame block border border-gold/50 bg-surface-container p-1.5 transition-colors duration-300 group-hover:border-gold">
                <ProductImage
                  src={CATEGORY_MEDIA[category].image}
                  alt=""
                  width={360}
                  sizes="(min-width: 1024px) 16vw, 45vw"
                  className="rounded-arch"
                  imgClassName="transition-transform duration-700 ease-standard group-hover:scale-[1.06]"
                />
              </span>
              <span className="px-1 text-center">
                <span className="block font-display text-[22px] font-semibold leading-tight text-primary">{CATEGORY_LABEL[category]}</span>
                <span className="block text-body-sm text-on-surface-variant">{CATEGORY_MEDIA[category].caption}</span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}

function FeaturedProducts() {
  const products = useProducts()
  const featured = (products.data ?? []).filter((p) => p.isAvailable).sort((a, b) => b.soldCount - a.soldCount).slice(0, 4)

  return (
    <section className="border-y border-gold/25 bg-surface-container/70 py-space-2xl" aria-labelledby="unggulan-title">
      <div className="container-page">
        <SectionTitle
          eyebrow="Produk unggulan"
          id="unggulan-title"
          title="Paling sering dipesan"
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
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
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
            description="Semua produk unggulan sedang habis. Lihat katalog lengkap atau rancang pesanan custom."
            action={
              <Button asChild variant="outline">
                <Link to="/katalog">Lihat Katalog</Link>
              </Button>
            }
          />
        ) : (
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-5">
            {featured.map((p, i) => (
              <div key={p.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                <ProductCard product={p} index={i} eager={i < 2} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('flex gap-0.5 text-gold', className)} role="img" aria-label={`${value} dari 5 bintang`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn('size-4', i < Math.round(value) ? 'fill-current' : 'fill-transparent opacity-40')} aria-hidden="true" />
      ))}
    </span>
  )
}

function Reviews() {
  const reviews = useReviews()
  const data = reviews.data

  return (
    <section className="container-page py-space-2xl" aria-labelledby="ulasan-title">
      <div className="grid gap-10 lg:grid-cols-[320px_1fr] lg:gap-14">
        <Reveal className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-col gap-2">
            <Eyebrow>Ulasan pelanggan</Eyebrow>
            <h2 id="ulasan-title" className="font-display text-headline-lg md:text-display-md">
              Cerita dari mereka yang sudah memesan
            </h2>
          </div>
          {reviews.isPending ? (
            <Skeleton className="h-20 w-48" />
          ) : data && data.count > 0 ? (
            <div className="flex items-center gap-4">
              <span className="font-display text-[64px] font-semibold leading-none text-primary">{data.average.toLocaleString('id-ID', { minimumFractionDigits: 1 })}</span>
              <span className="flex flex-col gap-1">
                <Stars value={data.average} />
                <span className="text-body-sm text-on-surface-variant">dari {data.count} ulasan terverifikasi</span>
              </span>
            </div>
          ) : null}
          <p className="text-body-sm text-on-surface-variant">
            Ulasan hanya bisa ditulis oleh pelanggan yang pesanannya sudah selesai, lewat halaman{' '}
            <Link to="/cek-pesanan" className="font-semibold text-secondary underline underline-offset-2">
              Cek Pesanan
            </Link>
            .
          </p>
        </Reveal>

        {reviews.isPending ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-[1.5rem]" />
            ))}
          </div>
        ) : reviews.isError ? (
          <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} title="Ulasan belum bisa dimuat" />
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-[1.5rem] border border-dashed border-gold/60 p-8">
            <p className="font-display text-headline-sm text-primary">Belum ada ulasan yang ditampilkan</p>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Sudah menerima bunga dari kami? Buka Cek Pesanan dengan kode pesanan Anda untuk menulis ulasan pertama.
            </p>
            <Button asChild variant="outline">
              <Link to="/cek-pesanan">Tulis Ulasan</Link>
            </Button>
          </div>
        ) : (
          <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
            {data.items.slice(0, 6).map((r, i) => (
              <Reveal
                as="li"
                key={r.id}
                delay={(i % 3) * 80}
                className={cn(
                  'relative flex w-[85%] shrink-0 snap-start flex-col gap-4 rounded-[1.5rem] border border-gold/30 bg-surface-container-lowest p-6 md:w-auto',
                  i % 3 === 0 && 'md:col-span-2',
                )}
              >
                <span className="pointer-events-none absolute right-5 top-1 font-display text-[96px] leading-none text-gold-light" aria-hidden="true">
                  &rdquo;
                </span>
                <Stars value={r.rating} />
                <blockquote className={cn('relative font-display font-medium italic leading-snug text-on-surface', i % 3 === 0 ? 'text-[26px]' : 'text-[22px]')}>
                  {r.comment}
                </blockquote>
                <footer className="mt-auto flex items-center gap-3 border-t border-outline-variant pt-4">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary font-display text-[20px] text-gold-light" aria-hidden="true">
                    {r.name[0]}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-label-lg text-on-surface">{r.name}</span>
                    <span className="text-body-sm text-on-surface-variant">{formatDate(r.createdAt.slice(0, 10))}</span>
                  </span>
                </footer>
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function HowToOrder() {
  return (
    <section className="damask relative overflow-hidden bg-primary py-space-2xl text-on-primary" aria-labelledby="cara-title">
      <div className="container-page">
        <Reveal className="mb-10 flex max-w-2xl flex-col gap-2">
          <Eyebrow light>Cara pemesanan</Eyebrow>
          <h2 id="cara-title" className="font-display text-headline-lg text-on-primary md:text-display-md">
            Tiga langkah sampai bunga di tangan
          </h2>
        </Reveal>
        <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
          <span className="absolute left-7 right-7 top-7 hidden h-px bg-gold-light/40 md:block" aria-hidden="true" />
          {STEPS.map(({ title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 120} className="relative flex gap-5 md:flex-col">
              <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full border border-gold-light/70 bg-primary font-display text-[30px] italic text-gold-light">
                {i + 1}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-headline-md text-on-primary">{title}</h3>
                <p className="max-w-xs text-body-md text-on-primary/75">{text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
        <Reveal delay={360} className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="gold" size="lg">
            <Link to="/pesan">Mulai Pesan</Link>
          </Button>
          <Button asChild variant="outline-light" size="lg">
            <Link to="/cek-pesanan">Cek Status Pesanan</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

function AiCallout() {
  return (
    <section className="container-page py-space-2xl" aria-labelledby="ai-title">
      <Reveal className="relative grid items-center gap-8 overflow-hidden rounded-[2rem] border border-gold/40 bg-surface-container-lowest p-6 md:grid-cols-[1fr_auto] md:p-12">
        <LeafSprig className="pointer-events-none absolute -right-6 -top-6 h-64 text-gold/25 md:h-80" />
        <div className="relative flex max-w-2xl flex-col gap-4">
          <Eyebrow>Rekomendasi AI</Eyebrow>
          <h2 id="ai-title" className="font-display text-headline-lg md:text-display-md">
            Bingung memilih bunga yang pas?
          </h2>
          <p className="text-body-lg text-on-surface-variant">
            Ceritakan acaranya. Asisten kami menyarankan hingga tiga jenis bunga beserta maknanya, dan produk yang tersedia
            di katalog.
          </p>
          <ul className="flex flex-wrap gap-2">
            {QUICK_QUESTIONS.map((q) => (
              <li key={q}>
                <Link
                  to={`/rekomendasi?q=${encodeURIComponent(q)}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-outline-variant bg-background px-4 text-label-lg text-primary transition-colors hover:border-gold hover:bg-gold-pale"
                >
                  {q}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Button asChild size="lg" className="relative w-full md:w-auto">
          <Link to="/rekomendasi">
            <Sparkles aria-hidden="true" />
            Coba Rekomendasi AI
          </Link>
        </Button>
      </Reveal>
    </section>
  )
}

function Visit() {
  const shop = useShopSetting().data
  const waLink = useWaLink('Halo Syam Florist, saya ingin bertanya tentang buket bunga.')
  return (
    <section className="container-page pb-space-2xl" aria-labelledby="kunjungi-title">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
        <Reveal className="flex flex-col gap-5">
          <Eyebrow>Kunjungi toko</Eyebrow>
          <h2 id="kunjungi-title" className="font-display text-headline-lg md:text-display-md">
            Lihat bunganya langsung di Cimanggis
          </h2>
          <dl className="flex flex-col gap-4 text-body-md">
            <div className="flex gap-3">
              <dt>
                <MapPin className="mt-1 size-5 text-gold-deep" aria-label="Alamat" />
              </dt>
              <dd>{shop?.shopAddress ?? <Skeleton className="h-6 w-64" />}</dd>
            </div>
            <div className="flex gap-3">
              <dt>
                <Clock className="mt-1 size-5 text-gold-deep" aria-label="Jam buka" />
              </dt>
              <dd>{shop?.openHours ?? <Skeleton className="h-6 w-56" />}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="whatsapp">
              <a href={waLink} target="_blank" rel="noreferrer">
                <WhatsappIcon className="size-5" />
                Tanya via WhatsApp
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/kontak">Kontak & Jam Buka</Link>
            </Button>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <ShopMap frameClassName="aspect-[4/3] lg:aspect-[16/10]" />
        </Reveal>
      </div>
    </section>
  )
}

export default function Beranda() {
  useStaticSeo('/')
  return (
    <>
      <Hero />
      <Categories />
      <FeaturedProducts />
      <Reviews />
      <HowToOrder />
      <AiCallout />
      <Visit />
    </>
  )
}
