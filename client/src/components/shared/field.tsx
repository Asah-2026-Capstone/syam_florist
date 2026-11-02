import * as React from 'react'
import { AlertCircle } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FieldProps {
  id: string
  label: React.ReactNode
  error?: string
  hint?: React.ReactNode
  optional?: boolean
  required?: boolean
  /** Penghitung karakter, misalnya "12/200" */
  counter?: string
  className?: string
  /** Elemen input, atau fungsi yang menerima atribut aksesibilitas (untuk input terkontrol seperti Select) */
  children: React.ReactElement | ((props: FieldControlProps) => React.ReactElement)
}

export interface FieldControlProps {
  id: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}

/** Label di atas, input, lalu pesan validasi merah bata di bawah (PRD Bab 4). */
export function Field({ id, label, error, hint, optional, required, counter, className, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  const controlProps: FieldControlProps = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    'aria-required': required || undefined,
  }
  const child = typeof children === 'function' ? children(controlProps) : React.cloneElement(children, controlProps)
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>
          {label}
          {required && (
            <span className="ml-0.5 text-error" aria-hidden="true">
              *
            </span>
          )}
          {optional && <span className="ml-1 font-body text-body-sm font-normal text-on-surface-variant">(opsional)</span>}
        </Label>
        {counter && (
          <span className="text-body-sm tabular-nums text-on-surface-variant" aria-live="polite">
            {counter}
          </span>
        )}
      </div>
      {child}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-body-sm font-medium text-error" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-body-sm text-on-surface-variant">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/** Ringkasan error di atas form saat lebih dari satu kolom salah */
export function FormErrorSummary({ errors }: { errors: string[] }) {
  if (errors.length < 2) return null
  return (
    <div role="alert" className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-body-sm text-error">
      <p className="font-bold">Ada {errors.length} isian yang perlu diperbaiki:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {errors.slice(0, 6).map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  )
}
