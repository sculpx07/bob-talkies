import { ChipGroup, Select } from '@/admin/components/ui'
import { SUBJECT_LABELS, words } from './labels'
import type { ChangeAction, RuleOptions, RuleSubject } from './types'

export interface ChangeValue {
  record: RuleSubject
  action: ChangeAction
  field: string
  /** empty = any change */
  to: string[]
}

/**
 * "When data changes": a record (booking, refund, enquiry, BOB Points), created or one of its
 * watched fields changed, optionally to chosen values. Everything comes from the server
 * (options.watch), so a newly watched field shows up here by itself.
 */
export function ChangePicker({ options, value, onChange }: { options: RuleOptions; value: ChangeValue; onChange: (next: ChangeValue) => void }) {
  const records = Object.keys(options.watch) as RuleSubject[]
  const fields = options.watch[value.record] ?? []
  const field = fields.find((f) => f.key === value.field)
  const pickable = field && (field.type === 'enum' || field.type === 'boolean')
  const choices = field?.type === 'boolean' ? ['true', 'false'] : field?.options ?? []

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-44">
          <Select
            aria-label="Record"
            value={value.record}
            onChange={(e) => {
              const record = e.target.value as RuleSubject
              const first = options.watch[record]?.[0]
              onChange({ record, action: first ? value.action : 'created', field: first?.key ?? '', to: [] })
            }}
            options={records.map((r) => ({ value: r, label: SUBJECT_LABELS[r] }))}
          />
        </div>
        <div className="w-48">
          <Select
            aria-label="What happens"
            value={value.action}
            onChange={(e) => onChange({ ...value, action: e.target.value as ChangeAction, field: value.field || fields[0]?.key || '', to: [] })}
            options={[
              { value: 'created', label: 'is created' },
              ...(fields.length ? [{ value: 'changed', label: 'has a field changed' }] : []),
            ]}
          />
        </div>
        {value.action === 'changed' && (
          <div className="min-w-[180px] flex-1">
            <Select aria-label="Field" value={value.field} onChange={(e) => onChange({ ...value, field: e.target.value, to: [] })} options={fields.map((f) => ({ value: f.key, label: f.label }))} />
          </div>
        )}
      </div>

      {value.action === 'changed' && pickable && (
        <div className="space-y-1.5">
          <p className="text-sm text-slate-700">
            Changed to <span className="text-slate-500">(none picked = any change)</span>
          </p>
          <ChipGroup
            label={`${field.label} values`}
            options={choices.map((o) => ({ value: o, label: field.type === 'boolean' ? (o === 'true' ? 'Yes' : 'No') : words(o) }))}
            value={value.to}
            onChange={(to) => onChange({ ...value, to })}
          />
        </div>
      )}
      {value.action === 'changed' && field && !pickable && (
        <p className="text-xs text-slate-500">Sent each time {field.label.toLowerCase()} changes to a new value.</p>
      )}
      <p className="text-xs text-slate-500">
        Sent once per record and value: a status changing to Completed sends once; a later change to another value is a new message.
      </p>
    </div>
  )
}
