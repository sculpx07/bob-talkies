import { DatePicker, FILTER_LOOK, Select } from '@/admin/components/ui'
import { TheatreSelect } from '@/admin/features/theatres/components/TheatreSelect'
import { RANGE_PRESETS, presetRange, type RangePreset } from '../utils'

export interface ReportFilterValues {
  preset: string
  from: string
  to: string
  theatre: string
}

/** Period preset, custom dates and theatre, all in one row above the charts. */
export function ReportFilters({ value, onChange, showTheatre = true }: { value: ReportFilterValues; onChange: (changes: Partial<ReportFilterValues>) => void; showTheatre?: boolean }) {
  const pickPreset = (preset: RangePreset) =>
    onChange(preset === 'custom' ? { preset } : { preset, ...presetRange(preset) })

  return (
    <div className={`flex flex-wrap items-center gap-3 ${FILTER_LOOK}`}>
      <div className="w-44">
        <Select aria-label="Period" value={value.preset} onChange={(e) => pickPreset(e.target.value as RangePreset)} options={RANGE_PRESETS} />
      </div>
      <div className="flex items-center gap-2">
        <DatePicker aria-label="From" className="!border !border-zinc-200/80 !bg-white hover:!bg-white dark:!border-white/10 dark:!bg-[#12172a]" clearable={false} value={value.from} max={value.to} onChange={(from) => from && onChange({ preset: 'custom', from })} />
        <span className="text-sm text-slate-400">to</span>
        <DatePicker aria-label="To" className="!border !border-zinc-200/80 !bg-white hover:!bg-white dark:!border-white/10 dark:!bg-[#12172a]" clearable={false} value={value.to} min={value.from} onChange={(to) => to && onChange({ preset: 'custom', to })} />
      </div>
      {showTheatre && (
        <div className="w-48">
          <TheatreSelect value={value.theatre} onChange={(theatre) => onChange({ theatre })} allLabel="All theatres" />
        </div>
      )}
    </div>
  )
}
