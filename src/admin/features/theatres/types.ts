import type { UserRef } from '@/admin/types/api'

/** Theatre from the bob-admin backend (src/models/theatre.model.js). Money is paise. */
export interface Theatre {
  id: string
  name: string
  slug: string
  tagline: string
  description: string
  capacityMin: number
  capacityMax: number
  includedGuests: number
  screenSize: string
  resolution: string
  soundSystem: string
  seatingType: string
  facilities: string[]
  suitableFor: string[]
  weekdayPricePaise: number
  weekendPricePaise: number
  extraGuestPricePaise: number
  /** more guests than capacityMax: up to maxGuests, each above the seats charged perGuestPaise */
  overflow?: TheatreOverflow | null
  /** lower of weekday / weekend */
  startingPricePaise: number
  durationNote: string
  /** advance paid online to confirm a booking; "default" = the percentage in Settings → Pricing */
  advance: TheatreAdvance
  images: string[]
  videoUrl: string
  /** search-result title / description and share image; '' = made from the name, description and first image */
  seoTitle: string
  seoDescription: string
  ogImage: string
  /** slugs used before; their /theatres/<old> links still open this theatre */
  previousSlugs: string[]
  currentOffer: string
  locationId: string
  sortOrder: number
  isActive: boolean
  /** populated on the detail endpoint, an id (or null) in lists */
  createdBy: UserRef | string | null
  updatedBy: UserRef | string | null
  createdAt: string
  updatedAt: string
}

/** Fields the create / update endpoints accept. */
export type TheatreInput = Omit<
  Theatre,
  'id' | 'startingPricePaise' | 'images' | 'advance' | 'previousSlugs' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'
> & { advance: AdvanceInput }

export interface TheatreListParams {
  page?: number
  limit?: number
  sort?: string
  search?: string
  isActive?: boolean
}

export type AdvanceMode = 'default' | 'percent' | 'fixed'

/** bob-admin src/constants/advance.js. Only the value of the chosen mode is set. */
export interface TheatreAdvance {
  mode: AdvanceMode
  percent: number | null
  amountPaise: number | null
}

/** What the create / update endpoints accept for `advance`. */
export type AdvanceInput =
  | { mode: 'default' }
  | { mode: 'percent'; percent: number }
  | { mode: 'fixed'; amountPaise: number }

/** Admin → Theatres → More guests than capacity (bob-admin theatre.overflow). */
export interface TheatreOverflow {
  enabled: boolean
  maxGuests: number | null
  perGuestPaise: number
}
