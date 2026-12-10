import { z } from 'zod'

export const OfferSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  description: z.string(),
  discountType: z.enum(['percent', 'flat']),
  discountValue: z.number(),
  maxDiscountPaise: z.number().int().optional(),
  /** measured on the part the code applies to (see appliesTo) */
  minOrderPaise: z.number().int().optional(),
  /** what the discount is taken off; absent = the whole booking */
  appliesTo: z.enum(['theatre', 'addons']).optional(),
  /** appliesTo addons: the add-on categories it works for (absent = every add-on) */
  addonCategories: z.array(z.object({ slug: z.string(), name: z.string() })).optional(),
  applicableTheatreIds: z.array(z.string()).optional(),
  /** occasion slugs the code works for (absent = every occasion) */
  applicableOccasions: z.array(z.string()).optional(),
  validFrom: z.string(),
  validUntil: z.string(),
  isActive: z.boolean(),
  badge: z.string().optional(),
  image: z.string().optional(),
})

export type Offer = z.infer<typeof OfferSchema>
