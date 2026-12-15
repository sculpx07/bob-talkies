import { useState } from 'react'
import type { PackageLimits } from '@/lib/packagePeople'

/*
 * "More guests than the maximum", asked first (website and admin). The price covers up to the
 * maximum (a theatre's or slot's maximum, or the people a package includes), and the guest count
 * stops there. Where more are
 * allowed, each charged (Admin → Theatres / Packages → "More guests than the maximum"), the
 * booker is asked when they reach the maximum; only after they say yes may the count go up to
 * the higher limit. The server prices it the same either way (bob-admin pricing.service.js).
 */

export interface MoreGuestsOffer {
  /** the usual maximum, where the counters stop until the customer says yes */
  baseMax: number
  /** the most allowed once they do */
  upTo: number
  /** paid for each guest above baseMax */
  perGuestPaise: number
}

/**
 * A theatre's offer above a maximum (the slot's, when it sets one): its number of extra guests, or
 * the slot's own number (the website and admin send it with each slot; 0 = none). null when it
 * takes no more.
 */
export function theatreMoreGuests(
  theatre: { overflow?: { extraGuests: number | null; perGuestPaise: number; enabled?: boolean } | null },
  baseMax: number,
  slot?: { extraGuests?: number | null },
): MoreGuestsOffer | null {
  const o = theatre.overflow
  if (!o || o.enabled === false) return null
  const extra = slot?.extraGuests ?? o.extraGuests ?? 0
  return extra > 0 ? { baseMax, upTo: baseMax + extra, perGuestPaise: o.perGuestPaise } : null
}

/** guests above the maximum, each charged (0 without an offer) */
export const moreGuestsCount = (offer: MoreGuestsOffer | null, guests: number) =>
  offer ? Math.max(0, Math.min(guests, offer.upTo) - offer.baseMax) : 0

/** what those guests cost */
export const moreGuestsPaise = (offer: MoreGuestsOffer | null, guests: number) => moreGuestsCount(offer, guests) * (offer?.perGuestPaise ?? 0)

/**
 * The limit the counters use, and whether the customer said yes. It starts as yes when the
 * booking already counts more than the maximum (e.g. coming back to the step).
 */
export function useMoreGuests(offer: MoreGuestsOffer | null, baseMax: number, counted: number) {
  const [accepted, setAccepted] = useState(() => Boolean(offer && counted > offer.baseMax))
  const on = Boolean(offer) && accepted
  return {
    on,
    limit: on && offer ? offer.upTo : baseMax,
    /** ask once they reach the maximum */
    ask: Boolean(offer) && !on && counted >= baseMax,
    accept: () => setAccepted(true),
    decline: () => setAccepted(false),
  }
}

/** A package's offer above the people it includes; null when it takes no more. */
export function packageMoreGuests(limits: PackageLimits): MoreGuestsOffer | null {
  return limits.max > limits.included ? { baseMax: limits.included, upTo: limits.max, perGuestPaise: limits.perExtraPaise } : null
}
