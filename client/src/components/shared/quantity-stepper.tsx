import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
  id?: string
  className?: string
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, label, id, className }: QuantityStepperProps) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)))
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-xl border border-outline bg-surface-container-lowest p-1', className)}>
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={value <= min}
        aria-label={`Kurangi jumlah ${label}`}
        className="flex size-11 items-center justify-center rounded-lg text-primary transition-colors hover:bg-surface-container-high disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(Number(e.target.value) || min)}
        aria-label={`Jumlah ${label}`}
        className="h-11 w-14 bg-transparent text-center text-title-md tabular-nums text-primary [appearance:textfield] focus-visible:ring-0 [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={value >= max}
        aria-label={`Tambah jumlah ${label}`}
        className="flex size-11 items-center justify-center rounded-lg text-primary transition-colors hover:bg-surface-container-high disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
