// Ornamen botani tipis (SVG ringan) sebagai aksen dekoratif (PRD Bab 4).
import { cn } from '@/lib/utils'

export function LeafSprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 160" fill="none" aria-hidden="true" className={cn('text-primary/15', className)}>
      <path d="M60 158C60 110 58 60 62 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {[
        [62, 30, -1],
        [61, 52, 1],
        [60, 74, -1],
        [60, 96, 1],
        [60, 118, -1],
      ].map(([x, y, dir], i) => (
        <path
          key={i}
          d={`M${x} ${y}c${dir * 10}-14 ${dir * 30}-18 ${dir * 44}-14c${-dir * 8} 14 ${-dir * 26} 20 ${-dir * 44} 14Z`}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

export function FlowerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path d="M16 29V15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M16 20c-3.4-.2-6-2.6-6.3-6.2 3.4.1 6 2.3 6.3 6.2Zm0 0c3.4-.2 6-2.6 6.3-6.2-3.4.1-6 2.3-6.3 6.2Z"
        fill="currentColor"
        opacity=".85"
      />
      <circle cx="16" cy="9" r="4" fill="#C98A7D" />
      <circle cx="16" cy="9" r="1.6" fill="#845147" />
    </svg>
  )
}

/** Garis pemisah bergaya daun untuk judul section */
export function SprigDivider({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 12" fill="none" aria-hidden="true" className={cn('h-3 w-28 text-secondary/70', className)}>
      <path d="M2 6h46M72 6h46" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path d="M60 1c3 2 3 8 0 10-3-2-3-8 0-10Z" fill="currentColor" />
      <path d="M53 6c2-3 5-3 7 0-2 3-5 3-7 0ZM67 6c-2-3-5-3-7 0 2 3 5 3 7 0Z" fill="currentColor" opacity=".6" />
    </svg>
  )
}
