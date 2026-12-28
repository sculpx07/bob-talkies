import { useMemo } from 'react'
import { Check, ImageOff, Lock, Minus, Plus } from 'lucide-react'
import type { Package } from '@/schemas/package'
import type { Addon } from '@/schemas/addon'
import { useBooking } from '@/features/booking/state/booking.context'
import { useAddons } from '@/features/catalog/api'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatINR } from '@/lib/utils/currency'
import { cn } from '@/lib/utils/cn'
import { includedCounts } from '../package'

const CATEGORY_LABELS: Record<string, string> = {
  cake: 'Cakes', effects: 'Effects', decor: 'Decor items', flowers: 'Flowers', gifts: 'Gifts',
  photography: 'Photography (soft copies only)', videography: 'Videography', food: 'Food & beverages',
  surprise: 'Surprise', signage: 'Signage',
}

/**
 * Package booking, step 3: what the package includes (locked, no charge), then extras from the
 * catalogue, charged as usual. More of an included item is an extra too. The add-ons picked are
 * the booking's `addonIds` (a repeated id is one more), the same list the normal flow sends.
 */
export function PackageExtrasStep({ pkg, onBack, onDone, nextLabel }: { pkg: Package; onBack: () => void; onDone: () => void; nextLabel: string }) {
  const { state, dispatch } = useBooking()
  const { data: addons = [], isLoading } = useAddons(state.theatreId)
  const inPackage = useMemo(() => includedCounts(pkg), [pkg])

  // decoration is a booking setting, not an add-on
  const shown = addons.filter((a) => a.category !== 'decoration' && a.isAvailable)
  const categories = [...new Set(shown.map((a) => a.category))]
  const count = (id: string) => state.addonIds.filter((x) => x === id).length
  const extras = state.addonIds.length

  const add = (id: string) => dispatch({ type: 'SET_ADDONS', addonIds: [...state.addonIds, id] })
  const removeOne = (id: string) => {
    const i = state.addonIds.lastIndexOf(id)
    if (i >= 0) dispatch({ type: 'SET_ADDONS', addonIds: state.addonIds.filter((_, j) => j !== i) })
  }

  return (
    <div className="space-y-7">
      <section aria-label="Included in your package" className="rounded-3xl p-4 ring-1 ring-[#F5C76A]/50" style={{ background: 'rgba(201,168,76,0.12)' }}>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Lock size={14} className="text-[#F5C76A]" aria-hidden="true" /> Included in your package · no extra charge
        </h3>
        {(pkg.addons?.length ?? 0) === 0 && !pkg.decorationIncluded ? (
          <p className="text-sm text-white/70">This package has no add-ons included. Add any you like below.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {pkg.decorationIncluded && <IncludedRow name="Decoration" />}
            {(pkg.addons ?? []).map((a) => <IncludedRow key={a.id} name={a.quantity > 1 ? `${a.quantity} × ${a.name}` : a.name} />)}
          </ul>
        )}
      </section>

      <section aria-label="Extras">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">Want anything extra?</h3>
          <span className="text-xs text-white/70">{extras ? `${extras} extra item(s), charged` : 'Optional: extras are charged'}</span>
        </div>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 w-full" rounded="lg" />)}</div>
        ) : shown.length === 0 ? (
          <p className="rounded-2xl bg-[rgba(255,255,255,0.10)] px-4 py-6 text-center text-sm">No extras at this theatre.</p>
        ) : (
          <div className="space-y-6">
            {categories.map((cat) => (
              <div key={cat}>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#F5C76A]">{CATEGORY_LABELS[cat] ?? cat}</p>
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {shown.filter((a) => a.category === cat).map((a) => (
                    <ExtraRow key={a.id} addon={a} count={count(a.id)} included={inPackage.get(a.id) ?? 0} onAdd={() => add(a.id)} onRemove={() => removeOne(a.id)} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Message on the cake</span>
          <textarea rows={2} value={state.customRequest} onChange={(e) => dispatch({ type: 'SET_CUSTOM_REQUEST', text: e.target.value.slice(0, 400) })} placeholder="e.g. Happy Birthday Priya" className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Anything else?</span>
          <textarea rows={2} value={state.addonRequest} onChange={(e) => dispatch({ type: 'SET_ADDON_REQUEST', text: e.target.value.slice(0, 400) })} placeholder="Flavour wishes, photo style, surprises…" className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none" />
        </label>
      </div>

      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline-offset-4 hover:underline">← Back</button>
        <button type="button" onClick={onDone} className="rounded-full bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] px-7 py-3 text-sm font-bold !text-[#3d0a24] shadow-lg transition hover:brightness-105">
          {nextLabel}
        </button>
      </div>
    </div>
  )
}

function IncludedRow({ name }: { name: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-xl bg-[rgba(255,255,255,0.10)] px-3 py-2 text-sm">
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#F5C76A] text-[#3d0a24]"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1 truncate" title={name}>{name}</span>
      <span className="shrink-0 text-xs font-semibold text-[#F5C76A]">Included</span>
    </li>
  )
}

function ExtraRow({ addon, count, included, onAdd, onRemove }: { addon: Addon; count: number; included: number; onAdd: () => void; onRemove: () => void }) {
  const out = addon.isOutOfStock
  return (
    <li className={cn('flex items-center gap-3 rounded-2xl bg-[rgba(255,255,255,0.10)] p-3 ring-1', count ? 'ring-[#F5C76A]' : 'ring-white/10')}>
      <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[rgba(255,255,255,0.10)]">
        {addon.image ? <img src={addon.image} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ImageOff className="m-3.5 h-5 w-5 opacity-50" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold" title={addon.name}>{addon.name}</span>
        <span className="block text-xs text-white/70">
          <span className="font-semibold text-[#F5C76A]">{formatINR(addon.pricePaise)}</span>
          {included > 0 && <span className="ml-1.5 rounded-full bg-[#F5C76A]/20 px-2 py-0.5 text-[10px] font-semibold text-[#F5C76A]">{included} in your package</span>}
          {out && <span className="ml-1.5 text-red-300">Out of stock</span>}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {count > 0 && (
          <>
            <button type="button" aria-label={`Remove one ${addon.name}`} onClick={onRemove} className="grid h-8 w-8 place-items-center rounded-full bg-[rgba(255,255,255,0.15)]"><Minus size={14} /></button>
            <span className="w-5 text-center text-sm font-bold" aria-live="polite">{count}</span>
          </>
        )}
        <button type="button" aria-label={`${included ? 'Add an extra' : 'Add'} ${addon.name}`} onClick={onAdd} disabled={out || count >= 20} className="grid h-8 w-8 place-items-center rounded-full bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] !text-[#3d0a24] disabled:opacity-40"><Plus size={14} /></button>
      </span>
    </li>
  )
}
