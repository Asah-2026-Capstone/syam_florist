import * as React from 'react'
import { cn } from '@/lib/utils'

export const fieldBase =
  'w-full rounded-xl border border-outline bg-surface-container-lowest px-4 text-body-md text-on-surface transition-colors duration-150 placeholder:text-on-surface-variant/70 hover:border-primary/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/30 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:bg-surface-container disabled:opacity-60 aria-[invalid=true]:border-error aria-[invalid=true]:focus-visible:ring-error/25'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Ikon Lucide di sisi kiri */
  icon?: React.ReactNode
  /** Teks awalan, misalnya "Rp" */
  prefix?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, icon, prefix, ...props }, ref) => {
  if (!icon && !prefix) {
    return <input type={type} className={cn(fieldBase, 'h-12', className)} ref={ref} {...props} />
  }
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-on-surface-variant [&_svg]:size-[18px]">
        {icon ?? <span className="text-body-md font-semibold">{prefix}</span>}
      </span>
      <input type={type} className={cn(fieldBase, 'h-12', prefix ? 'pl-12' : 'pl-11', className)} ref={ref} {...props} />
    </div>
  )
})
Input.displayName = 'Input'

export { Input }
