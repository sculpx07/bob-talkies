import { fitsGuests, guestRangeLabel } from '@/features/booking/capacity'
import { useEffect, useMemo } from 'react'
import { Clapperboard, Minus, Plus } from 'lucide-react'
import type { Package } from '@/schemas/package'
import { useBooking } from '@/features/booking/state/booking.context'
import { useSlots } from '@/features/booking/hooks/useAvailability'
import { VibeSlotInfo, slotDurationText } from '@/features/booking/components/VibeSlotInfo'
import { useOccasionOptions, useTheatres } from '@/features/catalog/api'
import { formatTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils/cn'
import { packageTheatreIds } from '../package'
import { packageExtraPeople, packageLimits } from '@/lib/packagePeople'
import { GuestCountLine } from '@/features/booking/components/GuestCountLine'
import { formatINR } from '@/lib/utils/currency'
import { countedGuests, guestCountSummary, kidsRuleText, maxKidsFor, maxPeopleFor } from '@/lib/guestCount'
import { useKidsRule } from '@/features/site/api'
import { packageMoreGuests, useMoreGuests } from '@/lib/moreGuests'
import { MoreGuestsPrompt } from '@/features/booking/moreGuests'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, the visitor's day

const SLOT_STATUS: Record<string, { label: string; free: boolean }> = {
  available: { label: 'Available', free: true },
  high_demand: { label: 'Filling fast', free: true },
  held: { label: 'On hold', free: false },
  booked: { label: 'Booked', free: false },
}

/**
 * Package booking, step 1: occasion, date, guests, then one of the package's theatres and a free
 * time. Slot prices are not shown: the package's price applies (see the package above).
 */
export function PackageWhenStep({ pkg, onDone }: { pkg: Package; onDone: () => void }) {
  const { state, dispatch } = useBooking()
  const occasions = useOccasionOptions()
  const { data: allTheatres = [] } = useTheatres()
  const theatres = useMemo(() => {
    const allowed = packageTheatreIds(pkg)
    return allTheatres.filter((t) => t.isActive && allowed.has(t.id))
  }, [allTheatres, pkg])
  const theatre = theatres.find((t) => t.id === state.theatreId) ?? null
  const { data: slots = [], isLoading: slotsLoading } = useSlots(state.theatreId, state.date)

  // people and kids (under the age in Settings): every few kids count as one person, up to the people
  // the package includes; more (each charged) only once the customer says yes (src/lib/moreGuests.ts)
  const kidsRule = useKidsRule()
  const limits = packageLimits(pkg)
  const counted = countedGuests(state.guests + state.kids, state.kids, kidsRule)
  const moreOffer = packageMoreGuests(limits)
  const more = useMoreGuests(moreOffer, limits.included, counted)
  const limit = more.limit
  const maxPeople = maxPeopleFor(state.kids, limit, kidsRule)
  const maxKids = maxKidsFor(state.guests, limit, kidsRule)
  const groups = useMemo(() => [...new Set(occasions.map((o) => o.group))], [occasions])
  const extraPeople = packageExtraPeople(state.guests, state.kids, { ...limits, max: limit }, kidsRule)
  const ready = Boolean(state.occasion && state.date && state.theatreId && state.slotId && counted <= limit)

  // a fresh booking starts at 2 people: never more than the package allows
  useEffect(() => {
    if (state.guests > maxPeople) dispatch({ type: 'SET_PEOPLE', guests: maxPeople })
    if (state.kids > maxKids) dispatch({ type: 'SET_KIDS', kids: maxKids })
  }, [state.guests, state.kids, maxPeople, maxKids, dispatch])

  const setPeople = (n: number) => dispatch({ type: 'SET_PEOPLE', guests: Math.min(Math.max(1, n), maxPeople) })
  const setKids = (n: number) => dispatch({ type: 'SET_KIDS', kids: Math.min(Math.max(0, n), maxKids) })
  const pickTheatre = (id: string, slug: string) => dispatch({ type: 'SET_THEATRE_SLOT', theatreId: id, theatreSlug: slug, slotId: '' })

  return (
    <div className="space-y-7">
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Occasion <span className="text-[#c2255c]">*</span></span>
          <select
            value={state.occasion ?? ''}
            onChange={(e) => dispatch({ type: 'SET_OCCASION', occasion: e.target.value })}
            className="h-12 w-full rounded-2xl px-4 text-[15px] outline-none"
          >
            <option value="" disabled>Choose the occasion</option>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {occasions.filter((o) => o.group === g).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Date <span className="text-[#c2255c]">*</span></span>
          <input
            type="date"
            min={today()}
            value={state.date ?? ''}
            onChange={(e) => e.target.value && dispatch({ type: 'SET_DATE', date: e.target.value })}
            className="h-12 w-full rounded-2xl px-4 text-[15px] outline-none"
          />
        </label>
      </div>

      <section aria-label="Guests" className="rounded-3xl p-4 ring-1 ring-white/15" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Counter label="People" note={`${kidsRule.underAge} years and above`} value={state.guests} min={1} max={maxPeople} onChange={setPeople} />
          <Counter label="Kids" note={`under ${kidsRule.underAge} years`} value={state.kids} min={0} max={maxKids} onChange={setKids} />
        </div>
        {/* how the group counts, live (same line as the booking Details step) */}
        <GuestCountLine className="mt-3" summary={guestCountSummary(state.guests, state.kids, limit, kidsRule, 'person')}
          extra={extraPeople ? `${extraPeople} extra ${extraPeople === 1 ? 'person' : 'people'} above ${limits.included} × ${formatINR(limits.perExtraPaise)} = ${formatINR(extraPeople * limits.perExtraPaise)}` : null} />
        <p className="mt-2 text-xs text-white/70">
          The {pkg.name} is for <strong className="text-[#F5C76A]">{limits.included} {limits.included === 1 ? 'person' : 'people'}</strong>.
          {' '}{kidsRuleText(kidsRule, 'person')}.
        </p>
        <MoreGuestsPrompt offer={moreOffer} on={more.on} ask={more.ask} onAccept={more.accept} onDecline={more.decline}
          place={`The ${pkg.name}`} unit="person" className="mt-3" />
      </section>

      <section aria-label="Theatre">
        <h3 className="mb-3 text-sm font-semibold">Theatre</h3>
        {theatres.length === 0 ? (
          <p className="rounded-2xl bg-[rgba(255,255,255,0.10)] px-4 py-6 text-center text-sm">This package is not offered in any theatre right now.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {theatres.map((t) => {
              const on = t.id === state.theatreId
              // same rule as the normal flow: its minimum up to the guests its price covers (overflow.ts)
              const tooMany = !fitsGuests(t, counted)
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  disabled={tooMany}
                  onClick={() => pickTheatre(t.id, t.slug)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition',
                    on ? 'bg-[#F5C76A]/20 ring-[#F5C76A]' : 'bg-[rgba(255,255,255,0.10)] ring-white/15 hover:ring-white/40',
                    tooMany && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[rgba(255,255,255,0.10)]">
                    {t.images[0] ? <img src={t.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Clapperboard className="m-4 h-6 w-6 opacity-60" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{t.name}</span>
                    <span className="block text-xs text-white/65">{guestRangeLabel(t)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {theatre && (
        <section aria-label="Time">
          <h3 className="mb-3 text-sm font-semibold">Time at {theatre.name}</h3>
          {!state.date ? (
            <p className="text-sm text-white/70">Pick a date to see the free times.</p>
          ) : slotsLoading ? (
            <p className="text-sm text-white/70">Loading times…</p>
          ) : slots.length === 0 ? (
            <p className="rounded-2xl bg-[rgba(255,255,255,0.10)] px-4 py-6 text-center text-sm">No times on this day. Try another date.</p>
          ) : (
            <div role="radiogroup" aria-label="Time" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {slots.map((s) => {
                const status = SLOT_STATUS[s.status] ?? { label: s.status, free: false }
                const on = s.id === state.slotId
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!status.free}
                    onClick={() => dispatch({ type: 'SET_THEATRE_SLOT', theatreId: theatre.id, theatreSlug: theatre.slug, slotId: s.id })}
                    className={cn(
                      'rounded-2xl px-3 py-2.5 text-left ring-1 transition',
                      on ? 'bg-[#F5C76A] text-[#3d0a24] ring-[#F5C76A]' : 'bg-[rgba(255,255,255,0.10)] ring-white/15 hover:ring-white/40',
                      !status.free && 'cursor-not-allowed opacity-45',
                    )}
                  >
                    <span className={cn('block text-sm font-bold', on && '!text-[#3d0a24]')}>{formatTime(s.start)} – {formatTime(s.end)}</span>
                    {theatre.slug === 'vibe-hall' && <span className={cn('block text-xs', on ? '!text-[#3d0a24]/80' : 'text-white/65')}>{slotDurationText(s)}</span>}
                    <span className={cn('block text-xs', on ? '!text-[#3d0a24]/80' : 'text-white/65')}>{s.option ? `${s.option} · ` : ''}{status.label}</span>
                  </button>
                )
              })}
            </div>
          )}
          {theatre.slug === 'vibe-hall' && <VibeSlotInfo dark className="mt-3" />}
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!ready}
          onClick={onDone}
          className="rounded-full bg-[linear-gradient(135deg,#f5d7a1,#c9933a)] px-7 py-3 text-sm font-bold !text-[#3d0a24] shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {ready ? 'Continue' : !state.occasion ? 'Choose the occasion' : !state.date ? 'Pick a date' : !state.theatreId ? 'Pick a theatre' : 'Pick a time'}
        </button>
      </div>
    </div>
  )
}

/** − n + for a count, with what it counts under the label. */
function Counter({ label, note, value, min, max, onChange }: { label: string; note: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{label} <span className="text-xs font-normal text-white/60">({note})</span></span>
      <div className="flex h-12 items-center justify-between rounded-2xl bg-[rgba(255,255,255,0.10)] px-2">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} onClick={() => onChange(value - 1)} disabled={value <= min} className="grid h-9 w-9 place-items-center rounded-full bg-[rgba(255,255,255,0.15)] disabled:opacity-40"><Minus size={16} /></button>
        <span className="text-lg font-bold" aria-live="polite">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => onChange(value + 1)} disabled={value >= max} className="grid h-9 w-9 place-items-center rounded-full bg-[rgba(255,255,255,0.15)] disabled:opacity-40"><Plus size={16} /></button>
      </div>
    </div>
  )
}
