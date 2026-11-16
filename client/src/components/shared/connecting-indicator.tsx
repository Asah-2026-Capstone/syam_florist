import { Loader2 } from 'lucide-react'
import { useHasSlowRequest } from '@/lib/api/connection'

/** Muncul bila ada permintaan API yang lebih dari 2,5 detik (server sedang bangun) */
export function ConnectingIndicator() {
  const slow = useHasSlowRequest()
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      {slow && (
        <p className="flex max-w-md items-start gap-3 rounded-xl bg-primary px-4 py-3 text-body-sm text-on-primary shadow-lg">
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>
            <strong className="block font-semibold">Menghubungkan ke server...</strong>
            Server sedang dinyalakan, biasanya kurang dari 1 menit. Mohon tunggu sebentar.
          </span>
        </p>
      )}
    </div>
  )
}
