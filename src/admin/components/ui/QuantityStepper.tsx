import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'

/** − n + control. 0 reads as "not added". `typed`: the number can also be typed (for large quantities). */
export function QuantityStepper({ value, onChange, min = 0, max = 20, disabled, label, typed }: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  /** what is being counted, for screen readers */
  label: string
  typed?: boolean
}) {
  const numberClass = cn('text-center text-sm tabular-nums', value > 0 ? 'font-semibold text-slate-900' : 'text-slate-400')
  return (
    <div className={cn('inline-flex shrink-0 items-center rounded-lg border border-slate-300 bg-white', disabled && 'opacity-50')}>
      <button type="button" aria-label={`Fewer ${label}`} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}
        className="focus-ring flex h-8 w-8 items-center justify-center rounded-l-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40">
        <Minus className="h-3.5 w-3.5" />
      </button>
      {typed
        ? <TypedNumber value={value} min={min} max={max} disabled={disabled} label={label} onChange={onChange} className={cn('h-8 w-10 bg-transparent focus:outline-none focus:ring-1 focus:ring-violet-500', numberClass)} />
        : <span className={cn('w-8', numberClass)} aria-live="polite" aria-label={`${label}: ${value}`}>{value}</span>}
      <button type="button" aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}
        className="focus-ring flex h-8 w-8 items-center justify-center rounded-r-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

/** Takes the number when leaving the field or pressing Enter, not on every key. */
function TypedNumber({ value, min, max, disabled, label, onChange, className }: { value: number; min: number; max: number; disabled?: boolean; label: string; onChange: (value: number) => void; className: string }) {
  const [text, setText] = useState<string | null>(null)
  const save = () => {
    if (text !== null && Number(text) !== value) onChange(Math.min(max, Math.max(min, Number(text))))
    setText(null)
  }
  return (
    <input
      aria-label={`Quantity of ${label}`} inputMode="numeric" value={text ?? value} disabled={disabled} className={className}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 3))}
      onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }}
    />
  )
}
