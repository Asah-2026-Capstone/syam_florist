import * as React from 'react'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { IMAGE_MIME_TYPES, imageFileError } from '@/lib/validation'

interface ImageUploadProps {
  id: string
  files: File[]
  onChange: (files: File[]) => void
  max: number
  /** Jumlah gambar lama yang sudah ada (form ubah produk) */
  existingCount?: number
  label?: string
  hint?: string
  multiple?: boolean
  invalid?: boolean
  describedBy?: string
}

function usePreviews(files: File[]) {
  const [urls, setUrls] = React.useState<string[]>([])
  React.useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f))
    setUrls(next)
    return () => next.forEach((u) => URL.revokeObjectURL(u))
  }, [files])
  return urls
}

export function ImageUpload({
  id,
  files,
  onChange,
  max,
  existingCount = 0,
  label = 'Pilih atau tarik gambar ke sini',
  hint = 'JPG, PNG, atau WebP. Maksimal 5 MB per file.',
  multiple = true,
  invalid,
  describedBy,
}: ImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const previews = usePreviews(files)
  const remaining = max - existingCount - files.length

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const incoming = Array.from(list)
    const accepted: File[] = []
    for (const file of incoming) {
      const err = imageFileError(file)
      if (err) {
        toast.error(`${file.name} tidak bisa dipakai`, { description: err })
        continue
      }
      accepted.push(file)
    }
    const room = multiple ? remaining : 1
    if (accepted.length > room) {
      toast.error(`Maksimal ${max} gambar`, { description: `Hanya ${Math.max(room, 0)} gambar pertama yang ditambahkan.` })
    }
    const kept = accepted.slice(0, Math.max(room, 0))
    if (kept.length) onChange(multiple ? [...files, ...kept] : kept)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-3">
      {(multiple ? remaining > 0 : true) && (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            addFiles(e.dataTransfer.files)
          }}
          className={cn(
            'flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors duration-150',
            dragging ? 'border-secondary bg-secondary-fixed/40' : 'border-outline-variant bg-surface-container-lowest hover:border-primary/50 hover:bg-surface-container-low',
            invalid && 'border-error',
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-primary-fixed/70 text-primary">
            <ImagePlus className="size-5" aria-hidden="true" />
          </span>
          <span className="text-label-lg text-primary">{label}</span>
          <span className="text-body-sm text-on-surface-variant">
            {hint}
            {multiple && ` Sisa ${remaining} dari ${max} gambar.`}
          </span>
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={IMAGE_MIME_TYPES.join(',')}
            multiple={multiple}
            className="sr-only"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onChange={(e) => addFiles(e.target.files)}
          />
        </label>
      )}
      {files.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Pratinjau gambar yang dipilih">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl border border-outline-variant bg-surface-container">
              {previews[i] && <img src={previews[i]} alt={`Pratinjau ${file.name}`} className="size-full object-cover" />}
              <button
                type="button"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                aria-label={`Hapus ${file.name}`}
                className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full bg-primary/80 text-on-primary transition-colors hover:bg-primary"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
              <span className="absolute inset-x-0 bottom-0 truncate bg-primary/70 px-2 py-1 text-label-md font-medium text-on-primary">
                {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
