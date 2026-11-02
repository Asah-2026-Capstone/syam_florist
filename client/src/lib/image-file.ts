// Mengecilkan gambar unggahan di browser (lebar maksimal 1600px, WebP) lalu mengembalikannya sebagai data URL.
// Tahap 1 menyimpan hasilnya di data tiruan; Tahap 2 mengirim file asli ke server (Cloudinary).

export async function fileToOptimizedDataUrl(file: File, maxWidth = 1600, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxWidth / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas tidak tersedia')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/webp', quality)
}
