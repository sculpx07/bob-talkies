import { z } from 'zod'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/admin/lib/seo'
import {
  type Celebration, type CelebrationInput, type OccasionKind, type ExperienceCategory, type ExperienceCategoryInput, type GalleryPhoto,
  type GalleryPhotoInput, type GalleryTab, type GalleryTabInput, type HomeContent, type InstagramReel, type MomentPhoto, type MomentPhotoInput, type InstagramReelInput, type SurpriseIdea, type SurpriseIdeaInput,
} from './types'

/** Form rules. Limits mirror the backend (bob-admin src/validators/content.validator.js). */

export const link = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === '' || v.startsWith('/') || /^https?:\/\/\S+$/i.test(v), 'Enter a web address (https://…) or a path starting with /')

export const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

// ---------------------------------------------------------------- celebrations

export const celebrationFormSchema = z.object({
  kind: z.enum(['celebration', 'entertainment']),
  slug: z.string().trim().toLowerCase().min(1, 'Enter a slug').max(50).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a-z, 0-9 and hyphens, e.g. movie-premieres'),
  label: z.string().trim().min(2, 'Enter the menu label').max(40),
  emoji: z.string().trim().max(16),
  heading: z.string().trim().min(2, 'Enter the page heading').max(100),
  subheading: z.string().trim().max(200),
  description: z.string().trim().max(2000),
  heroImage: link,
  /** one feature per line */
  features: z.string().refine((v) => lines(v).length <= 12, 'At most 12 features').refine((v) => lines(v).every((l) => l.length <= 150), 'Keep each feature under 150 characters'),
  /** names asked when booking, one label per line (each name: up to 8 characters, printed on the decoration) */
  nameFields: z.string()
    .refine((v) => lines(v).length <= 4, 'At most 4 names')
    .refine((v) => lines(v).every((l) => l.length >= 2 && l.length <= 30), 'Each label 2 to 30 characters'),
  nameRequired: z.boolean(),
  theatres: z.array(z.string()),
  faqs: z.array(z.object({
    question: z.string().trim().min(3, 'Enter the question').max(200),
    answer: z.string().trim().min(2, 'Enter the answer').max(1000),
  })).max(15, 'At most 15 questions'),
  seoTitle: z.string().trim().max(SEO_TITLE_MAX, `At most ${SEO_TITLE_MAX} characters`),
  seoDescription: z.string().trim().max(SEO_DESCRIPTION_MAX, `At most ${SEO_DESCRIPTION_MAX} characters`),
  // its card in the home page's "Every Experience" section ('' = no card)
  experienceCategory: z.string(),
  cardImage: link,
  cardText: z.string().trim().max(160),
  cardTag: z.string().trim().max(24),
  cardIcon: z.string(),
  featured: z.boolean(),
  featureImage: link,
  showInMenu: z.boolean(),
  showOnLanding: z.boolean(),
  isActive: z.boolean(),
})

export type CelebrationFormValues = z.infer<typeof celebrationFormSchema>

export const CELEBRATION_FORM_FIELDS = Object.keys(celebrationFormSchema.shape)

export const celebrationToForm = (c?: Celebration, kind: OccasionKind = 'celebration'): CelebrationFormValues => ({
  kind: c?.kind ?? kind,
  slug: c?.slug ?? '',
  label: c?.label ?? '',
  emoji: c?.emoji ?? '',
  heading: c?.heading ?? '',
  subheading: c?.subheading ?? '',
  description: c?.description ?? '',
  heroImage: c?.heroImage ?? '',
  features: (c?.features ?? []).join('\n'),
  nameFields: (c?.nameFields ?? ['Name']).join('\n'),
  nameRequired: c?.nameRequired ?? true,
  theatres: c?.theatres.map((t) => t.id) ?? [],
  faqs: c?.faqs ?? [],
  seoTitle: c?.seoTitle ?? '',
  seoDescription: c?.seoDescription ?? '',
  experienceCategory: c?.experienceCategory?.id ?? '',
  cardImage: c?.cardImage ?? '',
  cardText: c?.cardText ?? '',
  cardTag: c?.cardTag ?? '',
  cardIcon: c?.cardIcon ?? '',
  featured: c?.featured ?? false,
  featureImage: c?.featureImage ?? '',
  showInMenu: c?.showInMenu ?? true,
  showOnLanding: c?.showOnLanding ?? true,
  isActive: c?.isActive ?? true,
})

/** The slug is only sent when creating: it cannot change afterwards. */
export const formToCelebration = ({ slug, features, nameFields, experienceCategory, ...v }: CelebrationFormValues, isNew: boolean): Partial<CelebrationInput> => ({
  ...v,
  features: lines(features),
  nameFields: lines(nameFields),
  // home page cards are Entertainment items only
  experienceCategory: v.kind === 'entertainment' ? experienceCategory || null : null,
  featured: v.kind === 'entertainment' && v.featured,
  ...(isNew && { slug }),
})

// ---------------------------------------------------------------- home page: experience categories

const slugRule = z.string().trim().toLowerCase().min(1, 'Enter a slug').max(50).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a-z, 0-9 and hyphens, e.g. sports-fans')
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Pick a colour')

export const experienceCategoryFormSchema = z.object({
  slug: slugRule,
  label: z.string().trim().min(2, 'Enter the tab name').max(30),
  icon: z.string().min(1, 'Pick an icon'),
  headline: z.string().trim().min(2, 'Enter the headline').max(80),
  subheading: z.string().trim().max(200),
  image: link,
  color,
  isActive: z.boolean(),
})

export type ExperienceCategoryFormValues = z.infer<typeof experienceCategoryFormSchema>

export const EXPERIENCE_CATEGORY_FORM_FIELDS = Object.keys(experienceCategoryFormSchema.shape)

export const experienceCategoryToForm = (c?: ExperienceCategory): ExperienceCategoryFormValues => ({
  slug: c?.slug ?? '',
  label: c?.label ?? '',
  icon: c?.icon ?? 'Sparkles',
  headline: c?.headline ?? '',
  subheading: c?.subheading ?? '',
  image: c?.image ?? '',
  color: c?.color ?? '#c9a84c',
  isActive: c?.isActive ?? true,
})

export const formToExperienceCategory = ({ slug, ...v }: ExperienceCategoryFormValues, isNew: boolean): ExperienceCategoryInput => ({ ...v, ...(isNew && { slug }) })

// ---------------------------------------------------------------- home page + /personalise: surprise ideas

export const surpriseIdeaFormSchema = z.object({
  slug: slugRule,
  title: z.string().trim().min(2, 'Enter the title').max(50),
  description: z.string().trim().max(200),
  tagline: z.string().trim().max(80),
  screenLabel: z.string().trim().max(100),
  image: link.refine((v) => v !== '', 'Add a picture'),
  pageImage: link,
  video: link,
  color,
  showOnHome: z.boolean(),
  showOnPage: z.boolean(),
  isActive: z.boolean(),
}).refine((v) => v.showOnHome || v.showOnPage, { path: ['showOnHome'], message: 'Show it on the home page, the /personalise page or both' })

export type SurpriseIdeaFormValues = z.infer<typeof surpriseIdeaFormSchema>

export const SURPRISE_IDEA_FORM_FIELDS = ['slug', 'title', 'description', 'tagline', 'screenLabel', 'image', 'pageImage', 'video', 'color', 'showOnHome', 'showOnPage', 'isActive']

export const surpriseIdeaToForm = (s?: SurpriseIdea): SurpriseIdeaFormValues => ({
  slug: s?.slug ?? '',
  title: s?.title ?? '',
  description: s?.description ?? '',
  tagline: s?.tagline ?? '',
  screenLabel: s?.screenLabel ?? '',
  image: s?.image ?? '',
  pageImage: s?.pageImage ?? '',
  video: s?.video ?? '',
  color: s?.color ?? '#c9a84c',
  showOnHome: s?.showOnHome ?? true,
  showOnPage: s?.showOnPage ?? true,
  isActive: s?.isActive ?? true,
})

export const formToSurpriseIdea = ({ slug, ...v }: SurpriseIdeaFormValues, isNew: boolean): SurpriseIdeaInput => ({ ...v, ...(isNew && { slug }) })

// ---------------------------------------------------------------- home page: section headings

export const words = (max: number) => z.string().trim().max(max)
export const needed = (max: number, what: string) => z.string().trim().min(1, `Enter the ${what}`).max(max)
const neededLink = link.refine((v) => v !== '', 'Enter where it leads, e.g. /personalise')

export const homeContentFormSchema = z.object({
  experiences: z.object({
    enabled: z.boolean(),
    eyebrow: words(40),
    title: needed(80, 'title'),
    titleHighlight: words(60),
    subtitle: words(300),
    banner: z.object({
      enabled: z.boolean(),
      eyebrow: words(40),
      title: needed(80, 'banner title'),
      titleHighlight: words(60),
      text: words(300),
      link: neededLink,
    }),
  }),
  personalise: z.object({
    enabled: z.boolean(),
    eyebrow: words(40),
    title: needed(80, 'title'),
    subtitle: words(300),
    buttonText: needed(40, 'button text'),
    buttonLink: neededLink,
    ideaPrompt: words(80),
    ideaLinkText: words(40),
    ideaLink: neededLink,
  }),
  moments: z.object({
    enabled: z.boolean(),
    eyebrow: words(40),
    label: words(40),
  }),
  picker: z.object({
    enabled: z.boolean(),
    eyebrow: words(40),
    title: needed(80, 'title'),
    titleHighlight: words(60),
    titleEnd: words(60),
    subtitle: words(300),
  }),
})

export type HomeContentFormValues = z.infer<typeof homeContentFormSchema>

export const homeContentToForm = (h: HomeContent): HomeContentFormValues => ({
  experiences: {
    enabled: h.experiences.enabled,
    eyebrow: h.experiences.eyebrow,
    title: h.experiences.title,
    titleHighlight: h.experiences.titleHighlight,
    subtitle: h.experiences.subtitle,
    banner: { ...h.experiences.banner },
  },
  personalise: {
    enabled: h.personalise.enabled,
    eyebrow: h.personalise.eyebrow,
    title: h.personalise.title,
    subtitle: h.personalise.subtitle,
    buttonText: h.personalise.buttonText,
    buttonLink: h.personalise.buttonLink,
    ideaPrompt: h.personalise.ideaPrompt,
    ideaLinkText: h.personalise.ideaLinkText,
    ideaLink: h.personalise.ideaLink,
  },
  moments: { ...h.moments },
  picker: { ...h.picker },
})

// ---------------------------------------------------------------- home page: "Real Moments" photos

export const momentPhotoFormSchema = z.object({
  image: link.refine((v) => v !== '', 'Add the photo'),
  caption: z.string().trim().min(2, 'Write a short caption').max(60),
  isActive: z.boolean(),
})

export type MomentPhotoFormValues = z.infer<typeof momentPhotoFormSchema>

export const MOMENT_PHOTO_FORM_FIELDS = Object.keys(momentPhotoFormSchema.shape)

export const momentPhotoToForm = (p?: MomentPhoto): MomentPhotoFormValues => ({
  image: p?.image ?? '',
  caption: p?.caption ?? '',
  isActive: p?.isActive ?? true,
})

export const formToMomentPhoto = (v: MomentPhotoFormValues): MomentPhotoInput => v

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

// ---------------------------------------------------------------- gallery photos

export const galleryFormSchema = z.object({
  image: link.refine((v) => v !== '', 'Add the photo'),
  alt: z.string().trim().min(3, 'Describe the photo in a few words').max(150),
  tab: z.string().min(1, 'Pick a tab'),
  isActive: z.boolean(),
})

export type GalleryFormValues = z.infer<typeof galleryFormSchema>

export const GALLERY_FORM_FIELDS = Object.keys(galleryFormSchema.shape)

/** tab: where a new photo starts (the tab being viewed) */
export const galleryToForm = (p?: GalleryPhoto, tab?: string): GalleryFormValues => ({
  image: p?.image ?? '',
  alt: p?.alt ?? '',
  tab: p?.tab ?? tab ?? '',
  isActive: p?.isActive ?? true,
})

export const formToGallery = (v: GalleryFormValues): GalleryPhotoInput => v

// ---------------------------------------------------------------- gallery tabs

export const galleryTabFormSchema = z.object({
  slug: slugRule,
  label: z.string().trim().min(2, 'Enter the tab name').max(40),
  isActive: z.boolean(),
})

export type GalleryTabFormValues = z.infer<typeof galleryTabFormSchema>

export const GALLERY_TAB_FORM_FIELDS = Object.keys(galleryTabFormSchema.shape)

export const galleryTabToForm = (t?: GalleryTab): GalleryTabFormValues => ({
  slug: t?.slug ?? '',
  label: t?.label ?? '',
  isActive: t?.isActive ?? true,
})

export const formToGalleryTab = ({ slug, ...v }: GalleryTabFormValues, isNew: boolean): GalleryTabInput => ({ ...v, ...(isNew && { slug }) })
