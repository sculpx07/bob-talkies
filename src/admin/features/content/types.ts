import type { UserRef } from '@/admin/types/api'

/** A celebration type: menu item and page on the website (bob-admin src/models/celebration.model.js). */
export type OccasionKind = 'celebration' | 'entertainment'

/** Search-result title and description of a fixed page (/packages, /faq ...); '' = the built-in text. */
export interface PageSeo {
  path: string
  title: string
  description: string
}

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
  /** in the home page's "Choose an experience" grid (Entertainment items only, up to 4) */
  featured?: boolean
  /** the grid's picture; '' = the card picture, else the top picture */
  featureImage?: string
  showInMenu: boolean
  /** a card and enquiry choice on the landing website (celebrations only); missing = shown */
  showOnLanding?: boolean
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
  moments: {
    enabled: boolean
    eyebrow: string
    label: string
  }
  picker: {
    enabled: boolean
    eyebrow: string
    title: string
    titleHighlight: string
    titleEnd: string
    subtitle: string
  }
  updatedBy?: UserRef | null
  updatedAt?: string
}

interface LandingHeading {
  title: string
  titleHighlight: string
}

/** Texts, logo, videos and phone number of the landing website (bob-admin src/models/landingContent.model.js). */
export interface LandingContent {
  /** '' = the built-in logo */
  branding: { logo: string }
  /** '' = the link is not shown */
  nav: { theatres: string; celebrations: string; steps: string }
  buttons: { whatsapp: string; call: string }
  /** what the WhatsApp buttons write; {name} = the theatre or celebration */
  messages: { general: string; book: string; theatre: string; allTheatres: string; celebration: string; vibeHall: string; vibeHallGroup: string; enquiry: string }
  /** '' = the number in Settings → Contact */
  contact: { city: string; phone: string; whatsappNumber: string }
  hero: LandingHeading & { eyebrow: string; subtitle: string; video: string; poster: string }
  enquiry: LandingHeading & { eyebrow: string; note: string }
  form: {
    nameLabel: string; namePlaceholder: string
    phoneLabel: string; phonePlaceholder: string
    emailLabel: string; emailPlaceholder: string
    eventLabel: string; eventPlaceholder: string; otherEvent: string
    dateLabel: string
    buttonText: string; consentText: string; successText: string; failureText: string
    /** "+91" */
    countryCodes: string[]
  }
  popup: { enabled: boolean; delaySeconds: number }
  vibeHall: LandingHeading & { enabled: boolean; eyebrow: string; titleEnd: string; text: string; badge: string; badgeNote: string; specs: string[]; groupButtonText: string; video: string }
  theatres: LandingHeading & { subtitle: string; guestsLabel: string; buttonText: string }
  celebrations: LandingHeading & { eyebrow: string; titleEnd: string; buttonText: string }
  steps: LandingHeading & { eyebrow: string; stepLabel: string; items: Array<{ title: string; text: string }> }
  reviews: LandingHeading & { enabled: boolean; buttonText: string }
  cta: LandingHeading & { badge: string; text: string; points: string[] }
  footer: { text: string; menuTitle: string; contactTitle: string; whatsappText: string; copyright: string }
  updatedBy?: UserRef | null
  updatedAt?: string
}

/** A photo of the home page's "Real Moments, Real Memories" strip (bob-admin src/models/momentPhoto.model.js). */
export interface MomentPhoto {
  id: string
  image: string
  caption: string
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type MomentPhotoInput = Pick<MomentPhoto, 'image' | 'caption' | 'isActive'> & { sortOrder?: number }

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

/** A tab of the website's Gallery page (bob-admin src/models/galleryTab.model.js). */
export interface GalleryTab {
  id: string
  /** set once */
  slug: string
  label: string
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type GalleryTabInput = Pick<GalleryTab, 'label' | 'isActive'> & { slug?: string }

/** A photo on the website's Gallery page. */
export interface GalleryPhoto {
  id: string
  image: string
  /** describes the photo for screen readers and search engines */
  alt: string
  /** id of its GalleryTab */
  tab: string
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type GalleryPhotoInput = Pick<GalleryPhoto, 'image' | 'alt' | 'tab' | 'isActive'> & { sortOrder?: number }
