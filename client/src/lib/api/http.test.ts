// @vitest-environment node
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// Klien HTTP diuji terhadap server lokal sungguhan, bukan Axios yang dipalsukan
let server: http.Server
let request: typeof import('./http').request
let seen: { method?: string; url?: string; type?: string; body: string }

beforeAll(async () => {
  server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      seen = { method: req.method, url: req.url, type: req.headers['content-type'], body }
      const json = (status: number, data: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(data))
      }
      const path = req.url!.split('?')[0]
      if (path === '/api/gagal') return json(400, { success: false, error: { code: 'VALIDATION_ERROR', message: 'Isian salah', fields: { nama: 'Wajib' } } })
      if (path === '/api/csv') return res.end('kode,total\nBKT-1,"50000"')
      if (path === '/api/csv-gagal') return json(403, { success: false, error: { code: 'FORBIDDEN', message: 'Ditolak' } })
      if (path === '/api/html') return res.writeHead(502).end('<html>Bad Gateway</html>')
      if (path === '/api/lambat') return
      json(200, { success: true, data: { oke: true } })
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  vi.stubEnv('VITE_API_BASE_URL', `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/`)
  request = (await import('./http')).request
})
afterAll(() => {
  vi.unstubAllEnvs()
  server.closeAllConnections()
  server.close()
})

describe('klien HTTP (Axios)', () => {
  it('GET: membuka data dan membuang parameter kosong', async () => {
    expect(await request('/produk', { query: { q: 'mawar merah', page: 0, acara: '', x: undefined, y: null } })).toEqual({ oke: true })
    expect(seen.method).toBe('GET')
    expect(Object.fromEntries(new URL(seen.url!, 'http://x').searchParams)).toEqual({ q: 'mawar merah', page: '0' })
  })
  it('json → POST application/json; DELETE tetap membawa body', async () => {
    await request('/pesan', { json: { a: 1 } })
    expect(seen).toMatchObject({ method: 'POST', body: '{"a":1}' })
    expect(seen.type).toMatch(/application\/json/)
    await request('/pesan/1', { method: 'DELETE', json: { confirmCode: 'BKT' } })
    expect(seen).toMatchObject({ method: 'DELETE', body: '{"confirmCode":"BKT"}' })
  })
  it('FormData dikirim sebagai multipart', async () => {
    const form = new FormData()
    form.append('files', new File(['isi'], 'a.png', { type: 'image/png' }))
    await request('/unggah', { form })
    expect(seen.type).toMatch(/multipart\/form-data; *boundary=/)
    expect(seen.body).toContain('filename="a.png"')
  })
  it('error API membawa kode, pesan, dan kolom', async () => {
    await expect(request('/gagal')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'Isian salah', fields: { nama: 'Wajib' } })
  })
  it('raw: teks apa adanya; gagal tetap terbaca sebagai error API', async () => {
    expect(await request('/csv', { raw: true })).toBe('kode,total\nBKT-1,"50000"')
    await expect(request('/csv-gagal', { raw: true })).rejects.toMatchObject({ code: 'FORBIDDEN', message: 'Ditolak' })
  })
  it('respons bukan JSON → NETWORK_ERROR; dibatalkan → AbortError', async () => {
    await expect(request('/html')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    const controller = new AbortController()
    setTimeout(() => controller.abort(), 50)
    await expect(request('/lambat', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
  })
})
