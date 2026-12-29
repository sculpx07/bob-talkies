import { z } from 'zod'
import type { LandingContent } from './types'
import { lines, link, needed, words } from './schema'

/** Form rules of the landing website's texts. Limits mirror the backend (bob-admin src/constants/landingContent.js). */

const TITLE = 80
const HIGHLIGHT = 60
const EYEBROW = 40
const TEXT = 400
const CHIP = 40
const BUTTON = 40
const MESSAGE = 300
const COUNTRY_CODES = 20
export const MAX_POPUP_DELAY_SECONDS = 600

const phone = words(30).refine((v) => v === '' || /^\+?[\d\s()-]{8,}$/.test(v), 'Enter a phone number, or leave it empty')
const chipLines = (max: number) => z.string()
  .refine((v) => lines(v).length <= max, `At most ${max}`)
  .refine((v) => lines(v).every((l) => l.length <= CHIP), `Keep each under ${CHIP} characters`)

const countryCodeLines = z.string()
  .refine((v) => lines(v).length > 0, 'Enter at least one country code')
  .refine((v) => lines(v).length <= COUNTRY_CODES, `At most ${COUNTRY_CODES}`)
  .refine((v) => lines(v).every((l) => /^\+[1-9]\d{0,3}$/.test(l)), 'Write country codes like +91')
const label = needed(BUTTON, 'text')
const buttonText = needed(BUTTON, 'button text')
const menuLabel = words(BUTTON)
const message = needed(MESSAGE, 'message')

const heading = { title: needed(TITLE, 'title'), titleHighlight: words(HIGHLIGHT) }

export const landingFormSchema = z.object({
  branding: z.object({ logo: link }),
  nav: z.object({ theatres: menuLabel, celebrations: menuLabel, steps: menuLabel }),
  buttons: z.object({ whatsapp: buttonText, call: buttonText }),
  messages: z.object({
    general: message, book: message, theatre: message, allTheatres: message,
    celebration: message, vibeHall: message, vibeHallGroup: message, enquiry: message,
  }),
  contact: z.object({
    city: needed(EYEBROW, 'city'),
    phone,
    whatsappNumber: phone.refine((v) => v === '' || /^\d{11,15}$/.test(v.replace(/\D/g, '')), 'Include the country code, e.g. 91 98765 43210'),
  }),
  hero: z.object({ eyebrow: words(EYEBROW), ...heading, subtitle: words(TEXT), video: link, poster: link }),
  enquiry: z.object({ eyebrow: words(EYEBROW), ...heading, note: words(TEXT) }),
  form: z.object({
    nameLabel: label, namePlaceholder: label, phoneLabel: label, phonePlaceholder: label, emailLabel: label, emailPlaceholder: label,
    eventLabel: label, eventPlaceholder: label, otherEvent: label, dateLabel: label, buttonText,
    consentText: needed(TEXT, 'text'), successText: needed(TEXT, 'text'), failureText: needed(TEXT, 'text'),
    /** one per line */
    countryCodes: countryCodeLines,
  }),
  popup: z.object({
    enabled: z.boolean(),
    delaySeconds: z.number('Enter the seconds').int('Whole seconds only').min(0, 'Enter 0 or more').max(MAX_POPUP_DELAY_SECONDS, `At most ${MAX_POPUP_DELAY_SECONDS} seconds`),
  }),
  vibeHall: z.object({
    enabled: z.boolean(), eyebrow: words(EYEBROW), ...heading, titleEnd: words(HIGHLIGHT), text: words(TEXT),
    badge: words(CHIP), badgeNote: words(CHIP),
    /** one per line */
    specs: chipLines(6),
    groupButtonText: buttonText,
    video: link,
  }),
  theatres: z.object({ ...heading, subtitle: words(TEXT), guestsLabel: label, buttonText }),
  celebrations: z.object({ eyebrow: words(EYEBROW), ...heading, titleEnd: words(HIGHLIGHT), buttonText }),
  steps: z.object({ eyebrow: words(EYEBROW), ...heading, stepLabel: label, items: z.array(z.object({ title: needed(TITLE, 'step title'), text: words(TEXT) })).length(3) }),
  reviews: z.object({ enabled: z.boolean(), ...heading, buttonText }),
  cta: z.object({
    badge: words(CHIP), ...heading, text: words(TEXT),
    /** one per line */
    points: chipLines(3),
  }),
  footer: z.object({ text: words(TEXT), menuTitle: label, contactTitle: label, whatsappText: buttonText, copyright: needed(TITLE, 'copyright line') }),
})

export type LandingFormValues = z.infer<typeof landingFormSchema>

export const LANDING_FORM_FIELDS = Object.keys(landingFormSchema.shape)

/** The schema drops everything that is not a form field (ids, dates). */
export const landingToForm = (c: LandingContent): LandingFormValues => ({
  ...(Object.fromEntries(LANDING_FORM_FIELDS.map((key) => [key, c[key as keyof LandingContent]])) as unknown as LandingFormValues),
  form: { ...c.form, countryCodes: c.form.countryCodes.join('\n') },
  vibeHall: { ...c.vibeHall, specs: c.vibeHall.specs.join('\n') },
  cta: { ...c.cta, points: c.cta.points.join('\n') },
})

export const formToLanding = (v: LandingFormValues): LandingContentInput => ({
  ...v,
  form: { ...v.form, countryCodes: lines(v.form.countryCodes) },
  vibeHall: { ...v.vibeHall, specs: lines(v.vibeHall.specs) },
  cta: { ...v.cta, points: lines(v.cta.points) },
})

export type LandingContentInput = Omit<LandingContent, 'updatedBy' | 'updatedAt'>
