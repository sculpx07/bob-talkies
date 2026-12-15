/*
 * How every booking counts its guests (same rule as bob-admin constants/kids.js), on the website and
 * in admin, with or without a package: everyone aged 5 and above counts as one guest; kids under 5
 * count as one guest for every 5 of them (1-4 kids: none, 5-9: one ...). The theatre's (or the
 * package's) limits and extra-guest prices apply to the guests counted this way.
 */
export const KIDS_RULE = { UNDER_AGE: 5, PER_GUEST: 5 } as const

/** Guests counted: `guests` is everyone (people + kids), `kids` the kids under 5. */
export function countedGuests(guests: number, kids = 0): number {
  const k = Math.min(Math.max(0, kids || 0), guests)
  return guests - k + Math.floor(k / KIDS_RULE.PER_GUEST)
}

/** Guests counted for `people` aged 5+ and `kids` under 5 (the website's two counters). */
export const countedFromCounters = (people: number, kids: number) => people + Math.floor(Math.max(0, kids) / KIDS_RULE.PER_GUEST)

/** The most kids under 5 that still fit, given the people aged 5+ and the most guests allowed. */
export function maxKidsFor(people: number, maxGuests: number): number {
  const room = maxGuests - people
  return room < 0 ? 0 : room * KIDS_RULE.PER_GUEST + (KIDS_RULE.PER_GUEST - 1)
}

/** The most people aged 5+ that still fit next to `kids` under 5. */
export const maxPeopleFor = (kids: number, maxGuests: number) => Math.max(1, maxGuests - Math.floor(Math.max(0, kids) / KIDS_RULE.PER_GUEST))

/** "Every 5 kids under 5 count as 1 guest" */
export const kidsRuleText = (unit = 'guest') => `Every ${KIDS_RULE.PER_GUEST} kids under ${KIDS_RULE.UNDER_AGE} count as 1 ${unit}`

/** Does this booking count its kids by KIDS_RULE? Package bookings always have; others since `kidsUnder5` (older ones: kids 3-10, each a full guest). */
export const countsKids = (b: { package?: unknown; kidsUnder5?: boolean }) => Boolean(b.package || b.kidsUnder5)
