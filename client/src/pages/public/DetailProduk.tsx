import { Link, useParams } from 'react-router-dom'
import { CalendarCheck, ChevronRight, PackageX, ShoppingBag, Truck, Wallet } from 'lucide-react'
import { ImageGallery } from '@/components/product/image-gallery'
import { ProductCard, ProductCardSkeleton } from '@/components/product/product-card'
import { Price, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { AvailabilityBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useProduct, useProducts, useShopSetting } from '@/hooks/queries'
import { ApiError } from '@/lib/api/errors'
import { imageUrl } from '@/lib/images'
import { siteUrl, useSeo } from '@/lib/seo'
import { CATEGORY_LABEL, OCCASION_LABEL } from '@/lib/labels'
import type { Product } from '@/lib/types'

function DetailSkeleton() {
  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-12 lg:py-12" aria-busy="true" aria-label="Memuat produk">
      <Skeleton className="aspect-[4/5] w-full rounded-2xl lg:col-span-7" />
      <div className="flex flex-col gap-4 lg:col-span-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  )
}

function RelatedProducts({ product }: { product: Product }) {
  const all = useProducts()
  const related = (all.data ?? [])
    .filter(
      (p) =>
        p.id !== product.id &&
        p.isAvailable &&
        (p.category === product.category || p.occasions.some((o) => product.occasions.includes(o))),
    )
    .slice(0, 4)
  if (all.isError) return null
  return (
    <section className="container-page pb-8" aria-labelledby="serupa-title">
      <h2 id="serupa-title" className="mb-5 font-display text-headline-md">
        {product.isAvailable ? 'Mungkin Anda juga suka' : 'Produk serupa yang tersedia'}
      </h2>
      {all.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : related.length === 0 ? (
        <p className="text-body-md text-on-surface-variant">
          Belum ada produk serupa. <Link to="/katalog" className="font-semibold text-secondary underline">Lihat katalog lengkap</Link>.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {related.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </section>
  )
}

export default function DetailProduk() {
  const { slug = '' } = useParams()
  const query = useProduct(slug)
  const shop = useShopSetting().data
  const p = query.data
  useSeo(
    p
      ? {
          title: `${p.name} · ${CATEGORY_LABEL[p.category]}`,
          description: `${p.description.slice(0, 150).trim()}${p.description.length > 150 ? '…' : ''}`,
          image: p.imageUrls[0] ? imageUrl(p.imageUrls[0], 1200, false) : undefined,
          type: 'product',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.name,
            description: p.description,
            image: p.imageUrls.map((u) => imageUrl(u, 1200, false)),
            category: CATEGORY_LABEL[p.category],
            brand: { '@type': 'Brand', name: 'Syam Florist' },
            offers: {
              '@type': 'Offer',
              price: p.price,
              priceCurrency: 'IDR',
              availability: p.isAvailable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: `${siteUrl()}/produk/${p.slug}`,
            },
          },
        }
      : { title: 'Detail Produk', noindex: query.isError },
  )

  if (query.isPending) return <DetailSkeleton />
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.code === 'NOT_FOUND'
    return (
      <div className="container-page py-12">
        {notFound ? (
          <EmptyState
            icon={<PackageX aria-hidden="true" />}
            title="Produk tidak ditemukan"
            description="Produk ini mungkin sudah tidak dijual atau tautannya salah. Silakan lihat produk lain di katalog kami."
            action={
              <Button asChild>
                <Link to="/katalog">Lihat Katalog</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Produk belum bisa dimuat" />
        )}
      </div>
    )
  }

  const product = query.data
  const waText = `Halo Syam Florist, saya ingin bertanya tentang ${product.name}.`
  const waHref = shop ? whatsappLink(shop.whatsappAdmin, waText) : undefined
  return (
    <>
      <div className="container-page pb-28 pt-6 md:pb-12 lg:pt-10">
        <nav aria-label="Jejak navigasi" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1 text-body-sm text-on-surface-variant">
            <li>
              <Link to="/katalog" className="inline-flex min-h-11 items-center hover:text-primary md:min-h-0">
                Katalog
              </Link>
            </li>
            <ChevronRight className="size-4" aria-hidden="true" />
            <li>
              <Link to={`/katalog?kategori=${product.category}`} className="inline-flex min-h-11 items-center hover:text-primary md:min-h-0">
                {CATEGORY_LABEL[product.category]}
              </Link>
            </li>
            <ChevronRight className="size-4" aria-hidden="true" />
            <li aria-current="page" className="line-clamp-1 font-semibold text-on-surface">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <ImageGallery images={product.imageUrls} alt={product.name} dimmed={!product.isAvailable} />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-5 lg:self-start lg:sticky lg:top-28">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-label-md uppercase text-on-surface-variant">{CATEGORY_LABEL[product.category]}</span>
                <AvailabilityBadge available={product.isAvailable} />
              </div>
              <h1 className="font-display text-headline-md md:text-headline-lg">{product.name}</h1>
              <Price value={product.price} className="text-headline-sm text-secondary md:text-headline-md" />
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="font-body text-label-lg text-on-surface">Cocok untuk acara</h2>
              <ul className="flex flex-wrap gap-2">
                {product.occasions.map((o) => (
                  <li key={o}>
                    <Link
                      to={`/katalog?acara=${o}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-outline-variant bg-surface-container-lowest px-4 text-label-lg text-on-surface transition-colors hover:border-primary/60 md:min-h-9"
                    >
                      {OCCASION_LABEL[o]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="font-body text-label-lg text-on-surface">Deskripsi</h2>
              <p className="whitespace-pre-line text-body-md text-on-surface-variant">{product.description}</p>
            </div>

            <ul className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-container-low/80 p-4 text-body-sm text-on-surface">
              <li className="flex gap-3">
                <CalendarCheck className="size-5 shrink-0 text-secondary" aria-hidden="true" />
                Pesan paling cepat untuk besok (H+1). Jam ambil 08.00–20.00 WIB (Minggu 09.00–17.00).
              </li>
              <li className="flex gap-3">
                <Truck className="size-5 shrink-0 text-secondary" aria-hidden="true" />
                Ambil di toko atau diantar. Ongkos kirim dikonfirmasi lewat WhatsApp.
              </li>
              <li className="flex gap-3">
                <Wallet className="size-5 shrink-0 text-secondary" aria-hidden="true" />
                Bayar DP {shop?.dpPercent ?? 50}% lewat transfer, pelunasan sebelum pengambilan.
              </li>
            </ul>

            {!product.isAvailable && (
              <p role="status" className="rounded-xl border border-soldout/30 bg-error-container px-4 py-3 text-body-sm text-error">
                Maaf, produk ini sedang habis. Lihat produk serupa di bawah atau ajukan pesanan custom dengan model mirip.
              </p>
            )}

            <div className="hidden flex-col gap-3 md:flex">
              {product.isAvailable ? (
                <Button asChild variant="secondary" size="lg">
                  <Link to={`/pesan?produk=${product.slug}`}>
                    <ShoppingBag aria-hidden="true" />
                    Pesan Sekarang
                  </Link>
                </Button>
              ) : (
                <>
                  <Button size="lg" variant="secondary" disabled>
                    Stok Habis
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link to="/pesan/custom">Pesan Custom Serupa</Link>
                  </Button>
                </>
              )}
              <Button asChild size="lg" variant="whatsapp">
                <a href={waHref} target="_blank" rel="noreferrer">
                  <WhatsappIcon className="size-5" />
                  Tanya via WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <RelatedProducts product={product} />

      {/* Bar aksi tetap di HP */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 shadow-bar backdrop-blur md:hidden">
        <div className="container-page flex items-center gap-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="text-body-sm text-on-surface-variant">Harga</p>
            <Price value={product.price} className="text-title-md text-secondary" />
          </div>
          <Button asChild variant="whatsapp" size="icon">
            <a href={waHref} target="_blank" rel="noreferrer" aria-label="Tanya via WhatsApp">
              <WhatsappIcon className="size-5" />
            </a>
          </Button>
          {product.isAvailable ? (
            <Button asChild variant="secondary" className="flex-1">
              <Link to={`/pesan?produk=${product.slug}`}>Pesan Sekarang</Link>
            </Button>
          ) : (
            <Button variant="secondary" className="flex-1" disabled>
              Stok Habis
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
