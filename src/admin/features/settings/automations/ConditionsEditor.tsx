import { Plus, Trash2 } from 'lucide-react'
import { Button, ChipGroup, IconButton, Input, Select } from '@/admin/components/ui'
import { OP_LABELS, words } from './labels'
import type { RuleCondition, RuleField, RuleOptions } from './types'

/** A starting condition for a field: its first operator and an empty value. */
function newCondition(field: RuleField, options: RuleOptions): RuleCondition {
  const op = options.ops[field.type][0]
  return { field: field.key, op, value: options.valuelessOps.includes(op) ? null : field.type === 'enum' ? [] : field.type === 'number' ? 0 : '' }
}

interface Props {
  fields: RuleField[]
  options: RuleOptions
  value: RuleCondition[]
  onChange: (next: RuleCondition[]) => void
  disabled?: boolean
}

/** "Only when …" rows: field, operator and value, all from the server's options. */
export function ConditionsEditor({ fields, options, value, onChange, disabled }: Props) {
  const set = (i: number, c: RuleCondition) => onChange(value.map((x, j) => (j === i ? c : x)))
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i))
  const add = () => fields[0] && onChange([...value, newCondition(fields[0], options)])

  return (
    <div className="space-y-2">
      {value.length === 0 && <p className="text-sm text-slate-500">No conditions: it is sent every time.</p>}
      {value.map((c, i) => {
        const field = fields.find((f) => f.key === c.field) ?? fields[0]
        const valueless = options.valuelessOps.includes(c.op)
        return (
          <div key={i} className="space-y-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[180px] flex-1">
                <Select
                  aria-label="Field"
                  value={c.field}
                  disabled={disabled}
                  onChange={(e) => {
                    const f = fields.find((x) => x.key === e.target.value)
                    if (f) set(i, newCondition(f, options))
                  }}
                  options={fields.map((f) => ({ value: f.key, label: f.label }))}
                />
              </div>
              <div className="w-40">
                <Select
                  aria-label="Operator"
                  value={c.op}
                  disabled={disabled}
                  onChange={(e) => {
                    const op = e.target.value
                    const nowValueless = options.valuelessOps.includes(op)
                    set(i, { ...c, op, value: nowValueless ? null : c.value ?? (field.type === 'number' ? 0 : '') })
                  }}
                  options={options.ops[field.type].map((op) => ({ value: op, label: OP_LABELS[op] ?? op }))}
                />
              </div>
              {!valueless && field.type === 'number' && (
                <div className="w-32">
                  <Input aria-label="Value" type="number" value={String(c.value ?? 0)} disabled={disabled} onChange={(e) => set(i, { ...c, value: Number(e.target.value) })} />
                </div>
              )}
              {!valueless && field.type === 'text' && (
                <div className="min-w-[160px] flex-1">
                  <Input aria-label="Value" value={String(c.value ?? '')} maxLength={200} disabled={disabled} onChange={(e) => set(i, { ...c, value: e.target.value })} />
                </div>
              )}
              <IconButton label="Remove condition" disabled={disabled} onClick={() => remove(i)}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
            {!valueless && field.type === 'enum' && (
              <ChipGroup
                label={`${field.label} values`}
                options={(field.options ?? []).map((o) => ({ value: o, label: words(o) }))}
                value={Array.isArray(c.value) ? c.value : []}
                onChange={(v) => !disabled && set(i, { ...c, value: v })}
                invalid={!Array.isArray(c.value) || c.value.length === 0}
              />
            )}
          </div>
        )
      })}
      {!disabled && value.length < options.limits.conditionsMax && (
        <Button size="sm" variant="secondary" leftIcon={<Plus className="h-4 w-4" />} onClick={add}>
          Add condition
        </Button>
      )}
    </div>
  )
}
