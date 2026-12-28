import type { Theatre } from '@/schemas/theatre'
import { formatINR } from '@/lib/utils/currency'
import { extraGuestsText, priceCoversText, theatreSpec } from '@/features/catalog/theatre'

/** Shown wherever a fact has not been confirmed by the business yet. */
export const CONFIRM_TEXT = 'Confirm with our team'

export interface InclusionLine {
  text: string
  /** true when the line is a placeholder for information still to be confirmed */
  pending?: boolean
}

/** Shown under each theatre in the booking flow. */
export const ADD_ONS_NOTE = 'Add Cakes and Photography in the next step'

export function getDurationLines(t: Theatre): InclusionLine[] {
  if (t.slug === 'vibe-hall') {
    return [
      { text: '3 hours package' },
      { text: '4 hours package' },
    ]
  }
  return [{ text: '3 hours' }]
}

export function getCapacityLines(t: Theatre): InclusionLine[] {
  return [
    { text: `For ${t.capacityMin}–${t.capacityMax} guests` },
    { text: priceCoversText(t) },
  ]
}

export function getScreenSoundLines(t: Theatre): InclusionLine[] {
  const spec = theatreSpec(t)
  return spec ? [{ text: spec }] : [{ text: CONFIRM_TEXT, pending: true }]
}

export function getFoodLines(): InclusionLine[] {
  return [
    { text: 'Outside food and beverages are not allowed' },
    { text: 'Snacks and drinks can be ordered while booking, charged as per the menu' },
  ]
}

export function getDecorationLines(decorationPricePaise: number | undefined): InclusionLine[] {
  return [
    decorationPricePaise !== undefined
      ? { text: `Decoration is available for ${formatINR(decorationPricePaise)}` }
      : { text: `Decoration price: ${CONFIRM_TEXT}`, pending: true },
    { text: `What the decoration includes: ${CONFIRM_TEXT}`, pending: true },
  ]
}

export function getExtraGuestLines(t: Theatre): InclusionLine[] {
  return [{ text: extraGuestsText(t) ?? `No extra guest charge up to ${t.capacityMax} guests` }]
}

/**
 * Cancellation and rescheduling details are intentionally NOT shown yet:
 * the refund policy (72 hours) and the terms page (48 / 24 hours) disagree.
 * Set this once the business confirms which policy applies and the section will appear.
 */
export const CANCELLATION_LINES: InclusionLine[] | null = null
