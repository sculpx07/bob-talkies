import { Minus, Plus } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

/** − n + control. 0 reads as "not added". */
export function QuantityStepper({ value, onChange, min = 0, max = 20, disabled, label }: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  /** what is being counted, for screen readers */
  label: string
}) {
  return (
    <div className={cn('inline-flex items-center gap-1.5', disabled && 'opacity-50')}>
      <button type="button" aria-label={`Fewer ${label}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}
        className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_6px_14px_-8px_rgba(79,70,229,0.35)] transition-transform hover:scale-105 hover:text-violet-700 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 dark:bg-white/10 dark:text-slate-300 dark:shadow-none">
        <Minus className="h-4 w-4" />
      </button>
      <span className={cn('w-8 text-center text-sm tabular-nums', value > 0 ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-400')} aria-live="polite" aria-label={`${label}: ${value}`}>{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}
        className="focus-ring animate-grad-flow flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(120deg,#7c3aed,#4f46e5,#ec4899,#7c3aed)] bg-[length:250%_100%] text-white shadow-[0_0_0_4px_rgba(124,58,237,0.14)] transition-transform hover:scale-110 active:scale-95 disabled:animate-none disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 disabled:shadow-none disabled:hover:scale-100 dark:disabled:bg-white/10">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  )
}
