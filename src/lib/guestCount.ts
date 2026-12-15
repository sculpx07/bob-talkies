/*
 * How every booking counts its guests (same rule as bob-admin constants/kids.js), on the website and
 * in admin, with or without a package: everyone aged `underAge` and above counts as one guest; kids
 * under that age count as one guest for every full `perGuest` of them, the rest are free
 * (with 5: 1-4 kids = none, 5-9 = 1 guest, 10-14 = 2 ...). Both numbers are set in Admin → Settings → Booking
 * rules (useKidsRule() in features/site/api.ts). The theatre's (or the package's) limits and prices
 * apply to the guests counted this way.
 */

export interface KidsRule {
  /** kids younger than this are counted by the rule */
  underAge: number
  /** every this many of them count as one guest (fewer are free) */
  perGuest: number
}

/** used until the settings arrive (and the server's default) */
export const DEFAULT_KIDS_RULE: KidsRule = { underAge: 5, perGuest: 5 }

/** guests the kids count as: every full group of `perGuest` is one, the rest are free */
export const kidsAsGuests = (kids: number, rule: KidsRule) => Math.floor(Math.max(0, kids || 0) / rule.perGuest)

/** Guests counted: `guests` is everyone (people + kids), `kids` the kids under the age. */
export function countedGuests(guests: number, kids: number, rule: KidsRule): number {
  const k = Math.min(Math.max(0, kids || 0), guests)
  return guests - k + kidsAsGuests(k, rule)
}

/** Guests counted for `people` (the age and above) and `kids` under it (the website's two counters). */
export const countedFromCounters = (people: number, kids: number, rule: KidsRule) => people + kidsAsGuests(kids, rule)

/** The most kids that still fit, given the people and the most guests allowed (a part group is free). */
export function maxKidsFor(people: number, maxGuests: number, rule: KidsRule): number {
  const room = maxGuests - people
  return room < 0 ? 0 : room * rule.perGuest + (rule.perGuest - 1)
}

/** The most people that still fit next to the kids. */
export const maxPeopleFor = (kids: number, maxGuests: number, rule: KidsRule) => Math.max(1, maxGuests - kidsAsGuests(kids, rule))

/** "Every 5 kids under 5 count as 1 guest (fewer are free)" / "Each kid under 5 counts as 1 guest" */
export const kidsRuleText = (rule: KidsRule, unit = 'guest') =>
  rule.perGuest === 1
    ? `Each kid under ${rule.underAge} counts as 1 ${unit}`
    : `Every ${rule.perGuest} kids under ${rule.underAge} count as 1 ${unit} (fewer are free)`

/** Does this booking count its kids by the rule? Package bookings always have; others since `kidsUnder5` (older ones: kids 3-10, each a full guest). */
export const countsKids = (b: { package?: unknown; kidsUnder5?: boolean }) => Boolean(b.package || b.kidsUnder5)

export interface GuestCountSummary {
  /** guests (or people) counted */
  counted: number
  /** "Counts as 10 of 10 guests" */
  title: string
  /** "9 people + 5 kids under 5 (= 1 guest)" */
  detail: string
  /** set when no more kids fit: one more would start a new group */
  fullNote: string | null
}

/**
 * The live line under the People / Kids counters (website booking, package booking, admin manual
 * booking): how the group counts against `limit`. People stay as picked; kids add one per full group.
 */
export function guestCountSummary(people: number, kids: number, limit: number, rule: KidsRule, unit: 'guest' | 'person' = 'guest'): GuestCountSummary {
  const plural = (n: number) => (unit === 'person' ? (n === 1 ? 'person' : 'people') : n === 1 ? 'guest' : 'guests')
  const counted = countedFromCounters(people, kids, rule)
  const asGuests = kidsAsGuests(kids, rule)
  const kidsPart = kids > 0 ? ` + ${kids} ${kids === 1 ? 'kid' : 'kids'} under ${rule.underAge} (${asGuests ? `= ${asGuests} ${plural(asGuests)}` : 'free'})` : ''
  const full = kids > 0 && kids >= maxKidsFor(people, limit, rule)
  return {
    counted,
    title: `Counts as ${counted} of ${limit} ${unit === 'person' ? 'people' : 'guests'}`,
    detail: `${people} ${people === 1 ? 'person' : 'people'}${kidsPart}`,
    fullNote: full ? `Full: one more kid would make a new group of ${rule.perGuest}, counted as 1 more ${unit}.` : null,
  }
}
