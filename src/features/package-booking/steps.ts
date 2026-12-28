import { BOOKING_STEP } from '@/features/booking/steps'

/*
 * The package booking flow's steps (/book/package/:id). The numbers are the normal flow's for the
 * steps both share, so a shared step that sends the visitor back (the payment step returns to
 * details when the login expired) lands on the right one here too.
 */
export const PACKAGE_STEP = {
  WHEN: BOOKING_STEP.THEATRE,
  DETAILS: BOOKING_STEP.DETAILS,
  EXTRAS: BOOKING_STEP.ADDONS,
  FOOD: BOOKING_STEP.FOOD,
  PAY: BOOKING_STEP.PAY,
} as const

export type PackageStep = (typeof PACKAGE_STEP)[keyof typeof PACKAGE_STEP]

export const PACKAGE_STEPS: Array<{ step: PackageStep; id: string; label: string; kicker: string; title: string }> = [
  { step: PACKAGE_STEP.WHEN, id: 'when', label: 'Date & theatre', kicker: 'Your package', title: 'Pick a date, theatre and time' },
  { step: PACKAGE_STEP.DETAILS, id: 'details', label: 'Your details', kicker: 'Just a few details', title: 'Your details' },
  { step: PACKAGE_STEP.EXTRAS, id: 'extras', label: 'Extras', kicker: 'Make it yours', title: 'What is included, and extras' },
  { step: PACKAGE_STEP.FOOD, id: 'food', label: 'Food', kicker: 'Something to eat', title: 'Food & drinks' },
  { step: PACKAGE_STEP.PAY, id: 'pay', label: 'Payment', kicker: 'Last step', title: 'Review and pay' },
]

