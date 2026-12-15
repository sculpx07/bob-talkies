import type { Theatre } from '@/schemas/theatre'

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

/** Short facts for chips and lists: screen and sound, guests in the base price, package length, then the facilities list. */
export function theatreFacts(t: Theatre): string[] {
  return [
    theatreSpec(t),
    `Base price includes ${t.includedGuests} guests`,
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
export function noTheatreFitMessage(theatres: Pick<Theatre, 'capacityMin' | 'includedGuests'>[], guests: number): string {
  if (theatres.length === 0) return `No theatres are available right now.`
  // theatres are listed up to the guests their price covers (overflow.ts listedUpTo)
  const largest = Math.max(...theatres.map((t) => Math.max(t.capacityMin, t.includedGuests)))
  if (guests > largest) {
    return `None of our theatres hold ${guests} guests. Our largest space fits up to ${largest}. For bigger groups, please contact us and we'll help you plan.`
  }
  const smallest = Math.min(...theatres.map((t) => t.capacityMin))
  if (guests < smallest) return `Our theatres need at least ${smallest} guests. Please increase your group size.`
  return `No theatre is set up for exactly ${guests} guests. Please try a nearby group size.`
}
