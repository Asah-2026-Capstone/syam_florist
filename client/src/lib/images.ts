// Helper URL gambar responsif. Tahap 1 memakai foto Unsplash; Tahap 3 menambahkan transformasi Cloudinary.

const UNSPLASH = 'https://images.unsplash.com/'

export function unsplash(photoId: string) {
  return `${UNSPLASH}photo-${photoId}`
}

/** URL gambar dengan lebar tertentu (rasio 4:5 bila crop = true) */
export function imageUrl(url: string, width: number, crop = true) {
  if (!url.startsWith(UNSPLASH)) return url
  const height = Math.round((width * 5) / 4)
  const params = crop ? `w=${width}&h=${height}&fit=crop` : `w=${width}`
  return `${url}?${params}&q=75&auto=format`
}

export function imageSrcSet(url: string, widths: number[] = [320, 480, 720, 960], crop = true) {
  if (!url.startsWith(UNSPLASH)) return undefined
  return widths.map((w) => `${imageUrl(url, w, crop)} ${w}w`).join(', ')
}
