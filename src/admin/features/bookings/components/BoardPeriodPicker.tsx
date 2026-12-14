import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton, Input, SegmentedControl } from '@/admin/components/ui'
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
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1">
        <IconButton label={`Previous ${STEP_NAME[value.kind]}`} variant="secondary" className="!rounded-full" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></IconButton>
        <IconButton label={`Next ${STEP_NAME[value.kind]}`} variant="secondary" className="!rounded-full" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></IconButton>
      </div>

      {value.kind === 'day' ? (
        <Input aria-label="Board date" type="date" value={value.from} onChange={(e) => e.target.value && onChange(dayPeriod(e.target.value))} className="w-40" />
      ) : value.kind === 'custom' && custom ? (
        <div className="flex items-center gap-2">
          <Input aria-label="From" type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => editRange({ from: e.target.value })} className="w-40" invalid={Boolean(problem)} />
          <span className="text-sm text-slate-400">to</span>
          <Input aria-label="To" type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => editRange({ to: e.target.value })} className="w-40" invalid={Boolean(problem)} />
        </div>
      ) : null}

      <p className="font-display text-lg font-bold tracking-tight text-[#0f172b] dark:text-white">{periodLabel(value)}</p>
      {problem && <p role="alert" className="text-xs text-red-600">{problem}</p>}

      <div className="w-full lg:ml-auto lg:w-auto">
        <SegmentedControl<PresetValue | ''> label="Period" value={presetOf(value)} onChange={(v) => v && pick(v)} options={OPTIONS} />
      </div>
    </div>
  )
}
