import type { UserRef } from '@/admin/types/api'

/** A celebration type: menu item and page on the website (bob-admin src/models/celebration.model.js). */
export interface Celebration {
  id: string
  /** set once; bookings store it as their occasion */
  slug: string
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
  /** search-result title / description of the page; '' = made from the label */
  seoTitle: string
  seoDescription: string
  showInMenu: boolean
  isActive: boolean
  sortOrder: number
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
  createdAt: string
  updatedAt: string
}

export type CelebrationInput = Omit<Celebration, 'id' | 'theatres' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'> & {
  theatres: string[]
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
