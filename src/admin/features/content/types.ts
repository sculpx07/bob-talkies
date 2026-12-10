import type { UserRef } from '@/admin/types/api'

/** A celebration type: menu item and page on the website (bob-admin src/models/celebration.model.js). */
export type OccasionKind = 'celebration' | 'entertainment'

export interface Celebration {
  id: string
  /** set once; bookings store it as their occasion */
  slug: string
  /** Celebrations menu (/celebrations/<slug>) or Entertainment menu (/entertainment/<slug>); missing = celebration */
  kind?: OccasionKind
  label: string
  emoji: string
  heading: string
  subheading: string
  description: string
  heroImage: string
  features: string[]
  /** suggested theatres, in order */
  theatres: Array<{ id: string; name: string; slug: string; isActive: boolean }>
  faqs: Array<{ question: string; answer: string }>
  /** names the booking form asks for, one per label, e.g. ["Birthday person"]; empty = none */
  nameFields: string[]
  /** false = customers may leave the names empty and still book */
  nameRequired: boolean
  /** search-result title / description of the page; '' = made from the label */
  seoTitle: string
  seoDescription: string
  /** its card in the home page's "Every Experience" section; null = no card */
  experienceCategory?: { id: string; label: string; slug: string; icon: string; isActive: boolean } | null
  /** '' = the top picture */
  cardImage?: string
  /** '' = the sub-heading */
  cardText?: string
  /** e.g. "Most booked"; '' = none */
  cardTag?: string
  /** '' = the category's icon */
  cardIcon?: string
  showInMenu: boolean
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type CelebrationInput = Omit<Celebration, 'id' | 'theatres' | 'experienceCategory' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'> & {
  theatres: string[]
  experienceCategory: string | null
}

// ---------------------------------------------------------------- home page sections

/** A tab of the home page's "Every Experience" section (bob-admin src/models/experienceCategory.model.js). */
export interface ExperienceCategory {
  id: string
  /** set once */
  slug: string
  label: string
  /** lucide icon name */
  icon: string
  headline: string
  subheading: string
  /** used when a card has no picture */
  image: string
  /** "#f472b6" */
  color: string
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type ExperienceCategoryInput = Pick<ExperienceCategory, 'label' | 'icon' | 'headline' | 'subheading' | 'image' | 'color' | 'isActive'> & { slug?: string }

/** A personalised surprise: home carousel card and /personalise scene (bob-admin src/models/surpriseIdea.model.js). */
export interface SurpriseIdea {
  id: string
  /** set once; the /personalise page anchor */
  slug: string
  title: string
  description: string
  tagline: string
  screenLabel: string
  image: string
  /** '' = image */
  pageImage: string
  /** '' = no video */
  video: string
  color: string
  showOnHome: boolean
  showOnPage: boolean
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type SurpriseIdeaInput = Omit<SurpriseIdea, 'id' | 'slug' | 'sortOrder' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'> & { slug?: string }

/** Headings of the two home sections (bob-admin src/models/homeContent.model.js). */
export interface HomeContent {
  experiences: {
    enabled: boolean
    eyebrow: string
    title: string
    titleHighlight: string
    subtitle: string
    banner: { enabled: boolean; eyebrow: string; title: string; titleHighlight: string; text: string; link: string }
  }
  personalise: {
    enabled: boolean
    eyebrow: string
    title: string
    subtitle: string
    buttonText: string
    buttonLink: string
    ideaPrompt: string
    ideaLinkText: string
    ideaLink: string
  }
  updatedBy?: UserRef | null
  updatedAt?: string
}

/** A card of the home page's reels strip (bob-admin src/models/instagramReel.model.js). */
export interface InstagramReel {
  id: string
  title: string
  image: string
  /** '' = the account's reels page */
  url: string
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type InstagramReelInput = Pick<InstagramReel, 'title' | 'image' | 'url' | 'isActive'> & { sortOrder?: number }

/** The website's Gallery tabs (bob-admin src/constants/content.js GALLERY_CATEGORIES). */
export const GALLERY_CATEGORIES = ['Birthday', 'Anniversary', 'Couple', 'Proposal', 'Friends', 'Family', 'Decoration', 'Cake Cutting'] as const
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]

/** A photo on the website's Gallery page. */
export interface GalleryPhoto {
  id: string
  image: string
  /** describes the photo for screen readers and search engines */
  alt: string
  category: GalleryCategory
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type GalleryPhotoInput = Pick<GalleryPhoto, 'image' | 'alt' | 'category' | 'isActive'> & { sortOrder?: number }
