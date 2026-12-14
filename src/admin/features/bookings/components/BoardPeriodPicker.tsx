import { useState } from 'react'
import { cn } from '@/admin/lib/utils/cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DatePicker, IconButton } from '@/admin/components/ui'
import {
  dayPeriod, PERIOD_PRESETS, periodLabel, presetOf, rangeProblem, shiftPeriod, type BoardPeriod, type PresetValue,
} from '../boardPeriod'

const OPTIONS: { value: PresetValue; label: string }[] = [
  ...PERIOD_PRESETS.map(({ value, label }) => ({ value, label })),
  { value: 'custom', label: 'Custom range' },
]

const STEP_NAME = { day: 'day', week: 'week', month: 'month', custom: 'range' } as const

/** Today / This week / This month / Last month / Custom range, with previous / next arrows. */
export function BoardPeriodPicker({ value, onChange }: { value: BoardPeriod; onChange: (p: BoardPeriod) => void }) {
  // a custom range is applied only once it is valid; until then the typed dates live here
  const [draft, setDraft] = useState<{ from: string; to: string } | null>(null)
  const custom = draft ?? (value.kind === 'custom' ? value : null)
  const problem = draft ? rangeProblem(draft.from, draft.to) : null

  const pick = (preset: PresetValue) => {
    if (preset === 'custom') {
      setDraft({ from: value.from, to: value.to })
      onChange({ kind: 'custom', from: value.from, to: value.to })
      return
    }
    setDraft(null)
    onChange(PERIOD_PRESETS.find((p) => p.value === preset)!.period())
  }

  const editRange = (patch: Partial<{ from: string; to: string }>) => {
    const next = { ...(custom ?? value), ...patch }
    setDraft(next)
    if (!rangeProblem(next.from, next.to)) onChange({ kind: 'custom', from: next.from, to: next.to })
  }

  const step = (direction: 1 | -1) => {
    setDraft(null)
    onChange(shiftPeriod(value, direction))
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
      <div className="flex items-center gap-2">
        <IconButton label={`Previous ${STEP_NAME[value.kind]}`} variant="secondary" className="!rounded-full !border-0 !bg-zinc-100 !text-slate-600 !shadow-none hover:!bg-zinc-200 dark:!bg-[#181e34] dark:!text-slate-300 dark:hover:!bg-[#222a46]" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
        <IconButton label={`Next ${STEP_NAME[value.kind]}`} variant="secondary" className="!rounded-full !border-0 !bg-zinc-100 !text-slate-600 !shadow-none hover:!bg-zinc-200 dark:!bg-[#181e34] dark:!text-slate-300 dark:hover:!bg-[#222a46]" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></IconButton>
      </div>

      {value.kind === 'day' ? (
        <DatePicker aria-label="Board date" value={value.from} onChange={(v) => v && onChange(dayPeriod(v))} clearable={false} />
      ) : value.kind === 'custom' && custom ? (
        <div className="flex items-center gap-2">
          <DatePicker aria-label="From" value={custom.from} max={custom.to || undefined} onChange={(v) => editRange({ from: v })} invalid={Boolean(problem)} />
          <span className="text-sm text-slate-400">to</span>
          <DatePicker aria-label="To" value={custom.to} min={custom.from || undefined} onChange={(v) => editRange({ to: v })} invalid={Boolean(problem)} />
        </div>
      ) : null}

      <p className="font-display text-lg font-bold tracking-tight text-[#0f172b] dark:text-white">{periodLabel(value)}</p>
      {problem && <p role="alert" className="text-xs text-red-600">{problem}</p>}

      <div className="w-full lg:ml-auto lg:w-auto">
        <div role="radiogroup" aria-label="Period" className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-zinc-100 p-1.5 dark:bg-[#181e34]">
          {OPTIONS.map((o) => {
            const active = presetOf(value) === o.value
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pick(o.value)}
                className={cn(
                  'focus-ring shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-semibold transition-all',
                  active
                    ? 'bg-white text-violet-700 shadow-[0_2px_8px_-2px_rgba(20,19,24,0.15)] dark:bg-[#2a3354] dark:text-white dark:shadow-none'
                    : 'text-slate-600 hover:bg-white hover:text-violet-700 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white',
                )}
              >
                {o.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
