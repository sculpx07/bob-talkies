import { z } from 'zod'
import type { LandingContent } from './types'
import { lines, link, needed, words } from './schema'

/** Form rules of the landing website's texts. Limits mirror the backend (bob-admin src/constants/landingContent.js). */

const TITLE = 80
const HIGHLIGHT = 60
const EYEBROW = 40
const TEXT = 400
const CHIP = 40

const phone = words(30).refine((v) => v === '' || /^\+?[\d\s()-]{8,}$/.test(v), 'Enter a phone number, or leave it empty')
const chipLines = (max: number) => z.string()
  .refine((v) => lines(v).length <= max, `At most ${max}`)
  .refine((v) => lines(v).every((l) => l.length <= CHIP), `Keep each under ${CHIP} characters`)

const heading = { title: needed(TITLE, 'title'), titleHighlight: words(HIGHLIGHT) }

export const landingFormSchema = z.object({
  contact: z.object({
    city: needed(EYEBROW, 'city'),
    phone,
    whatsappNumber: phone.refine((v) => v === '' || /^\d{11,15}$/.test(v.replace(/\D/g, '')), 'Include the country code, e.g. 91 98765 43210'),
  }),
  hero: z.object({ eyebrow: words(EYEBROW), ...heading, subtitle: words(TEXT), video: link, poster: link }),
  enquiry: z.object({ eyebrow: words(EYEBROW), ...heading, note: words(TEXT) }),
  vibeHall: z.object({
    enabled: z.boolean(), eyebrow: words(EYEBROW), ...heading, titleEnd: words(HIGHLIGHT), text: words(TEXT),
    badge: words(CHIP), badgeNote: words(CHIP),
    /** one per line */
    specs: chipLines(6),
    video: link,
  }),
  theatres: z.object({ ...heading, subtitle: words(TEXT), buttonText: needed(40, 'button text') }),
  celebrations: z.object({ eyebrow: words(EYEBROW), ...heading, titleEnd: words(HIGHLIGHT) }),
  steps: z.object({ eyebrow: words(EYEBROW), ...heading, items: z.array(z.object({ title: needed(TITLE, 'step title'), text: words(TEXT) })).length(3) }),
  reviews: z.object({ enabled: z.boolean(), ...heading }),
  cta: z.object({
    badge: words(CHIP), ...heading, text: words(TEXT),
    /** one per line */
    points: chipLines(3),
  }),
  footer: z.object({ text: words(TEXT) }),
})

export type LandingFormValues = z.infer<typeof landingFormSchema>

export const LANDING_FORM_FIELDS = Object.keys(landingFormSchema.shape)

/** The schema drops everything that is not a form field (ids, dates). */
export const landingToForm = (c: LandingContent): LandingFormValues => ({
  ...(Object.fromEntries(LANDING_FORM_FIELDS.map((key) => [key, c[key as keyof LandingContent]])) as unknown as LandingFormValues),
  vibeHall: { ...c.vibeHall, specs: c.vibeHall.specs.join('\n') },
  cta: { ...c.cta, points: c.cta.points.join('\n') },
})

export const formToLanding = (v: LandingFormValues): LandingContentInput => ({
  ...v,
  vibeHall: { ...v.vibeHall, specs: lines(v.vibeHall.specs) },
  cta: { ...v.cta, points: lines(v.cta.points) },
})

export type LandingContentInput = Omit<LandingContent, 'updatedBy' | 'updatedAt'>
