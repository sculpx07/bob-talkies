/*
 * Website content managed in Admin → Website content
 * (bob-admin GET /public/celebrations, /public/instagram-reels and /public/gallery).
 */

/**
 * An occasion customers book: a celebration (Celebrations menu, page at /celebrations/<slug>)
 * or entertainment (Entertainment menu, page at /entertainment/<slug>).
 */
export interface Celebration {
  slug: string
  /** missing on older servers = celebration */
  kind?: 'celebration' | 'entertainment'
  label: string
  emoji: string
  heading: string
  subheading: string
  description: string
  heroImage: string
  features: string[]
  /** public theatre ids, e.g. "th-delight" */
  recommendedTheatres: string[]
  faqs: Array<{ question: string; answer: string }>
  /** names the booking form asks for, one per label, e.g. ["Birthday person"]; empty = none */
  nameFields?: string[]
  /** false = the customer may leave the names empty; missing = required */
  nameRequired?: boolean
  /** false = left out of the header menu (the page and booking choice remain); missing = shown */
  showInMenu?: boolean
  /** search-result title / description set in the admin; missing = made from the label and description */
  seoTitle?: string
  seoDescription?: string
}

/** A card of the home page's "Watch Our Reels" strip. */
export interface InstagramReel {
  id: string
  title: string
  /** cover picture */
  image: string
  /** the reel (or the account's reels page) on Instagram */
  url: string
}

/** A photo of the Gallery page, under one of its tabs. */
export interface GalleryPhoto {
  id: string
  src: string
  alt: string
  /** slug of its GalleryTab */
  tab: string
}

/** A tab of the Gallery page (Admin → Website content → Gallery tabs). */
export interface GalleryTab {
  slug: string
  label: string
}

/** GET /gallery: the shown tabs and their shown photos, in the admin's order. */
export interface GalleryData {
  tabs: GalleryTab[]
  photos: GalleryPhoto[]
}
