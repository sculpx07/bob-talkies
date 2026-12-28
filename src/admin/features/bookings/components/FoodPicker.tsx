import { useMemo, useState, type ReactNode } from 'react'
import { Input, QuantityStepper, Skeleton } from '@/admin/components/ui'
import { useFoodMenu } from '@/admin/features/food/api'
import { DietMark } from '@/admin/features/food/components/DietMark'
import type { FoodItem } from '@/admin/features/food/types'
import { formatPaise } from '@/admin/lib/utils/money'
import { allowedQuantity, MAX_FOOD_QUANTITY, quantityOf, withQuantity } from '@/features/booking/food'
import type { FoodLine } from '@/schemas/food'
import type { BookingFood } from '../types'

const NONE: BookingFood[] = []

/** Mark, name and what one is. */
function ItemName({ item }: { item: FoodItem }) {
  const about = [item.serving, item.minQuantity > 1 && `minimum ${item.minQuantity}`].filter(Boolean).join(' · ')
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-900">
      <DietMark diet={item.diet} />{item.name}
      {about && <span className="text-xs font-normal text-slate-500">{about}</span>}
    </p>
  )
}

/**
 * Choose food from the menu, with quantities. `booked`: food already on the booking being changed;
 * it can stay even when it is out of stock or off the menu now.
 */
export function FoodPicker({ value, onChange, booked = NONE }: { value: FoodLine[]; onChange: (food: FoodLine[]) => void; booked?: BookingFood[] }) {
  const [search, setSearch] = useState('')
  const menu = useFoodMenu()

  /** what can be ordered, plus what is already on the booking */
  const groups = useMemo(() => {
    const text = search.trim().toLowerCase()
    const isBooked = (i: FoodItem) => i.options.some((o) => quantityOf(booked, o.id))
    return (menu.data ?? [])
      .map((c) => ({ ...c, items: c.items.filter((i) => ((c.isActive && i.isAvailable) || isBooked(i)) && (!text || i.name.toLowerCase().includes(text) || c.name.toLowerCase().includes(text))) }))
      .filter((c) => c.items.length)
  }, [menu.data, booked, search])
  const deleted = useMemo(() => {
    const known = new Set((menu.data ?? []).flatMap((c) => c.items).flatMap((i) => i.options.map((o) => o.id)))
    return booked.filter((b) => !known.has(b.option))
  }, [menu.data, booked])
  const count = value.reduce((n, l) => n + l.quantity, 0)

  if (menu.isLoading) return <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
  if (menu.error) return <p className="text-sm text-red-700">The food menu could not be loaded. <button type="button" className="font-semibold underline" onClick={() => menu.refetch()}>Try again</button></p>

  // a plain function (not a component), so rows keep focus across re-renders
  const row = ({ option, name, label, pricePaise, min = 1, note }: { option: string; name: string; label: ReactNode; pricePaise: number; min?: number; note?: string }) => {
    const quantity = quantityOf(value, option)
    // what cannot be ordered now can only stay, or go down
    const max = note ? quantityOf(booked, option) : MAX_FOOD_QUANTITY
    return (
      <div key={option} className="flex items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <div className="text-sm text-slate-800">{label}</div>
          <p className="text-xs text-slate-500">
            <span className="tabular-nums">{formatPaise(pricePaise)}</span>
            {note && <span className="ml-1.5 font-medium text-red-600">{note}</span>}
          </p>
        </div>
        <QuantityStepper typed label={name} value={quantity} max={max} disabled={!max} onChange={(n) => onChange(withQuantity(value, option, allowedQuantity(n, { min, max, from: quantity })))} />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Input type="search" aria-label="Search food" placeholder="Search food" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <span className="text-sm text-slate-500">{count ? `${count} item(s) added` : 'No food added'}</span>
      </div>
      <div className="max-h-[28rem] space-y-4 overflow-y-auto pr-1">
        {deleted.length > 0 && (
          <section>
            <h3 className="py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">On this booking</h3>
            {deleted.map((b) => row({ option: b.option, name: b.name, label: b.name, pricePaise: b.unitPricePaise, note: 'Off the menu' }))}
          </section>
        )}
        {groups.map((c) => (
          <section key={c.id}>
            <h3 className="sticky top-0 z-10 bg-white py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{c.name}</h3>
            <ul className="divide-y divide-slate-100">
              {c.items.map((i) => (
                <li key={i.id} className="py-1">
                  {i.options.length > 1 && <div className="pt-1"><ItemName item={i} /></div>}
                  {i.options.map((o) => row({
                    option: o.id, name: o.label ? `${i.name} (${o.label})` : i.name, label: i.options.length > 1 ? o.label : <ItemName item={i} />, pricePaise: o.pricePaise, min: i.minQuantity,
                    note: !c.isActive || !i.isAvailable ? 'Off the menu' : i.isOutOfStock || o.isOutOfStock ? 'Out of stock' : undefined,
                  }))}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && !deleted.length && <p className="py-6 text-center text-sm text-slate-500">{search.trim() ? 'No food matches.' : 'Nothing on the food menu yet (Admin → Food menu).'}</p>}
      </div>
    </div>
  )
}
