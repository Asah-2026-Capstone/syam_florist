import * as React from 'react'
import * as SwitchPrimitives from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  // Area sentuh 44px di sekitar sakelar 28px
  <SwitchPrimitives.Root
    ref={ref}
    className={cn(
      'peer relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 before:absolute before:-inset-2 before:content-[""] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-available data-[state=unchecked]:bg-outline',
      className,
    )}
    {...props}
  >
    <SwitchPrimitives.Thumb className="pointer-events-none block size-6 rounded-full bg-white shadow-card ring-0 transition-transform duration-200 ease-standard data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0" />
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
