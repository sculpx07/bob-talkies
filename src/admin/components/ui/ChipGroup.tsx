import { cn } from '@/admin/lib/utils/cn'

interface ChipGroupProps<T extends string | number> {
  options: Array<{ value: T; label: string }>
  value: T[]
  onChange: (value: T[]) => void
  /** label for screen readers */
  label: string
  invalid?: boolean
}

/** Row of toggle chips for picking several values (e.g. days of the week). */
export function ChipGroup<T extends string | number>({ options, value, onChange, label, invalid }: ChipGroupProps<T>) {
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', invalid && 'rounded-2xl ring-2 ring-red-200 ring-offset-2')}>
      {options.map((o) => {
        const on = value.includes(o.value)
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(o.value)}
            className={cn(
              'focus-ring h-9 min-w-[2.75rem] rounded-full px-4 text-xs font-semibold transition-all active:scale-95',
              on
                ? 'bg-[linear-gradient(120deg,#7c3aed,#4f46e5)] text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)]'
                : 'bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_6px_14px_-8px_rgba(79,70,229,0.3)] hover:text-violet-700 hover:shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_18px_-8px_rgba(79,70,229,0.5)] dark:bg-white/10 dark:text-slate-300 dark:shadow-none dark:hover:bg-white/15 dark:hover:text-white',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
