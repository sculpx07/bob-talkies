import { z } from 'zod'

export const BookingStatusSchema = z.enum([
  'PENDING', 'SLOT_HELD', 'PAYMENT_PENDING', 'CONFIRMED',
  'COMPLETED', 'NO_SHOW', 'CANCELLED', 'FAILED',
])
export type BookingStatus = z.infer<typeof BookingStatusSchema>

export const BookingRequestSchema = z.object({
  theatreId: z.string(),
  packageId: z.string().optional(),
  date: z.string(), // YYYY-MM-DD
  slotId: z.string(),
  occasion: z.string(),
  guests: z.number().int().min(1),
  addonIds: z.array(z.string()),
  couponCode: z.string().optional(),
  customerName: z.string().min(2),
  customerMobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  customerEmail: z.string().email().optional(),
  specialInstructions: z.string().optional(),
  consentTnC: z.boolean().refine((v) => v, 'You must accept T&C'),
  consentWhatsapp: z.boolean(),
})
export type BookingRequest = z.infer<typeof BookingRequestSchema>

export const BookingSchema = z.object({
  /** private reference used in links (never shown) */
  id: z.string(),
  /** the booking number customers and staff quote, e.g. BTNWBQXJY2 */
  bookingNumber: z.string().optional(),
  status: BookingStatusSchema,
  theatreId: z.string(),
  theatreName: z.string(),
  packageId: z.string().optional(),
  packageName: z.string().optional(),
  date: z.string(),
  slotId: z.string(),
  slotStart: z.string(),
  slotEnd: z.string(),
  occasion: z.string(),
  /** everyone attending (kids included) */
  guests: z.number().int(),
  /** of whom kids under 5: every 5 count as one guest (src/lib/guestCount.ts) */
  kidsUnder5: z.number().int().optional(),
  /** theme decoration booked */
  decoration: z.boolean().optional(),
  addonIds: z.array(z.string()),
  /** food ordered with the booking */
  food: z.array(z.object({ option: z.string(), name: z.string(), quantity: z.number().int(), unitPricePaise: z.number().int() })).optional(),
  couponCode: z.string().optional(),
  customerName: z.string(),
  customerMobile: z.string(),
  customerEmail: z.string().optional(),
  specialInstructions: z.string().optional(),
  totalPaise: z.number().int(),
  advancePaidPaise: z.number().int(),
  balancePaise: z.number().int(),
  /** the balance can be paid on the website (/my-booking/:id/pay) */
  canPayBalance: z.boolean().optional(),
  passToken: z.string().optional(),
  createdAt: z.string(),
  slotHoldExpiresAt: z.string().optional(),
  /** the customer may change the booking until editableUntil (its slot) */
  canEdit: z.boolean().optional(),
  editableUntil: z.string().optional(),
  /** and its theatre only while open; until: null = as long as the rest */
  theatreChange: z.object({ open: z.boolean(), until: z.string().nullable(), note: z.string() }).optional(),
  /** why it cannot be changed (when canEdit is false) */
  editNote: z.string().optional(),
  lastEditedAt: z.string().optional(),
})
export type Booking = z.infer<typeof BookingSchema>
