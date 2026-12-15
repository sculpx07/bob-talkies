/*
 * The package booking flow's steps (/book/package/:id). The numbers are the booking state's
 * `step` values. They match the normal flow's numbers for the steps both share, so a shared step
 * that sends the visitor back (the payment step returns to 4, details, when the login expired)
 * lands on the right one here too.
 */
export const PACKAGE_STEP = {
  WHEN: 3,
  DETAILS: 4,
  EXTRAS: 7,
  PAY: 8,
} as const

export type PackageStep = (typeof PACKAGE_STEP)[keyof typeof PACKAGE_STEP]

export const PACKAGE_STEPS: Array<{ step: PackageStep; id: string; label: string; kicker: string; title: string }> = [
  { step: PACKAGE_STEP.WHEN, id: 'when', label: 'Date & theatre', kicker: 'Your package', title: 'Pick a date, theatre and time' },
  { step: PACKAGE_STEP.DETAILS, id: 'details', label: 'Your details', kicker: 'Just a few details', title: 'Your details' },
  { step: PACKAGE_STEP.EXTRAS, id: 'extras', label: 'Extras', kicker: 'Make it yours', title: 'What is included, and extras' },
  { step: PACKAGE_STEP.PAY, id: 'pay', label: 'Payment', kicker: 'Last step', title: 'Review and pay' },
]

/** The stepper's index for a state step (unknown steps start at the first). */
export const stageOf = (step: number) => Math.max(0, PACKAGE_STEPS.findIndex((s) => s.step === step))
