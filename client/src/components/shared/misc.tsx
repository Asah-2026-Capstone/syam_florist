import * as React from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatRupiah, formatThousands, parseThousands } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SprigDivider } from './botanical'

export function BrandSeal({ className, eager, size = 48, alt = '' }: { className?: string; eager?: boolean; size?: number; alt?: string }) {
  return (
    <img
      src="/brand/logo-128.webp"
      srcSet="/brand/logo-128.webp 128w, /brand/logo-360.webp 360w"
      sizes={`${size}px`}
      alt={alt}
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('size-10 shrink-0 md:size-12', className)}
    />
  )
}

/** `to={null}` = logo biasa, tidak bisa diklik (dipakai di navbar publik yang sudah punya menu Beranda). */
export function Logo({ to = '/', className, light = false }: { to?: string | null; className?: string; light?: boolean }) {
  const wordmark = (
    <span className={cn('font-display text-[26px] font-semibold leading-none tracking-tight', light ? 'text-on-primary' : 'text-primary')}>
      Syam Florist
    </span>
  )
  if (to === null) {
    return (
      <span className={cn('inline-flex min-h-11 select-none items-center gap-2.5', className)}>
        <BrandSeal eager />
        {wordmark}
      </span>
    )
  }
  return (
    <Link to={to} className={cn('group inline-flex min-h-11 items-center gap-2.5 rounded-lg', className)} aria-label="Syam Florist, ke beranda">
      <BrandSeal eager className="transition-transform duration-700 ease-standard group-hover:rotate-[20deg]" />
      {wordmark}
    </Link>
  )
}

/** Penanda kecil di atas judul: teks miring serif dengan garis emas pendek */
export function Eyebrow({ children, className, light = false }: { children: React.ReactNode; className?: string; light?: boolean }) {
  return (
    <p className={cn('inline-flex items-center gap-3 font-display text-[19px] font-medium italic', light ? 'text-gold-light' : 'text-gold-deep', className)}>
      <span className={cn('h-px w-8', light ? 'bg-gold-light/70' : 'bg-gold')} aria-hidden="true" />
      {children}
    </p>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  className,
  children,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
  children?: React.ReactNode
}) {
  return (
    <header className={cn('flex flex-col gap-3', className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="font-display text-headline-md md:text-headline-lg">{title}</h1>
      <SprigDivider className="-mt-1" />
      {description && <p className="max-w-2xl text-body-md text-on-surface-variant md:text-body-lg">{description}</p>}
      {children}
    </header>
  )
}

export function Price({ value, className }: { value: number; className?: string }) {
  return <span className={cn('font-body font-bold tabular-nums', className)}>{formatRupiah(value)}</span>
}

export function CopyButton({ text, label, toastText }: { text: string; label: string; toastText: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(toastText)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Gagal menyalin', { description: 'Silakan salin secara manual.' })
    }
  }
  return (
    <Button type="button" variant="outline" size="icon" onClick={copy} aria-label={label}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </Button>
  )
}

type RupiahInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'prefix'> & {
  value: number | undefined
  onChange: (value: number) => void
}

export const RupiahInput = React.forwardRef<HTMLInputElement, RupiahInputProps>(({ value, onChange, ...props }, ref) => (
  <Input
    ref={ref}
    prefix="Rp"
    inputMode="numeric"
    autoComplete="off"
    value={value ? formatThousands(value) : ''}
    onChange={(e) => onChange(parseThousands(e.target.value))}
    className="tabular-nums"
    {...props}
  />
))
RupiahInput.displayName = 'RupiahInput'

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Navigasi halaman">
      <p className="text-body-sm text-on-surface-variant">
        Menampilkan {from}–{to} dari {total}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Halaman sebelumnya">
          <ChevronLeft aria-hidden="true" />
        </Button>
        <span className="min-w-16 text-center text-label-lg tabular-nums">
          {page} / {pages}
        </span>
        <Button variant="ghost" size="icon" disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label="Halaman berikutnya">
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

/** Ikon WhatsApp sederhana (Lucide tidak menyediakan logo merek) */
export function WhatsappIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

export function whatsappLink(phone: string, message: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
