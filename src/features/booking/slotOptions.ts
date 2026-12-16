import type { Slot } from './hooks/useAvailability'
import type { Theatre } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'

/*
 * A theatre's slots can belong to options, e.g. the Vibe Hall's "3-hour party" and "4-hour full
 * hall" (Admin → Slots & calendar). Each slot carries its own guest rules; slots of different
 * options may overlap, and the backend takes overlapping slots off sale once one is booked.
 */

/** who a slot is for: its price covers minGuests; each guest above, up to maxGuests, pays extraGuestPricePaise */
export interface GuestRules {
  minGuests: number
  maxGuests: number
  extraGuestPricePaise: number
}

/** The slot's guest rules, or the theatre's when no slot is picked yet. */
export function guestRules(slot: Slot | undefined, theatre: Theatre): GuestRules {
  return {
    minGuests: slot?.minGuests ?? theatre.capacityMin,
    maxGuests: slot?.maxGuests ?? theatre.capacityMax,
    extraGuestPricePaise: slot?.extraGuestPricePaise ?? theatre.extraGuestPricePaise ?? 0,
  }
}

export interface SlotGroup {
  /** '' = the theatre's usual slots */
  option: string
  slots: Slot[]
}

/** Slots grouped by option, options in the order their first slot comes (slots arrive by start time). */
export function groupByOption(slots: Slot[]): SlotGroup[] {
  const groups = new Map<string, Slot[]>()
  for (const slot of slots) {
    const option = slot.option ?? ''
    groups.set(option, [...(groups.get(option) ?? []), slot])
  }
  return [...groups].map(([option, list]) => ({ option, slots: list }))
}

/** 180 -> "3 hrs", 150 -> "2.5 hrs" */
export const hoursText = (minutes: number) => `${Number((minutes / 60).toFixed(1))} hr${minutes === 60 ? '' : 's'}`

/**
 * One line about an option, from its slots:
 *   "3 hrs · ₹7,999 for 20 guests · ₹300 per extra guest, up to 40"
 *   "4 hrs · ₹10,999–₹12,999 for up to 40 guests"
 */
export function optionSummary(slots: Slot[], theatre: Theatre): string {
  const [first] = slots
  if (!first) return ''
  const durations = new Set(slots.map((s) => s.durationMinutes).filter(Boolean))
  const prices = slots.map((s) => s.pricePaise)
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const price = low === high ? formatINR(low) : `${formatINR(low)}–${formatINR(high)}`
  const rules = guestRules(first, theatre)
  const extra = rules.extraGuestPricePaise > 0 && rules.maxGuests > rules.minGuests
  const parts = [
    durations.size === 1 && first.durationMinutes ? hoursText(first.durationMinutes) : '',
    extra ? `${price} for ${rules.minGuests} guests` : `${price} for up to ${rules.maxGuests} guests`,
    extra ? `${formatINR(rules.extraGuestPricePaise)} per extra guest, up to ${rules.maxGuests}` : '',
  ]
  return parts.filter(Boolean).join(' · ')
}
