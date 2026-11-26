import type { Request, Response } from 'express'
import { env } from '../config/env'
import { cached } from '../lib/cache'
import { prisma } from '../lib/prisma'

const STATIC_PATHS = ['/', '/katalog', '/rekomendasi', '/pesan', '/pesan/custom', '/tentang', '/kontak']

const escapeXml = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`)

// GET /api/sitemap.xml — dilayani di domain frontend lewat rewrite /sitemap.xml
export async function sitemap(_req: Request, res: Response) {
  const xml = await cached('catalog:sitemap', async () => {
    const base = env.CLIENT_URL.replace(/\/$/, '')
    const products = await prisma.product.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    })
    const urls = [
      ...STATIC_PATHS.map((path) => `<url><loc>${escapeXml(base + path)}</loc></url>`),
      ...products.map(
        (p) => `<url><loc>${escapeXml(`${base}/produk/${p.slug}`)}</loc><lastmod>${p.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`,
      ),
    ]
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  })
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml)
}
