import type { Offer } from '@/schemas/offer'

/** What a coupon is taken off, for customers: '' (whole booking), "on the theatre price", "on add-ons", "on Cakes / Bouquets" */
export function offerScopeText(o: Pick<Offer, 'appliesTo' | 'addonCategories'>): string {
  if (o.appliesTo === 'theatre') return 'on the theatre price'
  if (o.appliesTo !== 'addons') return ''
  return o.addonCategories?.length ? `on ${o.addonCategories.map((c) => c.name).join(' / ')}` : 'on add-ons'
}
