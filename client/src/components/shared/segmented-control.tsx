import * as React from 'react'
import { cn } from '@/lib/utils'

interface Option<T extends string> {
  value: T
  label: React.ReactNode
  icon?: React.ReactNode
  description?: string
}

interface SegmentedControlProps<T extends string> {
  value: T | undefined
  onChange: (value: T) => void
  options: Option<T>[]
  name: string
  className?: string
  'aria-label'?: string
  'aria-invalid'?: boolean
  id?: string
}

/** Pilihan eksklusif 2–3 opsi, misalnya Ambil di Toko / Diantar. Navigasi panah via role radiogroup. */
export function SegmentedControl<T extends string>({ value, onChange, options, name, className, id, ...aria }: SegmentedControlProps<T>) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    const next = (index + delta + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }
  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={aria['aria-label']}
      aria-invalid={aria['aria-invalid']}
      className={cn(
        'grid gap-1 rounded-xl bg-surface-container p-1 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-error/40',
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt, i) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            name={name}
            aria-checked={selected}
            tabIndex={selected || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-2 text-center text-label-lg transition-all duration-200 [&_svg]:size-[18px]',
              selected
                ? 'bg-surface-container-lowest text-primary shadow-card'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary',
            )}
          >
            <span className="flex items-center gap-2">
              {opt.icon}
              {opt.label}
            </span>
            {opt.description && <span className="text-body-sm font-normal text-on-surface-variant">{opt.description}</span>}
          </button>
        )
      })}
    </div>
  )
}
