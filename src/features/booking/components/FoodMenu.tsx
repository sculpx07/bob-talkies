import { useMemo, useState } from 'react'
import { Leaf, Minus, Plus } from 'lucide-react'
import type { BookedFood, FoodCategory, FoodDiet, FoodItem, FoodLine, FoodOption } from '@/schemas/food'
import { formatINR } from '@/lib/utils/currency'
import { cn } from '@/lib/utils/cn'
import { allowedQuantity, foodByOption, MAX_FOOD_QUANTITY, quantityOf, withQuantity } from '../food'

/** `glass`: on the booking steps' dark cards; `light`: on the change-booking page's cards. */
const TONES = {
  glass: {
    heading: '!text-[#F5C76A]', muted: '!text-white/70', price: '!text-[#F5C76A]',
    chip: 'bg-[rgba(255,255,255,0.10)] ring-1 ring-white/15', chipOn: 'bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] !text-[#3d0a24] [&_*]:!text-[#3d0a24]',
    card: 'bg-[rgba(255,255,255,0.10)] ring-white/10', cardOn: 'bg-[rgba(255,255,255,0.10)] ring-[#F5C76A]', divide: 'divide-white/10',
    minus: 'bg-[rgba(255,255,255,0.15)]', plus: 'bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] !text-[#3d0a24] [&_*]:!text-[#3d0a24]', out: '!text-red-300',
  },
  light: {
    heading: 'text-[#8b1a3a]', muted: 'text-[#7d4555]', price: 'text-[#8b1a3a]',
    chip: 'bg-white text-[#5c1535] ring-1 ring-[#f5d5e0]', chipOn: 'bg-[#8b1a3a] text-white',
    card: 'bg-white ring-[#f5d5e0]', cardOn: 'bg-white ring-[#8b1a3a]', divide: 'divide-[#f5d5e0]',
    minus: 'border border-[#d9b8e0] text-[#8b1a3a]', plus: 'bg-[#8b1a3a] text-white', out: 'text-[#c2255c]',
  },
} as const
type Tone = (typeof TONES)[keyof typeof TONES]

const ALL = 'all'

interface FoodMenuProps {
  menu: FoodCategory[]
  value: FoodLine[]
  onChange: (food: FoodLine[]) => void
  tone?: keyof typeof TONES
  /** food already on the booking being changed: it can stay even when it is out of stock or off the menu now */
  booked?: BookedFood[]
}

/** The food menu to order from: category and veg filters, each item with its price and quantity. */
export function FoodMenu({ menu, value, onChange, tone = 'glass', booked = [] }: FoodMenuProps) {
  const t = TONES[tone]
  const [category, setCategory] = useState(ALL)
  const [vegOnly, setVegOnly] = useState(false)

  // drinks have no mark: "Veg only" hides non-veg food, not them
  const shown = useMemo(() => menu
    .filter((c) => category === ALL || c.id === category)
    .map((c) => ({ ...c, items: vegOnly ? c.items.filter((i) => i.diet !== 'non_veg') : c.items }))
    .filter((c) => c.items.length), [menu, category, vegOnly])
  const offMenu = useMemo(() => {
    const onMenu = foodByOption(menu)
    return booked.filter((b) => !onMenu.has(b.option))
  }, [menu, booked])
  const hasNonVeg = menu.some((c) => c.items.some((i) => i.diet === 'non_veg'))

  const row = (option: FoodOption, name: string, label: string, min = 1, priceInHead = false) => {
    const had = quantityOf(booked, option.id)
    return (
      <PriceRow
        key={option.id} tone={t} label={label} name={name} pricePaise={option.pricePaise} soldOut={option.isOutOfStock}
        priceInHead={priceInHead} quantity={quantityOf(value, option.id)} min={min} max={option.isOutOfStock ? had : MAX_FOOD_QUANTITY}
        onChange={(n) => onChange(withQuantity(value, option.id, n))}
      />
    )
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Show">
        {[{ id: ALL, name: 'All' }, ...menu].map((c) => (
          <button
            key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}
            className={cn('rounded-full px-3.5 py-1.5 text-xs font-semibold transition', category === c.id ? t.chipOn : t.chip)}
          >
            {c.name}
          </button>
        ))}
        {hasNonVeg && (
          <button
            type="button" aria-pressed={vegOnly} onClick={() => setVegOnly((v) => !v)}
            className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:ml-auto', vegOnly ? 'bg-emerald-600 !text-white [&_*]:!text-white' : t.chip)}
          >
            <Leaf size={13} aria-hidden="true" /> Veg only
          </button>
        )}
      </div>

      <div className="space-y-7">
        {offMenu.length > 0 && (
          <section aria-label="On your booking">
            <h3 className={cn('mb-2.5 text-xs font-bold uppercase tracking-[0.18em]', t.heading)}>On your booking</h3>
            <div className={cn('rounded-2xl p-3.5 ring-1', t.card)}>
              {offMenu.map((b) => row({ id: b.option, label: '', pricePaise: b.unitPricePaise, isOutOfStock: true }, b.name, b.name))}
              <p className={cn('mt-1 text-xs', t.muted)}>No longer on the menu: you can keep it or take it off.</p>
            </div>
          </section>
        )}
        {shown.map((c) => (
          <section key={c.id} aria-label={c.name}>
            <h3 className={cn('text-xs font-bold uppercase tracking-[0.18em]', t.heading)}>{c.name}</h3>
            {c.note && <p className={cn('mt-0.5 text-xs', t.muted)}>{c.note}</p>}
            <ul className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {c.items.map((item) => {
                const single = item.options.length === 1
                const picked = item.options.some((o) => quantityOf(value, o.id))
                return (
                  <li key={item.id} className={cn('rounded-2xl px-3.5 py-3 ring-1 transition', single && 'flex items-center justify-between gap-3', picked ? t.cardOn : t.card)}>
                    <ItemHead item={item} tone={t} showPrice={single} />
                    <div className={single ? 'shrink-0' : cn('mt-1 divide-y', t.divide)}>
                      {item.options.map((o) => row(o, o.label ? `${item.name} (${o.label})` : item.name, o.label, item.minQuantity, single))}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        {!shown.length && <p className={cn('py-8 text-center text-sm', t.muted)}>Nothing here.</p>}
      </div>
    </div>
  )
}

/** Mark, name and what one is, with the photo when there is one; also the price of an item sold one way. */
function ItemHead({ item, tone, showPrice }: { item: FoodItem; tone: Tone; showPrice: boolean }) {
  const [only] = item.options
  const about = [item.serving, item.minQuantity > 1 && `minimum ${item.minQuantity}`].filter(Boolean).join(' · ')
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      {item.image && <img src={item.image} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-xl object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="flex items-start gap-2 text-sm font-semibold leading-5"><DietMark diet={item.diet} />{item.name}</p>
        <p className={cn('mt-0.5 text-xs', tone.muted)}>
          {showPrice && <PriceTag tone={tone} pricePaise={only.pricePaise} soldOut={only.isOutOfStock} />}
          {showPrice && about && ' · '}{about}
        </p>
        {item.description && <p className={cn('text-xs', tone.muted)}>{item.description}</p>}
      </div>
    </div>
  )
}

/** The square veg / non-veg mark used on food in India. */
function DietMark({ diet }: { diet: FoodDiet }) {
  if (diet === 'none') return null
  const veg = diet === 'veg'
  return (
    <span role="img" aria-label={veg ? 'Veg' : 'Non-veg'} className="mt-[3px] grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px]" style={{ background: '#fff', borderColor: veg ? '#15803d' : '#b91c1c' }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: veg ? '#15803d' : '#b91c1c' }} />
    </span>
  )
}

function PriceTag({ tone, pricePaise, soldOut }: { tone: Tone; pricePaise: number; soldOut: boolean }) {
  return (
    <>
      <span className={cn('text-sm font-bold tabular-nums', tone.price)}>{formatINR(pricePaise)}</span>
      {soldOut && <span className={cn('ml-2 text-xs font-semibold', tone.out)}>Out of stock</span>}
    </>
  )
}

interface PriceRowProps {
  tone: Tone
  /** the option ("Boiled"), or '' when the item is sold one way */
  label: string
  name: string
  pricePaise: number
  soldOut: boolean
  /** the price is already shown next to the item's name */
  priceInHead: boolean
  quantity: number
  min: number
  max: number
  onChange: (quantity: number) => void
}

function PriceRow({ tone, label, name, pricePaise, soldOut, priceInHead, quantity, min, max, onChange }: PriceRowProps) {
  // what is being typed; saved when leaving the field
  const [typed, setTyped] = useState<string | null>(null)
  const set = (wanted: number) => onChange(allowedQuantity(wanted, { min, max, from: quantity }))
  const saveTyped = () => { if (typed !== null) set(Number(typed)); setTyped(null) }

  return (
    <div className="flex min-h-11 items-center justify-between gap-3 py-1">
      {!priceInHead && (
        <p className="min-w-0 text-sm">
          {label && <span className="mr-2">{label}</span>}
          <PriceTag tone={tone} pricePaise={pricePaise} soldOut={soldOut} />
        </p>
      )}
      <span className="flex shrink-0 items-center gap-1">
        {quantity > 0 && (
          <>
            <button type="button" aria-label={`Fewer ${name}`} onClick={() => set(quantity - 1)} className={cn('grid h-8 w-8 place-items-center rounded-full', tone.minus)}><Minus size={14} /></button>
            <input
              aria-label={`Quantity of ${name}`} inputMode="numeric" value={typed ?? quantity}
              onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 3))}
              onBlur={saveTyped} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveTyped() } }}
              className="h-8 w-11 rounded-lg bg-transparent text-center text-sm font-bold tabular-nums outline-none"
            />
          </>
        )}
        {(quantity > 0 || max > 0) && (
          <button type="button" aria-label={`${quantity ? 'More' : 'Add'} ${name}`} disabled={quantity >= max} onClick={() => set(quantity ? quantity + 1 : min)} className={cn('grid h-8 w-8 place-items-center rounded-full disabled:opacity-40', tone.plus)}><Plus size={14} /></button>
        )}
      </span>
    </div>
  )
}
