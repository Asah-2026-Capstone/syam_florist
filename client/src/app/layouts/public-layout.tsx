import * as React from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Clock, MapPin, Menu, ShoppingBag } from 'lucide-react'
import { Logo, WhatsappIcon } from '@/components/shared/misc'
import { LeafSprig } from '@/components/shared/botanical'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useShopSetting } from '@/hooks/queries'
import { useWaLink } from '@/hooks/use-shop'
import { useOrderCart } from '@/lib/custom-draft'
import { SHOP_INFO } from '@/lib/shop-info'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/', label: 'Beranda' },
  { to: '/katalog', label: 'Katalog' },
  { to: '/rekomendasi', label: 'Rekomendasi AI' },
  { to: '/pesan', label: 'Pesan' },
  { to: '/cek-pesanan', label: 'Cek Pesanan' },
]

const MOBILE_NAV = [...NAV, { to: '/tentang', label: 'Tentang Kami' }, { to: '/kontak', label: 'Kontak & Lokasi' }]

/** Jumlah isi pesanan yang belum dikirim (rangkaian custom + produk katalog) */
function useCartCount() {
  const c = useOrderCart()
  return c.customItems.length + c.items.length
}

function CartBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-label-md text-on-secondary">
      {count}
      <span className="sr-only"> item di pesanan</span>
    </span>
  )
}

function Header() {
  const [open, setOpen] = React.useState(false)
  const location = useLocation()
  const WA_LINK = useWaLink('Halo Syam Florist, saya ingin bertanya tentang buket bunga.')
  const cartCount = useCartCount()
  React.useEffect(() => setOpen(false), [location.pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-gold/30 bg-background/90 shadow-header backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Logo to={null} />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu utama">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'relative flex h-11 items-center px-4 text-label-lg transition-colors duration-200 after:absolute after:inset-x-4 after:bottom-1.5 after:h-px after:origin-left after:bg-gold after:transition-transform after:duration-300 after:ease-standard hover:text-primary hover:after:scale-x-100',
                  isActive ? 'text-primary after:scale-x-100' : 'text-on-surface-variant after:scale-x-0',
                )
              }
            >
              {item.label}
              {item.to === '/pesan' && <CartBadge count={cartCount} />}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="whatsapp" className="hidden md:inline-flex">
            <a href={WA_LINK} target="_blank" rel="noreferrer">
              <WhatsappIcon className="size-5" />
              Chat WhatsApp
            </a>
          </Button>
          <Button asChild variant="whatsapp" size="icon" className="md:hidden">
            <a href={WA_LINK} target="_blank" rel="noreferrer" aria-label="Chat WhatsApp Syam Florist">
              <WhatsappIcon className="size-5" />
            </a>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Buka menu">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>Mau ke mana hari ini?</SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col gap-1" aria-label="Menu utama">
                {MOBILE_NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-12 items-center rounded-xl px-4 text-body-lg font-semibold transition-colors',
                        isActive ? 'bg-gold-pale text-primary' : 'text-on-surface hover:bg-surface-container-high',
                      )
                    }
                  >
                    {item.label}
                    {item.to === '/pesan' && <CartBadge count={cartCount} />}
                  </NavLink>
                ))}
              </nav>
              <Button asChild variant="whatsapp" size="lg" className="w-full">
                <a href={WA_LINK} target="_blank" rel="noreferrer">
                  <WhatsappIcon className="size-5" />
                  Chat WhatsApp
                </a>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const shop = useShopSetting().data
  return (
    <footer className="damask relative overflow-hidden border-t-4 border-gold-light/60 bg-primary-container text-on-primary">
      <LeafSprig className="pointer-events-none absolute -right-6 -top-4 h-56 text-gold-light/15" />
      <div className="container-page relative grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:py-14">
        <div className="flex flex-col gap-4">
          <Logo light to={null} />
          <p className="max-w-sm text-body-md text-on-primary/80">
            Toko buket bunga di Depok untuk wisuda, sidang, pernikahan, ulang tahun, duka cita, dan pembukaan usaha.
            Dirangkai segar setiap hari.
          </p>
          <div className="flex gap-2">
            <a
              href={SHOP_INFO.instagramUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Instagram @${SHOP_INFO.instagram}`}
              className="inline-flex min-h-11 items-center rounded-full border border-gold-light/40 px-4 text-label-lg transition-colors hover:bg-on-primary/10"
            >
              Instagram
            </a>
            <a
              href={SHOP_INFO.tiktokUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border border-gold-light/40 px-4 text-label-lg transition-colors hover:bg-on-primary/10"
            >
              TikTok
            </a>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-headline-sm text-gold-light">Kunjungi Toko</h2>
          <a href={SHOP_INFO.mapsUrl} target="_blank" rel="noreferrer" className="flex gap-2 text-body-sm text-on-primary/80 transition-colors hover:text-on-primary">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {shop?.shopAddress ?? 'Memuat alamat toko...'}
          </a>
          <p className="flex gap-2 text-body-sm text-on-primary/80">
            <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {shop?.openHours ?? 'Memuat jam operasional...'}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="mb-2 font-display text-headline-sm text-gold-light">Tautan</h2>
          {[
            { to: '/katalog', label: 'Katalog Produk' },
            { to: '/rekomendasi', label: 'Rekomendasi Bunga AI' },
            { to: '/cek-pesanan', label: 'Cek Status Pesanan' },
            { to: '/tentang', label: 'Tentang Kami' },
            { to: '/kontak', label: 'Kontak & Lokasi' },
          ].map((l) => (
            <Link key={l.to} to={l.to} className="flex min-h-11 items-center text-body-md text-on-primary/80 transition-colors hover:text-on-primary md:min-h-9">
              {l.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="border-t border-on-primary/15">
        <p className="container-page py-5 text-body-sm text-on-primary/70">
          © {new Date().getFullYear()} PT. Syam Florist Jaya Abadi, Depok.
        </p>
      </div>
    </footer>
  )
}

/** Tombol Pesan mengambang di HP. Disembunyikan di halaman yang sudah punya aksi utama sendiri. */
function FloatingOrderButton() {
  const { pathname } = useLocation()
  const count = useCartCount()
  const hidden = pathname.startsWith('/pesan') || pathname.startsWith('/produk/')
  if (hidden) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden">
      <Button asChild size="lg" className="pointer-events-auto w-full max-w-sm shadow-overlay">
        <Link to="/pesan">
          <ShoppingBag aria-hidden="true" />
          {count > 0 ? `Lihat Pesanan (${count})` : 'Pesan Sekarang'}
        </Link>
      </Button>
    </div>
  )
}

export function PublicLayout() {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#konten"
        className="sr-only z-50 rounded-xl bg-primary px-4 py-3 text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lompat ke konten
      </a>
      <Header />
      <main id="konten" className="flex-1 pb-24 md:pb-0">
        {/* key = pathname: animasi masuk diputar ulang setiap pindah halaman */}
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <Footer />
      <FloatingOrderButton />
    </div>
  )
}
