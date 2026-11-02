import { Link } from 'react-router-dom'
import { Home, LayoutGrid } from 'lucide-react'
import { FlowerMark, LeafSprig } from '@/components/shared/botanical'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/use-page-title'

export default function NotFound() {
  usePageTitle('Halaman Tidak Ditemukan')
  return (
    <div className="container-page relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden py-16 text-center">
      <LeafSprig className="pointer-events-none absolute left-0 top-8 h-64 -rotate-12 md:left-16" />
      <LeafSprig className="pointer-events-none absolute bottom-4 right-0 h-56 rotate-[200deg] text-secondary/15 md:right-16" />
      <div className="relative flex animate-fade-up flex-col items-center gap-4">
        <div className="flex items-center gap-1 font-display text-[88px] font-semibold leading-none text-primary md:text-[120px]" aria-hidden="true">
          4
          <span className="flex size-20 items-center justify-center rounded-full bg-secondary-fixed md:size-28">
            <FlowerMark className="size-12 text-primary md:size-16" />
          </span>
          4
        </div>
        <h1 className="font-display text-headline-md md:text-headline-lg">Halaman ini sudah layu</h1>
        <p className="max-w-md text-body-lg text-on-surface-variant">
          Maaf, halaman yang Anda cari tidak ditemukan atau sudah dipindahkan. Yuk kembali dan lihat bunga segar kami.
        </p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link to="/">
              <Home aria-hidden="true" />
              Kembali ke Beranda
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/katalog">
              <LayoutGrid aria-hidden="true" />
              Lihat Katalog
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
