import { z } from 'zod'

export const PackageSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: z.enum(['silver', 'gold', 'diamond', 'platinum', 'custom']),
  description: z.string(),
  inclusions: z.array(z.string()),
  includedGuests: z.number().int(),
  pricePaise: z.number().int(),
  weekendPricePaise: z.number().int(),
  theatreIds: z.array(z.string()),
  isAvailable: z.boolean(),
  badge: z.string().optional(),
  /** hours of theatre time (shown as "3 hours for 2 people") */
  durationHours: z.number().nullable().optional(),
  /** bookings of it get decoration at no charge */
  decorationIncluded: z.boolean().optional(),
  /** more people than includedGuests: up to maxGuests, each above the included charged perGuestPaise */
  overflow: z.object({ maxGuests: z.number().int(), perGuestPaise: z.number().int() }).nullable().optional(),
  /** catalogue add-ons it brings at no charge, by website add-on id */
  addons: z.array(z.object({ id: z.string(), name: z.string(), quantity: z.number().int() })).optional(),
})

export type Package = z.infer<typeof PackageSchema>
