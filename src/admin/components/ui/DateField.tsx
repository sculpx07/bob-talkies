import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { cn } from '@/admin/lib/utils/cn'
import { DatePicker } from './DatePicker'

/** A form date field: our calendar popover instead of the browser's, wired to react-hook-form. */
export function DateField<T extends FieldValues>({ control, name, id, invalid, min, max, disabled, onValueChange, className }: {
  control: Control<T>
  name: FieldPath<T>
  id?: string
  invalid?: boolean
  min?: string
  max?: string
  disabled?: boolean
  /** runs after the value changes (e.g. to move an end date) */
  onValueChange?: (value: string) => void
  className?: string
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <DatePicker
          id={id}
          value={field.value ?? ''}
          onChange={(v) => { field.onChange(v); onValueChange?.(v) }}
          min={min}
          max={max}
          disabled={disabled}
          invalid={invalid}
          clearable={false}
          className={cn('!h-12 !w-full !rounded-xl !border-0 !bg-zinc-50 hover:!bg-zinc-100/80 dark:!bg-[#181e34] dark:hover:!bg-[#1d2440]', className)}
        />
      )}
    />
  )
}
