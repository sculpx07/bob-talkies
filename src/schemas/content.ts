/*
 * Website content managed in Admin → Website content
 * (bob-admin GET /public/celebrations and /public/instagram-reels).
 */

/** A celebration type: an item of the Celebrations menu and its page at /celebrations/<slug>. */
export interface Celebration {
  slug: string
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
  /** false = left out of the header menu (the page and booking choice remain); missing = shown */
  showInMenu?: boolean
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
