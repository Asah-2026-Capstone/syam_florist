import * as React from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useMatches, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { BarChart3, Bell, ExternalLink, LayoutDashboard, LineChart, Loader2, LogOut, MoreHorizontal, Package, PlusCircle, ReceiptText, MessageSquareQuote, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/shared/misc'
import { ErrorState } from '@/components/shared/states'
import { ApiError } from '@/lib/api/errors'
import { UNAUTHORIZED_EVENT } from '@/lib/api/http'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useDashboard, useLogout, useSession } from '@/hooks/queries'
import { useSeo } from '@/lib/seo'
import { errorMessage } from '@/lib/api/errors'
import { ROLE_LABEL } from '@/lib/labels'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', short: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/pesanan', label: 'Pesanan', short: 'Pesanan', icon: ReceiptText },
  { to: '/admin/transaksi/baru', label: 'Transaksi Baru', short: 'Transaksi', icon: PlusCircle },
  { to: '/admin/produk', label: 'Produk', short: 'Produk', icon: Package },
  { to: '/admin/ulasan', label: 'Ulasan', short: 'Ulasan', icon: MessageSquareQuote },
  { to: '/admin/laporan', label: 'Laporan', short: 'Laporan', icon: BarChart3 },
  { to: '/admin/analisis', label: 'Analisis Data', short: 'Analisis', icon: LineChart },
]

// Menu khusus Superadmin
const SUPERADMIN_NAV = [{ to: '/admin/staf', label: 'Kelola Staf', short: 'Staf', icon: Users }]

function useNav() {
  const session = useSession()
  return session.data?.role === 'SUPERADMIN' ? [...NAV, ...SUPERADMIN_NAV] : NAV
}

export interface RouteHandle {
  title?: string
}

function usePageHeading() {
  const matches = useMatches()
  const handle = [...matches].reverse().find((m) => (m.handle as RouteHandle | undefined)?.title)?.handle as RouteHandle | undefined
  return handle?.title ?? 'Admin'
}

function useSignOut() {
  const navigate = useNavigate()
  const logout = useLogout()
  return {
    pending: logout.isPending,
    signOut: () =>
      logout.mutate(undefined, {
        onSuccess: () => {
          toast.success('Anda sudah keluar')
          navigate('/admin/login')
        },
        onError: (e) => toast.error('Gagal keluar', { description: errorMessage(e) }),
      }),
  }
}

function Sidebar() {
  const { signOut, pending } = useSignOut()
  const nav = useNav()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-outline-variant bg-surface-container px-4 py-5 lg:flex">
      <Logo to="/admin/dashboard" className="px-2" />
      <p className="mt-1 px-2 text-label-md uppercase text-on-surface-variant">Panel Admin</p>
      <nav className="mt-8 flex flex-col gap-1" aria-label="Menu admin">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-label-lg transition-colors duration-150',
                isActive ? 'bg-primary text-on-primary shadow-card' : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary',
              )
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-outline-variant pt-4">
        <Link
          to="/"
          target="_blank"
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-label-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
        >
          <ExternalLink className="size-5" aria-hidden="true" />
          Lihat Website
        </Link>
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-label-lg text-error transition-colors hover:bg-error-container disabled:opacity-50"
        >
          <LogOut className="size-5" aria-hidden="true" />
          {pending ? 'Memproses...' : 'Keluar'}
        </button>
      </div>
    </aside>
  )
}

/** Jumlah menu yang tampil langsung di bar bawah (mobile); sisanya ada di "Lainnya" */
const BOTTOM_PRIMARY = 4

function BottomNav() {
  const nav = useNav()
  const { pathname } = useLocation()
  const [moreOpen, setMoreOpen] = React.useState(false)
  const primary = nav.slice(0, BOTTOM_PRIMARY)
  const more = nav.slice(BOTTOM_PRIMARY)
  const moreActive = more.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`))

  const item = (active: boolean) =>
    cn(
      'flex h-16 w-full flex-col items-center justify-center gap-1 whitespace-nowrap text-label-md transition-colors',
      active ? 'text-secondary' : 'text-on-surface-variant hover:text-primary',
    )
  const pill = (active: boolean) => cn('flex h-8 w-14 items-center justify-center rounded-full transition-colors', active && 'bg-secondary-fixed')

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 shadow-bar backdrop-blur pb-safe lg:hidden"
      aria-label="Menu admin"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {primary.map(({ to, short, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} className={({ isActive }) => item(isActive)}>
              {({ isActive }) => (
                <>
                  <span className={pill(isActive)}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {short}
                </>
              )}
            </NavLink>
          </li>
        ))}
        {more.length > 0 && (
          <li>
            <button type="button" onClick={() => setMoreOpen(true)} className={item(moreActive)} aria-haspopup="dialog" aria-expanded={moreOpen}>
              <span className={pill(moreActive)}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </span>
              Lainnya
            </button>
          </li>
        )}
      </ul>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Menu lainnya</SheetTitle>
            <SheetDescription className="sr-only">Menu admin yang tidak tampil di bar bawah</SheetDescription>
          </SheetHeader>
          <ul className="grid grid-cols-2 gap-3">
            {more.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-label-lg transition-colors',
                      isActive
                        ? 'border-secondary bg-secondary-fixed text-secondary'
                        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-high hover:text-primary',
                    )
                  }
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </nav>
  )
}

function TopBar({ title }: { title: string }) {
  const session = useSession()
  const dashboard = useDashboard()
  const { signOut, pending } = useSignOut()
  const newOrders = dashboard.data?.newOrders ?? 0
  const name = session.data?.name ?? 'Admin'
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')

  return (
    <header className="sticky top-0 z-20 border-b border-outline-variant bg-background/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <h1 className="truncate font-display text-headline-sm md:text-headline-md">{title}</h1>
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link
              to="/admin/pesanan?orderStatus=MENUNGGU_KONFIRMASI"
              aria-label={newOrders ? `${newOrders} pesanan baru menunggu konfirmasi` : 'Tidak ada pesanan baru'}
            >
              <Bell aria-hidden="true" />
              {newOrders > 0 && (
                <span className="absolute right-1.5 top-1.5 flex min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-label-sm tabular-nums text-on-secondary">
                  {newOrders}
                </span>
              )}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex min-h-11 items-center gap-2 rounded-xl px-2 transition-colors hover:bg-surface-container-high"
                aria-label="Menu akun admin"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-label-md text-on-primary">{initials}</span>
                <span className="hidden text-label-lg text-on-surface md:block">{name}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="flex flex-col gap-0.5">
                <span>{session.data?.email ?? 'Admin'}</span>
                {session.data && <span className="text-body-sm font-normal text-on-surface-variant">{ROLE_LABEL[session.data.role]}</span>}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/" target="_blank">
                  <ExternalLink aria-hidden="true" />
                  Lihat Website
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={signOut} disabled={pending} className="text-error focus:bg-error-container">
                <LogOut aria-hidden="true" />
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

/** Route guard: seluruh /admin/* (kecuali /admin/login) wajib sesi admin yang valid */
function useAdminGuard() {
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const loginPath = `/admin/login?next=${encodeURIComponent(location.pathname + location.search)}`

  React.useEffect(() => {
    const onUnauthorized = () => {
      queryClient.removeQueries({ queryKey: ['admin'] })
      toast.error('Sesi Anda sudah berakhir', { description: 'Silakan masuk kembali.' })
      navigate(loginPath, { replace: true })
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [navigate, queryClient, loginPath])

  return { session, loginPath }
}

export function AdminLayout() {
  const title = usePageHeading()
  useSeo({ title: `${title} · Admin`, noindex: true })
  const { session, loginPath } = useAdminGuard()

  if (session.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-on-surface-variant" role="status">
        <Loader2 className="mr-2 size-5 animate-spin" aria-hidden="true" />
        Memeriksa sesi admin...
      </div>
    )
  }
  if (session.isError) {
    if (session.error instanceof ApiError && session.error.code === 'UNAUTHORIZED') return <Navigate to={loginPath} replace />
    return (
      <div className="container-page flex min-h-screen items-center justify-center py-10">
        <ErrorState error={session.error} onRetry={() => session.refetch()} retrying={session.isFetching} title="Panel admin belum bisa dibuka" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="lg:pl-60">
        <TopBar title={title} />
        <main className="px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
          <React.Suspense fallback={null}>
            <Outlet />
          </React.Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
