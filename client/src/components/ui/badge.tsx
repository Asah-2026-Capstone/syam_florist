import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Warna status mengikuti PRD Bab 4. Semua pasangan teks/latar sudah dicek kontrasnya (≥ 4.5:1).
const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-body text-label-md',
  {
    variants: {
      variant: {
        available: 'bg-available text-white',
        soldout: 'bg-soldout text-white',
        dp: 'bg-dp text-primary',
        lunas: 'bg-lunas-container text-lunas ring-1 ring-inset ring-lunas/15',
        warning: 'bg-warning-container text-warning',
        info: 'bg-info-container text-info',
        success: 'bg-success-container text-success',
        danger: 'bg-error-container text-error',
        neutral: 'bg-surface-container-high text-on-surface',
        outline: 'border border-outline-variant bg-surface-container-lowest text-on-surface-variant',
        accent: 'bg-secondary-fixed text-on-secondary-container',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean
}

function Badge({ className, variant, dot = false, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
