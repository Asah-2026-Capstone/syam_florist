import { useEffect } from 'react'

const SUFFIX = 'Syam Florist Depok'

/** Judul tab dinamis. Komponen SEO lengkap (meta & Open Graph) dibuat di Tahap 3. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SUFFIX}` : `${SUFFIX} | Buket Bunga Wisuda, Sidang, dan Acara`
  }, [title])
}
