import * as React from 'react'

// Satu IntersectionObserver dipakai bersama oleh semua elemen yang ingin "muncul saat di-scroll".
let observer: IntersectionObserver | null = null
const callbacks = new Map<Element, () => void>()

function getObserver() {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        callbacks.get(entry.target)?.()
        callbacks.delete(entry.target)
        observer?.unobserve(entry.target)
      }
    },
    // Muncul sedikit setelah elemen masuk layar, bukan tepat di tepi bawah
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  )
  return observer
}

/** Mengembalikan ref + status apakah elemen sudah pernah terlihat (hanya sekali, tidak diulang). */
export function useReveal<T extends Element = HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [shown, setShown] = React.useState(false)

  React.useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return
    }
    const io = getObserver()
    callbacks.set(el, () => setShown(true))
    io.observe(el)
    return () => {
      callbacks.delete(el)
      io.unobserve(el)
    }
  }, [shown])

  return [ref, shown] as const
}

/** Atribut untuk elemen yang di-reveal. Gaya animasinya ada di globals.css ([data-reveal]). */
export function revealProps(shown: boolean, delay = 0) {
  return {
    'data-reveal': shown ? 'in' : '',
    style: delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined,
  }
}
