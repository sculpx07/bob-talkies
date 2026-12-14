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
    <div className={cn('inline-flex items-center gap-0.5 rounded-full bg-zinc-100 p-1 dark:bg-white/[0.07]', disabled && 'opacity-50')}>
      <button type="button" aria-label={`Fewer ${label}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}
        className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-white disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className={cn('w-8 text-center text-sm tabular-nums', value > 0 ? 'font-bold text-[#0f172b] dark:text-white' : 'text-slate-400')} aria-live="polite" aria-label={`${label}: ${value}`}>{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}
        className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-white transition-colors hover:bg-violet-700 disabled:bg-transparent disabled:text-slate-400 disabled:opacity-40">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
