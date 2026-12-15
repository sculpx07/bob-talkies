import { bookableMax, hasOverflow } from './overflow'
import type { Slot } from './hooks/useAvailability'
import type { Theatre } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'

/*
 * A theatre's slots can belong to options, e.g. the Vibe Hall's "3-hour party" and "4-hour full
 * hall" (Admin → Slots & calendar). Each slot carries its own guest rules; slots of different
 * options may overlap, and the backend takes overlapping slots off sale once one is booked.
 */

export interface GuestRules {
  minGuests: number
  maxGuests: number
  /** guests covered by the slot price */
  includedGuests: number
  extraGuestPricePaise: number
}

/** The slot's guest rules, or the theatre's when no slot is picked yet. */
export function guestRules(slot: Slot | undefined, theatre: Theatre): GuestRules {
  return {
    minGuests: slot?.minGuests ?? theatre.capacityMin,
    // a theatre that takes more guests than its seats goes up to its own limit (charged per head; see overflow.ts)
    maxGuests: hasOverflow(theatre) ? bookableMax(theatre) : (slot?.maxGuests ?? theatre.capacityMax),
    includedGuests: slot?.includedGuests ?? theatre.includedGuests,
    extraGuestPricePaise: slot?.extraGuestPricePaise ?? theatre.extraGuestPricePaise,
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
 *   "3 hrs · ₹7,999 for up to 20 guests · ₹300 per extra guest · 1–40 guests"
 *   "4 hrs · ₹12,999 for up to 20 guests · ₹200 per extra guest · 1–40 guests"
 */
export function optionSummary(slots: Slot[]): string {
  const [first] = slots
  if (!first) return ''
  const durations = new Set(slots.map((s) => s.durationMinutes).filter(Boolean))
  const prices = slots.map((s) => s.pricePaise)
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const price = low === high ? formatINR(low) : `${formatINR(low)}–${formatINR(high)}`
  const parts = [
    durations.size === 1 && first.durationMinutes ? hoursText(first.durationMinutes) : '',
    first.includedGuests ? `${price} for up to ${first.includedGuests} guests` : price,
    first.extraGuestPricePaise && first.maxGuests && first.maxGuests > (first.includedGuests ?? 0)
      ? `${formatINR(first.extraGuestPricePaise)} per extra guest`
      : '',
    // who can book this option (each slot's own minimum and maximum)
    first.minGuests && first.maxGuests ? `${first.minGuests}–${first.maxGuests} guests` : '',
  ]
  return parts.filter(Boolean).join(' · ')
}
