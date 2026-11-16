// Helper URL gambar responsif untuk foto Unsplash (contoh) dan Cloudinary (unggahan admin & pelanggan).

const UNSPLASH = 'https://images.unsplash.com/'
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/

export function unsplash(photoId: string) {
  return `${UNSPLASH}photo-${photoId}`
}

function isResizable(url: string) {
  return url.startsWith(UNSPLASH) || CLOUDINARY.test(url)
}

/** URL gambar dengan lebar tertentu (rasio 4:5 bila crop = true) */
export function imageUrl(url: string, width: number, crop = true) {
  const height = Math.round((width * 5) / 4)
  if (url.startsWith(UNSPLASH)) {
    const params = crop ? `w=${width}&h=${height}&fit=crop` : `w=${width}`
    return `${url}?${params}&q=75&auto=format`
  }
  const match = url.match(CLOUDINARY)
  if (match) {
    // Transformasi Cloudinary: ukuran sesuai tampilan, format & kualitas otomatis (WebP/AVIF)
    const t = crop ? `c_fill,g_auto,w_${width},h_${height}` : `c_limit,w_${width}`
    return `${match[1]}${t},f_auto,q_auto/${match[2]}`
  }
  return url
}

export function imageSrcSet(url: string, widths: number[] = [320, 480, 720, 960], crop = true) {
  if (!isResizable(url)) return undefined
  return widths.map((w) => `${imageUrl(url, w, crop)} ${w}w`).join(', ')
}
