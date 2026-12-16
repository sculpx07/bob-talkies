import { fitsGuests } from '@/features/booking/capacity'
import { extraGuestsFor } from '@/features/booking/capacity'
import { noTheatreFitMessage } from '@/features/catalog/theatre'
import { Fragment, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { format, getDay, parseISO } from 'date-fns'
import {
  ChevronLeft, ChevronRight, Users, Monitor, Zap, Palette, UserPlus, Cake, CalendarDays,
} from 'lucide-react'
import type { Theatre } from '@/schemas/theatre'
import { useBooking } from '../../state/booking.context'
import { useSlots } from '../../hooks/useAvailability'
import { formatINR } from '@/lib/utils/currency'
import { advanceOn, advancePercentText, advanceRuleOf } from '@/features/booking/advance'
import { formatTime } from '@/lib/utils/date'
import { cn } from '@/lib/utils/cn'
import { Skeleton } from '@/components/ui/Skeleton'
import { BookingInclusions } from '../BookingInclusions'
import { VibeSlotInfo, slotDurationText } from '../VibeSlotInfo'
import { ADD_ONS_NOTE } from '@/content/bookingInclusions'
import { useOccasion, useTheatres } from '@/features/catalog/api'
import { theatreSpec, theatreTitle } from '@/features/catalog/theatre'
import { useSiteConfig } from '@/features/site/api'
import { THEATRE_THEMES } from '@/content/theatreThemes'
import { groupByOption, guestRules, optionSummary } from '../../slotOptions'
import type { Slot } from '../../hooks/useAvailability'

const EASE = [0.22, 1, 0.36, 1] as const

const CATERING_SLUGS = new Set(['cosmos', 'vibe-hall'])

export function TheatreSlotStep() {
  const { state, dispatch } = useBooking()

  const { data: theatres = [], isLoading } = useTheatres()

  const occasion = useOccasion(state.occasion)
  const listed = theatres.filter((t) => fitsGuests(t, state.guests))
  const today = format(new Date(), 'yyyy-MM-dd')

  // No date yet — show a prominent date picker before listing theatres
  if (!state.date) {
    return (
      <div>
        <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">Choose your date</h2>
        <p className="mb-6 text-sm text-white/80">
          {occasion ? <><strong className="text-white">{occasion.emoji} {occasion.label}</strong> · </> : null}
          <strong className="text-white">{state.guests} guests</strong>
        </p>
        <div className="max-w-sm rounded-3xl border border-white/15 p-6" style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(12px)' }}>
          <div className="flex items-center gap-2 mb-4">
            <CalendarDays size={18} className="text-[#c9a84c]" />
            <span className="font-bold text-white text-sm uppercase tracking-widest">Pick a date</span>
          </div>
          <input
            type="date"
            min={today}
            className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white text-sm font-semibold focus:outline-none focus:border-[#c9a84c] focus:ring-1 focus:ring-[#c9a84c] transition-colors [color-scheme:dark]"
            onChange={(e) => { if (e.target.value) dispatch({ type: 'SET_DATE', date: e.target.value }) }}
          />
          <p className="mt-3 text-xs text-white/45">Select a date to see available theatres and slots</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="grid gap-5 sm:grid-cols-2">
        {[1, 2].map((i) => <Skeleton key={i} className="h-[520px] w-full rounded-3xl" />)}
      </div>
    )
  }

  return (
    <div>
      <h2 className="mb-1 font-display text-3xl font-bold text-white md:text-4xl">Choose your theatre</h2>
      <p className="mb-5 text-sm text-white/80">
        {occasion ? <><strong className="text-white">{occasion.emoji} {occasion.label}</strong> · </> : null}
        <strong className="text-white">{state.guests} guests</strong> · <strong className="text-white">{state.date}</strong>
      </p>

      {listed.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#ddd0f5] px-4 py-10 text-center text-sm text-[#7d4555]">
          {noTheatreFitMessage(theatres, state.guests)}
        </p>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2">
          {listed.map((t, i) => (
            <TheatreListingCard
              key={t.id}
              index={i}
              theatre={t}
              guests={state.guests}
              date={state.date!}
              selectedSlotId={state.theatreId === t.id ? state.slotId : null}
              onPickSlot={(slotId) => dispatch({ type: 'SET_THEATRE_SLOT', theatreId: t.id, theatreSlug: t.slug, slotId })}
              onContinue={() => dispatch({ type: 'GO_STEP', step: 4 })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function TheatreListingCard({
  theatre, index, guests, date, selectedSlotId, onPickSlot, onContinue,
}: {
  theatre: Theatre; index: number
  guests: number; date: string; selectedSlotId: string | null; onPickSlot: (slotId: string) => void; onContinue: () => void
}) {
  const [img, setImg] = useState(0)
  const [showIncluded, setShowIncluded] = useState(false)
  const { data: slots = [], isLoading } = useSlots(theatre.id, date)
  const { data: site } = useSiteConfig()
  const dow = getDay(parseISO(date))
  const isWeekend = dow === 0 || dow === 6
  // price for the chosen date: the picked slot's own price (custom price / slot offer), else the theatre price
  const pickedSlot = slots.find((s) => s.id === selectedSlotId)
  const price = pickedSlot?.pricePaise ?? (isWeekend ? theatre.weekendPricePaise : theatre.weekdayPricePaise)
  // the picked slot's guest rules (e.g. the Vibe Hall's 3-hour party vs 4-hour full hall), else the theatre's
  const rules = guestRules(pickedSlot, theatre)
  // the price covers rules.minGuests; each guest above, up to the max, pays the extra-guest price
  const hasExtra = rules.extraGuestPricePaise > 0 && rules.maxGuests > rules.minGuests
  const extraPaise = hasExtra ? extraGuestsFor(guests, rules.minGuests, rules.maxGuests) * rules.extraGuestPricePaise : 0
  const selected = selectedSlotId !== null
  // advance to reserve the slot: the theatre's rule (percentage or fixed amount) on theatre price + extra guests (before tax and add-ons)
  const advanceRule = advanceRuleOf(theatre.advance, site?.pricing.advancePercent)
  const reservePaise = advanceOn(advanceRule, price + extraPaise)
  const reserveShare = advancePercentText(advanceRule)
  const n = theatre.images.length
  const go = (d: number) => setImg((i) => (i + d + n) % n)

  /** One slot button: time, price (struck through with a slot offer), the slot's note. */
  const renderSlot = (slot: Slot) => {
    const booked = slot.status === 'booked' || slot.status === 'held'
    // this slot's option is not for a group this size (e.g. the 3-hour party is for 20 to 40)
    const slotMin = slot.minGuests ?? theatre.capacityMin
    const slotMax = slot.maxGuests ?? theatre.capacityMax
    const tooSmall = guests > slotMax || guests < slotMin
    const hot = slot.status === 'high_demand'
    const active = selectedSlotId === slot.id
    const onOffer = !booked && slot.originalPricePaise != null && slot.originalPricePaise > slot.pricePaise
    return (
      <button
        key={slot.id}
        type="button"
        disabled={booked || tooSmall}
        aria-pressed={active}
        title={tooSmall ? (slotMin === slotMax ? `For ${slotMax} guests` : `For ${slotMin}–${slotMax} guests`) : slot.offerLabel && !booked ? slot.offerLabel : hot && !booked ? 'Filling fast' : slot.note || undefined}
        onClick={() => onPickSlot(slot.id)}
        className={cn(
          'relative w-[5.2rem] rounded-xl border px-1 py-1.5 text-center text-[10.5px] font-semibold leading-snug transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c0125a]',
          booked && 'cursor-not-allowed border-[#eee6f1] bg-[#faf6fb] text-[#b9aac9] line-through',
          tooSmall && !booked && 'cursor-not-allowed opacity-45',
          !booked && !active && (hot ? 'border-[#f5a3c4] bg-[#fff6f9] text-[#c2255c] hover:border-[#c2255c]' : 'border-[#d9c4e3] bg-white text-[#5c1535] hover:border-[#c0125a]'),
          active && 'border-transparent bg-[linear-gradient(135deg,#8b1a3a,#d9126a)] text-white shadow-[0_6px_14px_rgba(107,35,152,0.35)]',
        )}
      >
        {formatTime(slot.start)} -<br />{formatTime(slot.end)}
        {theatre.slug === 'vibe-hall' && <span className="block text-[9px] font-medium leading-tight opacity-75">{slotDurationText(slot)}</span>}
        <span className="mt-0.5 block text-[9px] font-bold leading-tight">
          {onOffer && (
            <s className={cn('mr-0.5 opacity-50', active ? 'text-white' : 'text-[#9a6575]')}>
              {formatINR(slot.originalPricePaise!)}
            </s>
          )}
          <span className={cn(active ? 'text-white/90' : booked ? 'text-[#b9aac9]' : onOffer ? 'text-[#c2255c]' : 'text-[#9a6575]')}>
            {formatINR(slot.pricePaise)}
          </span>
        </span>
        {onOffer && (
          <span className={cn('block truncate text-[8.5px] font-bold uppercase leading-tight tracking-wide', active ? 'text-white/90' : 'text-[#c2255c]')}>
            {slot.offerLabel}
          </span>
        )}
        {slot.note && (
          <span className={cn('block truncate text-[8.5px] font-semibold leading-tight', active ? 'text-white/90' : 'text-[#7d4555]')}>{slot.note}</span>
        )}
        {hot && !active && !booked && <Zap size={10} className="absolute -right-1 -top-1 rounded-full bg-white text-[#c2255c]" />}
      </button>
    )
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 36 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: EASE }}
      className={cn(
        'flex flex-col overflow-hidden rounded-[2rem] bg-white transition-shadow',
        selected
          ? 'shadow-[0_22px_50px_rgba(192,38,211,0.3)] ring-[3px] ring-[#c0125a]'
          : 'shadow-[0_14px_34px_rgba(0,0,0,0.3)]',
      )}
    >
      {/* Photo carousel */}
      <div className="group relative aspect-[2/1] overflow-hidden bg-[#1b0b3a]">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={img}
            src={theatre.images[img]}
            alt={`${theatre.name} theatre`}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        </AnimatePresence>
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1b0b3a]/55 via-transparent to-transparent" />

        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-90 backdrop-blur transition hover:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-90 backdrop-blur transition hover:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100">
              <ChevronRight size={18} />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {theatre.images.map((_, i) => (
                <span key={i} className={cn('h-1.5 rounded-full transition-all', i === img ? 'w-5 bg-white' : 'w-1.5 bg-white/55')} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="font-display text-xl font-bold leading-tight text-[#3d0a24]">{theatreTitle(theatre)}</h3>
        {THEATRE_THEMES[theatre.slug] && (
          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wide"
            style={{ background: THEATRE_THEMES[theatre.slug].badgeBg, color: THEATRE_THEMES[theatre.slug].accent, border: `1px solid ${THEATRE_THEMES[theatre.slug].accent}50` }}>
            <span>{THEATRE_THEMES[theatre.slug].emoji}</span>
            {THEATRE_THEMES[theatre.slug].name}
          </span>
        )}

        <div className="mt-2.5">
          <p className="text-base text-[#3d0a24]">
            <strong>{formatINR(price)} for {hasExtra ? rules.minGuests : `up to ${rules.maxGuests}`} people</strong> <span className="text-sm text-[#7d4555]">(including taxes)</span>
            <span className="ml-2 rounded-full bg-[#e7f7ee] px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-emerald-700">Your date</span>
          </p>
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] leading-snug text-[#5b2535]">
          <li className="flex items-center gap-2"><Users size={15} className="shrink-0 text-[#a81a3a]" />
            {rules.minGuests > 1 ? `${rules.minGuests}–${rules.maxGuests} People` : `Max ${rules.maxGuests} People`}
            {guests > rules.maxGuests && <strong className="text-[#c2255c]"> (your group is larger)</strong>}
          </li>
          <li className="flex items-center gap-2"><Palette size={15} className="shrink-0 text-[#a81a3a]" />Decor {site ? formatINR(site.pricing.decorationPricePaise) : '…'} extra</li>
          <li className="flex items-center gap-2"><UserPlus size={15} className="shrink-0 text-[#a81a3a]" />{hasExtra ? `Extra guests: ${formatINR(rules.extraGuestPricePaise)} each above ${rules.minGuests} people, max of ${rules.maxGuests}` : 'No extra guest charge'}</li>
          <li className="flex items-center gap-2"><Monitor size={15} className="shrink-0 text-[#a81a3a]" />{theatreSpec(theatre)}</li>
          <li className="flex items-center gap-2"><Cake size={15} className="shrink-0 text-[#a81a3a]" />{ADD_ONS_NOTE}</li>
        </ul>

        {/* Catering note for Cosmos & Vibe Hall */}
        {CATERING_SLUGS.has(theatre.slug) && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#c9a84c]/40 px-3 py-2.5" style={{ background: 'rgba(201,168,76,0.07)' }}>
            <span className="mt-0.5 text-sm leading-none">🍽</span>
            <p className="text-xs leading-relaxed text-[#8b5e1a]">
              <span className="font-bold text-[#6b4010]">Catering Available</span> · Min 20 plates · Contact customer support{' '}
              <a href="tel:9888994989" className="font-semibold hover:underline">98889 94989</a> for details
            </p>
          </div>
        )}

        {/* What's included (collapsed by default; does not affect slot selection) */}
        <button
          type="button"
          onClick={() => setShowIncluded((v) => !v)}
          aria-expanded={showIncluded}
          className="mt-3 inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-[#8b1a3a] hover:underline"
        >
          What's included in my booking?
          <ChevronRight size={14} className={cn('transition-transform', showIncluded && 'rotate-90')} />
        </button>
        {showIncluded && <BookingInclusions theatre={theatre} className="mt-2" />}

        {/* Time slots */}
        <div className="mt-3.5 border-t border-[#f8dce4] pt-3.5">
          <p className="mb-2 text-sm font-bold text-[#3d0a24]">Select time slot</p>
          {isLoading ? (
            <div className="flex gap-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-24" rounded="lg" />)}</div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-[#7d4555]">No slots on this date.</p>
          ) : (
            <div className="space-y-3">
              {groupByOption(slots).map((group) => (
                <div key={group.option || 'slots'}>
                  {/* a theatre sold in options (e.g. the Vibe Hall): each option with its length, price and guests */}
                  {group.option && (
                    <p className="mb-1.5 text-xs leading-snug text-[#5b2535]">
                      <strong className="text-[#3d0a24] whitespace-nowrap">{group.option}</strong>
                      {optionSummary(group.slots, theatre).split(' · ').map((part, i) => (
                        <Fragment key={i}>
                          {/* Vibe Hall: lets the line wrap between parts, so it stays inside the card */}
                          {theatre.slug === 'vibe-hall' && <wbr />}
                          <span className="whitespace-nowrap"> · {part}</span>
                        </Fragment>
                      ))}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">{group.slots.map(renderSlot)}</div>
                </div>
              ))}
            </div>
          )}
          {theatre.slug === 'vibe-hall' && <VibeSlotInfo className="mt-3" />}
        </div>

        <div className="mt-auto">
          <AnimatePresence initial={false}>
            {selected && (
              <motion.div
                key="reserve"
                initial={{ opacity: 0, height: 0, y: 10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="mt-3.5 rounded-2xl bg-[#f3ecf8] p-3">
                  <p className="mb-3 text-center text-xs text-[#5b2535]">
                    You pay only <strong className="text-[#5c1535]">{formatINR(reservePaise)}</strong> {reserveShare && `(${reserveShare}) `}to reserve the slot
                  </p>
                  <button
                    type="button"
                    onClick={onContinue}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#5c1535,#6b1535)] px-4 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_22px_rgba(50,16,95,0.35)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    Add details, cakes, add-ons <ChevronRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  )
}
