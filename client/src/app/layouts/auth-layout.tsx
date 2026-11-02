import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { LeafSprig } from '@/components/shared/botanical'
import { Logo } from '@/components/shared/misc'

export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <LeafSprig className="pointer-events-none absolute -left-8 top-10 h-72 -rotate-12 md:h-96" />
      <LeafSprig className="pointer-events-none absolute -right-6 bottom-6 h-64 rotate-[160deg] text-secondary/15 md:h-80" />
      <div className="relative flex w-full max-w-md flex-col items-center gap-6">
        <Logo />
        <main className="w-full">
          <Outlet />
        </main>
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-label-lg text-on-surface-variant hover:text-primary">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke website
        </Link>
      </div>
    </div>
  )
}
