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

/** "Price covers up to 4 guests": the weekday / weekend price is for the min to max guests */
export const priceCoversText = (t: Pick<Theatre, 'capacityMax'>) => `Price covers up to ${t.capacityMax} ${t.capacityMax === 1 ? 'guest' : 'guests'}`

/**
 * "2 extra guests: ₹200 each above the max" (Admin → Theatres → "More guests than the maximum"),
 * or null when the max is the limit. A slot may take a different number (slot.extraGuests).
 */
export function moreGuestsText(t: Pick<Theatre, 'overflow'>): string | null {
  const o = t.overflow
  if (!o || !(o.extraGuests > 0)) return null
  return `Up to ${o.extraGuests} extra ${o.extraGuests === 1 ? 'guest' : 'guests'}: ${formatINR(o.perGuestPaise)} each above the max`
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
