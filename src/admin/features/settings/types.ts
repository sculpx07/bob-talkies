import type { UserRef } from '@/admin/types/api'

/** Business settings from bob-admin (src/models/setting.model.js). Money is paise. */
/** A number to call, e.g. { label: 'Events', number: '+91 98765 43210' }; label '' = none. */
export interface ContactPhone {
  label: string
  number: string
}

export interface Settings {
  pricing: {
    gstPercent: number
    pricesIncludeGst: boolean
    advancePercent: number
    allowFullPayment: boolean
    decorationPricePaise: number
  }
  booking: {
    slotHoldMinutes: number
    minLeadHours: number
    maxAdvanceDays: number
    refundCutoffHours: number
    /** customers may change their confirmed booking on the website, until its slot starts */
    allowCustomerEdits: boolean
    /** a booking may go to another theatre until this many hours before its slot (0 = no limit) */
    theatreChangeCutoffHours: number
    /** kids rule: kids under this age ... */
    kidsUnderAge: number
    /** ... this many of them (or fewer) count as one guest */
    kidsPerGuest: number
  }
  contact: {
    whatsappNumber: string
    /** numbers to call; the first is the main one (Call buttons, invoices, messages) */
    phones: ContactPhone[]
    email: string
    address: string
    openingHours: string
    /** full profile links; '' hides the icon */
    instagramUrl: string
    facebookUrl: string
    youtubeUrl: string
  }
  /** marketing tags the website loads after cookie consent ('' = off) */
  tracking: {
    gtmId: string
    ga4Id: string
    metaPixelId: string
    googleAdsId: string
    googleAdsLabel: string
  }
  /** homepage title / description and the default share image */
  seo: {
    homeTitle: string
    homeDescription: string
    ogImageUrl: string
  }
  /** cookie banner: which groups are offered; raising the version asks every visitor again */
  consent: {
    analytics: boolean
    marketing: boolean
    bannerText: string
    policyUrl: string
    version: number
  }
  /** offer strip across the top of the website */
  promo: {
    enabled: boolean
    text: string
    couponCode: string
    link: string
    pages: PromoPages
  }
  /** overall rating shown on the website's Reviews page */
  reviews: {
    googleRating: number
    googleReviewCount: number
    /** link the website's rating badge opens; '' = no link */
    googleReviewsUrl: string
  }
  /** automatic discount for regular customers (counted by completed bookings on the same mobile) */
  loyalty: {
    enabled: boolean
    minCompletedBookings: number
    /** discount on the bill, bonus BOB Points on completion, or both */
    rewardType: LoyaltyRewardType
    bonusPoints: number
    discountType: 'percent' | 'flat'
    /** percent: 1-50; flat: paise */
    discountValue: number
    maxDiscountPaise: number | null
    label: string
    stackWithCoupons: boolean
  }
  /** BOB Points: earned on completed bookings and referrals, spent at checkout */
  rewards: {
    enabled: boolean
    /** what 1 point is worth */
    pointValuePaise: number
    pointsPerBooking: number
    referrerPoints: number
    friendPoints: number
    /** points can pay at most this share of a booking (before GST) */
    maxRedeemPercent: number
    minRedeemPoints: number
    monthlyReferralCap: number
  }
  /** event confirmation & invoice texts; intro / notes: one paragraph / note per line */
  invoice: InvoiceSettings
  updatedBy: UserRef | null
  updatedAt: string
}

export interface InvoiceSettings {
  /** numbers read <prefix>/<year>/<0001> */
  numberPrefix: string
  title: string
  brandName: string
  tagline: string
  highlights: string
  intro: string
  notes: string
  balanceNote: string
  /** '' = the website address the server is set up with */
  website: string
  gstin: string
  signOff: string
}

export type LoyaltyRewardType = 'discount' | 'points' | 'both'

export type PromoPages = 'all' | 'home_booking'

export type SettingsSection = 'pricing' | 'booking' | 'contact' | 'reviews' | 'loyalty' | 'rewards' | 'tracking' | 'seo' | 'promo' | 'consent' | 'invoice'

/** Any subset of sections and fields, e.g. { pricing: { gstPercent: 12 } } */
export type SettingsPatch = { [S in SettingsSection]?: Partial<Settings[S]> }

export interface SettingChange {
  /** e.g. "pricing.gstPercent" */
  path: string
  from: unknown
  to: unknown
}

export interface SettingHistoryEntry {
  id: string
  changes: SettingChange[]
  changedBy: UserRef | null
  createdAt: string
}

/** One cookie choice made on the website (GET /settings/consent-log). */
export interface ConsentRecord {
  id: string
  anonymousId: string
  analytics: boolean
  marketing: boolean
  action: 'accept_all' | 'reject_all' | 'custom'
  version: number
  pagePath: string
  ipPrefix: string
  userAgent: string
  createdAt: string
}

/** Meta Conversions API (GET/PATCH /settings/meta-capi). The token itself never comes back. */
/** Live Google rating and reviews (Places API). The API key never comes back, only its last 4 characters. */
export interface GoogleReviewsSettings {
  enabled: boolean
  placeId: string
  hasApiKey: boolean
  apiKeyLast4: string
  /** Google reviews below this many stars are not shown on the website */
  minRating: number
  canStoreSecrets: boolean
  lastFetchedAt: string | null
  lastError: { message: string; at: string } | null
  /** what the server holds right now; null until the first fetch */
  live: { rating: number; reviewCount: number; reviewsReturned: number; reviewsShown: number } | null
}

/** The conversion files Google Ads collects. The password is only shown when it is made. */
export interface GoogleAdsFeed {
  enabled: boolean
  bookingConversion: string
  leadConversion: string
  hasPassword: boolean
  username: string
  conversionsUrl: string
  adjustmentsUrl: string
  lastFetchedAt: string | null
}

export interface MetaCapiSettings {
  enabled: boolean
  hasToken: boolean
  tokenLast4: string
  testEventCode: string
  pixelId: string
  canStoreSecrets: boolean
  lastSentAt: string | null
  lastError: { message: string; at: string } | null
}
