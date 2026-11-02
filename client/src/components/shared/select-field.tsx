import * as React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export interface SelectOption {
  value: string
  label: React.ReactNode
  disabled?: boolean
}

interface SelectFieldProps {
  id?: string
  value: string | undefined
  onValueChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  className?: string
  onBlur?: () => void
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-label'?: string
}

/** Select Radix yang bisa dibungkus <Field>: id & atribut aria diteruskan ke tombol pemicu. */
export const SelectField = React.forwardRef<HTMLButtonElement, SelectFieldProps>(
  ({ value, onValueChange, options, placeholder = 'Pilih salah satu', disabled, className, onBlur, ...aria }, ref) => (
    <Select value={value ?? ''} onValueChange={onValueChange} disabled={disabled} onOpenChange={(open) => !open && onBlur?.()}>
      <SelectTrigger ref={ref} className={className} {...aria}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
)
SelectField.displayName = 'SelectField'
