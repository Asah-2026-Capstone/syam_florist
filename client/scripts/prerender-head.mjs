// Prerender <head> halaman statis setelah `vite build` (PRD Task 3.3).
// Crawler media sosial (WhatsApp, Facebook) tidak menjalankan JavaScript, jadi judul, deskripsi, dan
// Open Graph tiap halaman statis ditulis langsung ke dist/<rute>/index.html. Juga membuat robots.txt.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const pages = JSON.parse(fs.readFileSync(path.join(root, 'src/lib/seo-pages.json'), 'utf8'))
const site = (process.env.VITE_SITE_URL ?? '').replace(/\/$/, '')
// Foto asli toko di public/images/products
const OG_IMAGE = `${site}/images/products/buket-mawar-merah-wisuda-elegan.jpg`
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function headFor(route, page) {
  // index.html juga menjadi cadangan untuk semua rute SPA, jadi tidak diberi canonical/og:url
  const url = site && route !== '/' ? `${site}${route}` : null
  return [
    `<meta property="og:site_name" content="Syam Florist Depok" />`,
    `<meta property="og:locale" content="id_ID" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(url ? [`<meta property="og:url" content="${url}" />`, `<link rel="canonical" href="${url}" />`] : []),
    ...(page.noindex ? ['<meta name="robots" content="noindex, nofollow" />'] : []),
  ]
    .map((tag) => `    ${tag}`)
    .join('\n')
}

for (const [route, page] of Object.entries(pages)) {
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(page.description)}" />`)
    .replace(/\s*<\/head>/, `\n${headFor(route, page)}\n  </head>`)
  const out = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.slice(1), 'index.html')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, html)
}

const robots = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /cek-pesanan',
  'Disallow: /pesan/sukses',
  ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []),
  '',
].join('\n')
fs.writeFileSync(path.join(dist, 'robots.txt'), robots)

console.log(`prerender-head: ${Object.keys(pages).length} halaman, robots.txt${site ? ` (situs ${site})` : ' (VITE_SITE_URL kosong: canonical & sitemap dilewati)'}`)
