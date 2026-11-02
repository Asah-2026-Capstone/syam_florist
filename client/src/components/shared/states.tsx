import type * as React from 'react'
import { CloudOff, Flower2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { errorMessage } from '@/lib/api/errors'

interface EmptyStateProps {
  title: string
  description?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest/60 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-primary-fixed/60 text-primary [&_svg]:size-7">
        {icon ?? <Flower2 aria-hidden="true" />}
      </div>
      <h3 className="font-display text-headline-sm">{title}</h3>
      {description && <p className="max-w-md text-body-md text-on-surface-variant">{description}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  error?: unknown
  title?: string
  onRetry?: () => void
  retrying?: boolean
  action?: React.ReactNode
  className?: string
}

export function ErrorState({ error, title = 'Data belum bisa dimuat', onRetry, retrying, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-3 rounded-2xl border border-error/20 bg-error-container/50 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-error-container text-error">
        <CloudOff className="size-7" aria-hidden="true" />
      </div>
      <h3 className="font-display text-headline-sm">{title}</h3>
      <p className="max-w-md text-body-md text-on-surface-variant">{errorMessage(error)}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {onRetry && (
          <Button variant="outline" onClick={onRetry} loading={retrying} loadingText="Memuat ulang...">
            <RotateCcw aria-hidden="true" />
            Coba Lagi
          </Button>
        )}
        {action}
      </div>
    </div>
  )
}
