import { z } from 'zod'
import type { Celebration, CelebrationInput, InstagramReel, InstagramReelInput } from './types'

/** Form rules. Limits mirror the backend (bob-admin src/validators/content.validator.js). */

const link = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\/\S+$/i.test(v), 'Enter a web address (https://…) or a path starting with /')

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

// ---------------------------------------------------------------- celebrations

export const celebrationFormSchema = z.object({
  slug: z.string().trim().toLowerCase().min(1, 'Enter a slug').max(50).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a-z, 0-9 and hyphens, e.g. movie-premieres'),
  label: z.string().trim().min(2, 'Enter the menu label').max(40),
  emoji: z.string().trim().max(16),
  heading: z.string().trim().min(2, 'Enter the page heading').max(100),
  subheading: z.string().trim().max(200),
  description: z.string().trim().max(2000),
  heroImage: link,
  /** one feature per line */
  features: z.string().refine((v) => lines(v).length <= 12, 'At most 12 features').refine((v) => lines(v).every((l) => l.length <= 150), 'Keep each feature under 150 characters'),
  theatres: z.array(z.string()),
  faqs: z.array(z.object({
    question: z.string().trim().min(3, 'Enter the question').max(200),
    answer: z.string().trim().min(2, 'Enter the answer').max(1000),
  })).max(15, 'At most 15 questions'),
  showInMenu: z.boolean(),
  isActive: z.boolean(),
})

export type CelebrationFormValues = z.infer<typeof celebrationFormSchema>

export const CELEBRATION_FORM_FIELDS = Object.keys(celebrationFormSchema.shape)

export const celebrationToForm = (c?: Celebration): CelebrationFormValues => ({
  slug: c?.slug ?? '',
  label: c?.label ?? '',
  emoji: c?.emoji ?? '',
  heading: c?.heading ?? '',
  subheading: c?.subheading ?? '',
  description: c?.description ?? '',
  heroImage: c?.heroImage ?? '',
  features: (c?.features ?? []).join('\n'),
  theatres: c?.theatres.map((t) => t.id) ?? [],
  faqs: c?.faqs ?? [],
  showInMenu: c?.showInMenu ?? true,
  isActive: c?.isActive ?? true,
})

/** The slug is only sent when creating: it cannot change afterwards. */
export const formToCelebration = ({ slug, features, ...v }: CelebrationFormValues, isNew: boolean): Partial<CelebrationInput> => ({
  ...v,
  features: lines(features),
  ...(isNew && { slug }),
})

// ---------------------------------------------------------------- Instagram reels

export const reelFormSchema = z.object({
  title: z.string().trim().min(2, 'Enter a caption').max(60),
  image: link.refine((v) => v !== '', 'Add a cover picture'),
  url: link.refine((v) => v === '' || /instagram\.com\//i.test(v), 'Paste a link to instagram.com'),
  isActive: z.boolean(),
})

export type ReelFormValues = z.infer<typeof reelFormSchema>

export const REEL_FORM_FIELDS = Object.keys(reelFormSchema.shape)

export const reelToForm = (r?: InstagramReel): ReelFormValues => ({
  title: r?.title ?? '',
  image: r?.image ?? '',
  url: r?.url ?? '',
  isActive: r?.isActive ?? true,
})

export const formToReel = (v: ReelFormValues): InstagramReelInput => v
