import { z } from 'zod'

/** Paid online to confirm a booking in this theatre (bob-admin src/utils/advance.js). */
export const TheatreAdvanceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('percent'), percent: z.number() }),
  z.object({ type: z.literal('fixed'), amountPaise: z.number().int() }),
])

export type TheatreAdvance = z.infer<typeof TheatreAdvanceSchema>

export const TheatreSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  tagline: z.string(),
  description: z.string(),
  /** the weekday / weekend price covers capacityMin to capacityMax guests */
  capacityMin: z.number().int(),
  capacityMax: z.number().int(),
  screenSize: z.string(),
  resolution: z.string(),
  soundSystem: z.string(),
  seatingType: z.string(),
  facilities: z.array(z.string()),
  suitableFor: z.array(z.string()),
  startingPricePaise: z.number().int(),
  weekdayPricePaise: z.number().int(),
  weekendPricePaise: z.number().int(),
  /**
   * more guests than the max (Admin → Theatres): extraGuests more, each charged perGuestPaise.
   * Counted from each slot's max; a slot can send its own number (0 = none).
   */
  overflow: z.object({ extraGuests: z.number().int(), perGuestPaise: z.number().int() }).nullable().optional(),
  /** e.g. "3 hr package" */
  durationNote: z.string().optional(),
  advance: TheatreAdvanceSchema.optional(),
  images: z.array(z.string()),
  videoUrl: z.string().optional(),
  currentOffer: z.string().optional(),
  locationId: z.string(),
  isActive: z.boolean(),
  /** set in the admin; missing = the page makes them from the name, description and first image */
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  ogImage: z.string().optional(),
  /** Contact info managed in Admin → Theatres */
  address: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  operatingHours: z.string().optional(),
  operatingDays: z.string().optional(),
})

export type Theatre = z.infer<typeof TheatreSchema>

export const TheatreListSchema = z.array(TheatreSchema)
