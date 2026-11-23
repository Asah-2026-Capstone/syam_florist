import * as React from 'react'
import { useOncePerSession } from '@/components/shared/petal-fall'
import { cn } from '@/lib/utils'

export { PetalFall } from '@/components/shared/petal-fall'

/**
 * true hanya pada kunjungan pertama ke halaman sukses untuk pesanan ini (per sesi browser),
 * supaya perayaan tidak diputar ulang tiap refresh atau setelah unggah bukti.
 */
export function useCelebrateOnce(code: string, enabled: boolean) {
  return useOncePerSession(`syam:celebrated:${code}`, enabled)
}

/** Ikon centang yang "digambar": lingkaran dulu, lalu tanda centang. */
export function AnimatedCheck({ animate, className }: { animate: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" pathLength={1} className={cn(animate && 'draw-stroke')} style={{ '--draw-delay': '250ms' } as React.CSSProperties} />
      <path d="M10.5 16.5l3.8 3.8 7.4-8" pathLength={1} className={cn(animate && 'draw-stroke')} style={{ '--draw-delay': '800ms', '--draw-duration': '420ms' } as React.CSSProperties} />
    </svg>
  )
}
