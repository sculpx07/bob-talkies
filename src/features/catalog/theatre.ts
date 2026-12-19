import type { Theatre } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'

/*
 * How theatre facts read on the website, built from the theatre data managed in
 * Admin → Theatres (so every page says the same thing).
 */

/** "Delight Private Theatre"; a hall keeps its own name ("Vibe Hall"). */
export const theatreTitle = (t: Pick<Theatre, 'name'>) => (/\bhall$/i.test(t.name) ? t.name : `${t.name} Private Theatre`)

/** "120 inches 4K screen, 850W Dolby Atmos" */
export function theatreSpec(t: Pick<Theatre, 'screenSize' | 'resolution' | 'soundSystem'>): string {
  const screen = [t.screenSize, t.resolution].filter(Boolean).join(' ')
  return [screen && `${screen} screen`, t.soundSystem].filter(Boolean).join(', ')
}

/** "2–4 Guests"; returns '' when neither value is set so callers can conditionally hide the element. */
export const guestRangeText = (t: Pick<Theatre, 'capacityMin' | 'capacityMax'>, unit = 'Guests') =>
  t.capacityMin && t.capacityMax ? `${t.capacityMin}–${t.capacityMax}${unit ? ` ${unit}` : ''}` : ''

/** How many guests can be picked for a theatre: its minimum to its maximum (never below 1). */
export function guestLimits(t: Pick<Theatre, 'capacityMin' | 'capacityMax'>): { min: number; max: number } {
  const min = Math.max(1, t.capacityMin || 1)
  return { min, max: Math.max(min, t.capacityMax || min) }
}

/** A guest count kept inside the theatre's limits. */
export function clampGuests(t: Pick<Theatre, 'capacityMin' | 'capacityMax'>, guests: number): number {
  const { min, max } = guestLimits(t)
  return Math.min(max, Math.max(min, guests))
}

type GuestPricing = Pick<Theatre, 'capacityMin' | 'capacityMax' | 'extraGuestPricePaise'>
const guestsWord = (n: number) => `${n} ${n === 1 ? 'guest' : 'guests'}`

/** "Price covers 2 guests" (the minimum), or "Price covers up to 4 guests" when extra guests are free */
export const priceCoversText = (t: GuestPricing) =>
  t.extraGuestPricePaise > 0 && t.capacityMax > t.capacityMin ? `Price covers ${guestsWord(t.capacityMin)}` : `Price covers up to ${guestsWord(t.capacityMax)}`

/** "₹200 per extra guest, up to 4 guests" (each guest above the minimum), or null when there is no charge */
export function extraGuestsText(t: GuestPricing): string | null {
  if (!(t.extraGuestPricePaise > 0) || t.capacityMax <= t.capacityMin) return null
  return `${formatINR(t.extraGuestPricePaise)} per extra guest above ${t.capacityMin} people, up to ${guestsWord(t.capacityMax)}`
}

/** Short facts for chips and lists: screen and sound, guests the price covers, package length, then the facilities list. */
export function theatreFacts(t: Theatre): string[] {
  return [
    theatreSpec(t),
    priceCoversText(t),
    ...(t.durationNote ? [t.durationNote] : []),
    ...t.facilities,
  ].filter(Boolean)
}

/** First letter of a reviewer's name, for the round badge on review cards. */
export const reviewerInitial = (name: string) => name.trim().charAt(0).toUpperCase() || '?'

/**
 * Why no theatre fits `guests`: names the real limit instead of a generic "reduce your group".
 * Capacities come from Admin → Theatres; nothing here widens them.
 */
export function noTheatreFitMessage(theatres: Pick<Theatre, 'capacityMin' | 'capacityMax'>[], guests: number): string {
  if (theatres.length === 0) return `No theatres are available right now.`
  // theatres are listed for their min to max guests (features/booking/capacity.ts)
  const largest = Math.max(...theatres.map((t) => t.capacityMax))
  if (guests > largest) {
    return `None of our theatres hold ${guests} guests. Our largest space fits up to ${largest}. For bigger groups, please contact us and we'll help you plan.`
  }
  const smallest = Math.min(...theatres.map((t) => t.capacityMin))
  if (guests < smallest) return `Our theatres need at least ${smallest} guests. Please increase your group size.`
  return `No theatre is set up for exactly ${guests} guests. Please try a nearby group size.`
}
