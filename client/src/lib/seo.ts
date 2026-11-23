// Tag SEO per halaman: judul, meta description, Open Graph, canonical, robots, dan JSON-LD (PRD Task 3.3).
// Untuk halaman statis, scripts/prerender-head.mjs menulis tag yang sama ke HTML hasil build
// agar crawler media sosial yang tidak menjalankan JavaScript tetap membaca pratinjau yang benar.
import { useEffect } from 'react'
import pages from './seo-pages.json'

export const SITE_NAME = 'Syam Florist Depok'
// Foto asli toko; path relatif diubah menjadi URL lengkap saat dipasang di meta og:image
export const DEFAULT_OG_IMAGE = '/images/products/buket-mawar-merah-wisuda-elegan.jpg'

export type StaticPage = keyof typeof pages

export interface SeoOptions {
  /** Judul tanpa akhiran nama toko */
  title?: string
  description?: string
  image?: string
  type?: 'website' | 'product'
  noindex?: boolean
  jsonLd?: Record<string, unknown>
}

export function siteUrl() {
  return (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
}

function setMeta(attr: 'name' | 'property', key: string, content: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function setCanonical(href: string | undefined) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

function setJsonLd(data: Record<string, unknown> | undefined) {
  document.getElementById('seo-jsonld')?.remove()
  if (!data) return
  const el = document.createElement('script')
  el.id = 'seo-jsonld'
  el.type = 'application/ld+json'
  el.textContent = JSON.stringify(data)
  document.head.appendChild(el)
}

export function useSeo(opts: SeoOptions) {
  const { title, description, image, type = 'website', noindex = false, jsonLd } = opts
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    const fullTitle = !title ? pages['/'].title : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
    const url = `${siteUrl()}${window.location.pathname}`
    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : undefined)
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('property', 'og:locale', 'id_ID')
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    const ogImage = image ?? DEFAULT_OG_IMAGE
    setMeta('property', 'og:image', ogImage.startsWith('/') ? `${siteUrl()}${ogImage}` : ogImage)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setCanonical(noindex ? undefined : url)
    setJsonLd(jsonLd)
    // jsonLdKey mewakili isi jsonLd agar objek baru di setiap render tidak memicu efek berulang
  }, [title, description, image, type, noindex, jsonLdKey])
}

/** SEO halaman statis dari seo-pages.json (teks yang sama dipakai saat prerender) */
export function useStaticSeo(path: StaticPage) {
  const page: { title: string; description: string; noindex?: boolean } = pages[path]
  useSeo({ title: page.title, description: page.description, noindex: page.noindex })
}

/** Komponen deklaratif untuk dipakai di JSX */
export function Seo(props: SeoOptions) {
  useSeo(props)
  return null
}
