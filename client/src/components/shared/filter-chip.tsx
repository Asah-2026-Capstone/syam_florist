import * as React from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FilterChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
}

export const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ selected, className, children, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-11 shrink-0 snap-start items-center gap-1.5 rounded-full border px-4 text-label-lg transition-colors duration-200 md:h-10',
        selected
          ? 'border-primary bg-primary text-on-primary'
          : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary/60 hover:bg-surface-container-low',
        className,
      )}
      {...props}
    >
      {selected && <Check className="size-4" aria-hidden="true" />}
      {children}
    </button>
  ),
)
FilterChip.displayName = 'FilterChip'

/** Baris chip yang bisa digeser horizontal di HP */
export function ChipRow({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0', className)}
      {...props}
    >
      {children}
    </div>
  )
}
