import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-body text-label-lg transition-[color,background-color,box-shadow,transform] duration-150 ease-standard active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary shadow-sm hover:bg-primary-container',
        secondary: 'bg-secondary text-on-secondary shadow-sm hover:bg-secondary-hover',
        outline: 'border border-primary/80 bg-surface-container-lowest/70 text-primary hover:bg-primary-fixed/60',
        ghost: 'text-primary hover:bg-surface-container-high',
        whatsapp: 'bg-whatsapp text-on-surface shadow-sm hover:brightness-95',
        gold: 'bg-gold-light text-primary shadow-sm hover:bg-[#EECF86]',
        'outline-light': 'border border-on-primary/40 text-on-primary hover:border-gold-light hover:bg-on-primary/10',
        danger: 'bg-error text-white shadow-sm hover:bg-error/90',
        link: 'h-auto px-0 text-secondary underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        sm: 'h-11 px-4 text-label-md md:h-9 [&_svg]:size-4',
        md: 'h-11 px-5 [&_svg]:size-5',
        lg: 'h-12 px-7 [&_svg]:size-5',
        icon: 'h-11 w-11 [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  loadingText?: string
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, loadingText = 'Memproses...', children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    if (asChild) {
      return (
        <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Comp>
      )
    }
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            {size !== 'icon' && loadingText}
          </>
        ) : (
          children
        )}
      </button>
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
