import * as React from 'react'
import { cn } from '@/lib/utils'

export function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * true hanya sekali per sesi browser untuk `key` (dan tidak pernah jika pengguna memilih kurangi gerakan).
 * Diputuskan saat `enabled` pertama kali true, supaya bisa menunggu data dimuat dulu.
 */
export function useOncePerSession(key: string, enabled = true) {
  const [active, setActive] = React.useState(false)
  const decided = React.useRef(false)

  // useLayoutEffect agar tidak ada satu frame tampilan statis sebelum animasi mulai
  React.useLayoutEffect(() => {
    if (!enabled || decided.current) return
    decided.current = true
    if (prefersReducedMotion()) return
    try {
      if (sessionStorage.getItem(key) !== null) return
      sessionStorage.setItem(key, '1')
    } catch {
      /* storage diblokir: tetap jalan, mungkin muncul lagi saat refresh */
    }
    setActive(true)
  }, [enabled, key])

  return active
}

const PETAL_COLORS = ['text-gold-light', 'text-gold-pale', 'text-on-primary-container']

// Nilai acak tapi deterministik (golden ratio) supaya sebaran kelopak rata dan tidak bergerombol
function makePetals(count: number, slow: number, opacity: number, startDelay: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = (n: number) => ((((i + 1) * 0.618033988 * n) % 1) + 1) % 1
    return {
      left: 4 + r(1) * 92,
      size: 10 + r(3) * 9,
      delay: startDelay + r(5) * 1400 * slow,
      duration: (3200 + r(7) * 1600) * slow,
      sway: (r(11) - 0.5) * 70,
      rotate: r(13) * 360,
      opacity: (0.55 + r(17) * 0.4) * opacity,
      color: PETAL_COLORS[i % PETAL_COLORS.length],
    }
  })
}

interface PetalFallProps {
  count?: number
  /** Pengali durasi; 1.5 = 50% lebih pelan */
  slow?: number
  /** Pengali opacity kelopak (0–1) */
  opacity?: number
  /** Jeda sebelum kelopak pertama jatuh (ms) */
  startDelay?: number
}

/**
 * Kelopak bunga jatuh pelan di dalam elemen induk (induk harus relative + overflow-hidden,
 * dan kontennya diberi z-index di atas kelopak). Diputar sekali lalu dilepas dari DOM.
 */
export function PetalFall({ count = 14, slow = 1, opacity = 1, startDelay = 0 }: PetalFallProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [fall, setFall] = React.useState(360)
  const [done, setDone] = React.useState(false)
  const petals = React.useMemo(() => makePetals(count, slow, opacity, startDelay), [count, slow, opacity, startDelay])

  React.useLayoutEffect(() => {
    const h = ref.current?.offsetHeight
    if (h) setFall(h + 24)
  }, [])

  React.useEffect(() => {
    const longest = Math.max(...petals.map((p) => p.delay + p.duration))
    const timer = setTimeout(() => setDone(true), longest + 200)
    return () => clearTimeout(timer)
  }, [petals])

  if (done) return null
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {petals.map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 20 24"
          width={p.size}
          height={p.size * 1.2}
          className={cn('petal', p.color)}
          style={
            {
              left: `${p.left}%`,
              '--fall': `${fall}px`,
              '--sway': `${p.sway}px`,
              '--r0': `${p.rotate}deg`,
              '--o': p.opacity,
              '--delay': `${p.delay}ms`,
              '--dur': `${p.duration}ms`,
            } as React.CSSProperties
          }
        >
          <path d="M10 1C16 7 17 16 10 23C3 16 4 7 10 1Z" fill="currentColor" />
          <path d="M10 5V19" stroke="rgba(92,45,53,.18)" strokeWidth={0.8} strokeLinecap="round" />
        </svg>
      ))}
    </div>
  )
}
