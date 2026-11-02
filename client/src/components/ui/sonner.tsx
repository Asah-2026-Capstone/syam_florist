import { Toaster as Sonner } from 'sonner'

// Toast hijau untuk berhasil, merah bata untuk gagal (PRD Bab 4).
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast:
            'font-body !rounded-xl !border !shadow-overlay !text-body-sm !gap-3 !p-4 !border-outline-variant !bg-surface-container-lowest !text-on-surface',
          title: '!font-bold',
          description: '!text-on-surface-variant',
          success: '!bg-success-container !border-success/30 !text-success',
          error: '!bg-error-container !border-error/30 !text-error',
          closeButton: '!border-outline-variant !bg-surface-container-lowest',
        },
      }}
    />
  )
}
