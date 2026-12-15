import { useMemo } from 'react'
import { X } from 'lucide-react'
import { IconButton, QuantityStepper, Select, Skeleton } from '@/admin/components/ui'
import { useAddons } from '@/admin/features/addons/api'
import type { Addon } from '@/admin/features/addons/types'
import { formatPaise } from '@/admin/lib/utils/money'
import { cn } from '@/admin/lib/utils/cn'

export interface AddonLineValue {
  addon: string
  variant: string | null
  quantity: number
  /** the add-on has sizes (a cake): one must be picked */
  needsSize: boolean
}

const priceOf = (a: Addon, variant: string | null) =>
  variant ? a.variants.find((v) => v.id === variant)?.pricePaise ?? a.startingPricePaise : a.pricePaise ?? a.startingPricePaise

/**
 * The catalogue add-ons a package includes (cakes, effects, photography ...): picked from the
 * add-on list, grouped by category; a cake needs its size. Every booking of the package gets
 * them at no extra charge.
 */
export function PackageAddonsField({ value, onChange, errors, invalid }: {
  value: AddonLineValue[]
  onChange: (lines: AddonLineValue[]) => void
  /** per line, e.g. { 2: 'Pick a size' } */
  errors?: Record<number, string | undefined>
  invalid?: boolean
}) {
  const catalogue = useAddons({ limit: 200, sort: 'sortOrder' })
  const addons = useMemo(() => catalogue.data?.addons ?? [], [catalogue.data])
  const byId = useMemo(() => new Map(addons.map((a) => [a.id, a])), [addons])

  // the picker: each category's add-ons; ones already in the package are left out (a cake can come in another size)
  const groups = useMemo(() => {
    const taken = new Set(value.filter((l) => !l.needsSize).map((l) => l.addon))
    const map = new Map<string, Addon[]>()
    for (const a of addons) {
      if (taken.has(a.id)) continue
      const name = a.category?.name ?? 'Other'
      map.set(name, [...(map.get(name) ?? []), a])
    }
    return [...map.entries()]
  }, [addons, value])

  const add = (id: string) => {
    const a = byId.get(id)
    if (!a) return
    onChange([...value, { addon: a.id, variant: a.variants.length === 1 ? a.variants[0].id : null, quantity: 1, needsSize: a.variants.length > 0 }])
  }
  const update = (i: number, patch: Partial<AddonLineValue>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const remove = (i: number) => onChange(value.filter((_, j) => j !== i))

  if (catalogue.isLoading) return <Skeleton className="h-20" />

  return (
    <div className={cn('space-y-2', invalid && 'rounded-lg ring-2 ring-red-200 ring-offset-2')}>
      {value.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {value.map((line, i) => {
            const a = byId.get(line.addon)
            const sizeTaken = new Set(value.filter((l, j) => j !== i && l.addon === line.addon).map((l) => l.variant))
            return (
              <li key={`${line.addon}:${line.variant ?? i}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{a?.name ?? 'Add-on no longer in the catalogue'}</p>
                  <p className="text-xs text-slate-500">
                    {a ? <>{a.category?.name ?? ''}{a.category ? ' · ' : ''}worth {formatPaise((priceOf(a, line.variant) ?? 0) * line.quantity)}, included free</> : 'Remove it'}
                    {a && (!a.isAvailable || a.isOutOfStock) && <span className="ml-1 text-amber-700">· currently {a.isOutOfStock ? 'out of stock' : 'switched off'}</span>}
                  </p>
                  {errors?.[i] && <p className="text-xs text-red-600">{errors[i]}</p>}
                </div>
                {a && a.variants.length > 0 && (
                  <div className="w-36">
                    <Select
                      aria-label={`Size of ${a.name}`}
                      value={line.variant ?? ''}
                      placeholder="Pick a size"
                      invalid={Boolean(errors?.[i])}
                      onChange={(e) => update(i, { variant: e.target.value || null })}
                      options={a.variants.filter((v) => !sizeTaken.has(v.id)).map((v) => ({ value: v.id, label: v.label }))}
                    />
                  </div>
                )}
                <QuantityStepper value={line.quantity} min={1} max={20} onChange={(quantity) => update(i, { quantity })} label={a?.name ?? 'add-on'} />
                <IconButton label={`Remove ${a?.name ?? 'add-on'}`} size="sm" onClick={() => remove(i)}>
                  <X className="h-4 w-4" />
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}

      <select
        aria-label="Add an add-on from the catalogue"
        className="field h-9 w-full"
        value=""
        onChange={(e) => add(e.target.value)}
        disabled={value.length >= 20}
      >
        <option value="">{value.length >= 20 ? 'At most 20 add-ons' : '+ Add from cakes & add-ons…'}</option>
        {groups.map(([category, list]) => (
          <optgroup key={category} label={category}>
            {list.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}{a.variants.length ? ` (${a.variants.length} sizes)` : ''} · {formatPaise(a.startingPricePaise)}{!a.isAvailable ? ' · off' : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}
