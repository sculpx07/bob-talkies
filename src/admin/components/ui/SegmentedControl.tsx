import { cn } from '@/admin/lib/utils/cn'

/** Pick one of a few options, shown as pills on a soft track (e.g. "One price" / "Sizes"). */
export function SegmentedControl<T extends string>({ options, value, onChange, label, fullWidth }: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  label: string
  /** stretch to the container, options share the width equally */
  fullWidth?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('gap-1 rounded-full bg-zinc-100/70 p-1.5 ring-1 ring-zinc-200/70 dark:bg-[#181e34] dark:ring-0', fullWidth ? 'flex w-full' : 'inline-flex')}>
      {options.map((o) => {
        const active = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'focus-ring !h-auto rounded-full !px-4 py-2 text-sm font-semibold transition-colors',
              fullWidth && 'flex-1',
              active
                ? 'bg-white text-violet-700 !shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] dark:bg-[#2a3354] dark:text-white dark:!shadow-none'
                : 'text-slate-600 !shadow-none hover:text-violet-700 dark:text-slate-300 dark:hover:text-white',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
