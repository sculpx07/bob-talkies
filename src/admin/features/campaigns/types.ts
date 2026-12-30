import type { ListParams, UserRef } from '@/admin/types/api'

/** Campaign tools from bob-admin (src/models/landingPage.model.js, campaignNumber.model.js). */

export type LandingStatus = 'draft' | 'published'
export type CtaType = 'book' | 'enquiry' | 'whatsapp' | 'call'
export type VariantKey = 'A' | 'B' | 'C' | 'D'

export const VARIANT_KEYS: VariantKey[] = ['A', 'B', 'C', 'D']

/** One version of a landing page. Several active versions make an A/B test. */
export interface LandingVariant {
  key: VariantKey
  /** what makes this version different, for the team */
  label: string
  /** share of visitors, relative to the other active versions */
  weight: number
  isActive: boolean
  headline: string
  subheadline: string
  body: string
  bullets: string[]
  image: string
  videoUrl: string
  offerText: string
  couponCode: string
  ctaLabel: string
  ctaType: CtaType
}

export interface LandingPage {
  id: string
  /** the page lives at /lp/<slug> on the website */
  slug: string
  name: string
  status: LandingStatus
  publishedAt: string | null
  occasion: string
  showEnquiryForm: boolean
  seoTitle: string
  seoDescription: string
  /** UTM values used by the link builder */
  campaign: { source?: string; medium?: string; campaign?: string; content?: string }
  variants: LandingVariant[]
  createdBy: UserRef | null
  updatedBy: UserRef | null
  createdAt: string
  updatedAt: string
}

export type LandingPageInput = Pick<LandingPage, 'slug' | 'name' | 'occasion' | 'showEnquiryForm' | 'seoTitle' | 'seoDescription' | 'campaign' | 'variants'>

export interface LandingListParams extends ListParams {
  status?: LandingStatus
}

/** GET /landing-pages/:id/results */
export interface LandingResults {
  page: { id: string; slug: string; name: string; status: LandingStatus }
  range: { from: string | null; to: string | null }
  variants: LandingResultRow[]
  totals: Omit<LandingResultRow, 'key' | 'label' | 'headline' | 'isActive'>
}

export interface LandingResultRow {
  key: string
  label: string
  headline: string
  isActive: boolean
  views: number
  /** different browsers that opened this version */
  visitors: number
  bookingStarts: number
  enquiries: number
  /** confirmed bookings by visitors of this version */
  bookings: number
  /** those made on the website; the rest were added by staff */
  onlineBookings: number
  revenuePaise: number
  /** percent of visitors */
  enquiryRate: number
  bookingRate: number
}

/** A phone number shown to visitors of one campaign instead of the usual number. */
export interface CampaignNumber {
  id: string
  label: string
  phone: string
  whatsappNumber: string
  /** blank matches any visitor */
  source: string
  medium: string
  campaign: string
  isActive: boolean
  sortOrder: number
  updatedBy: UserRef | null
  updatedAt: string
}

export type CampaignNumberInput = Pick<CampaignNumber, 'label' | 'phone' | 'whatsappNumber' | 'source' | 'medium' | 'campaign' | 'isActive' | 'sortOrder'>

/** One entry of the campaign calendar, with what it has brought in between its dates. */
export interface CampaignPlan {
  id: string
  name: string
  objective: string
  startDate: string
  endDate: string
  budgetPaise: number
  audience: string
  offerCode: string
  landingPage: { id: string; name: string; slug: string } | null
  utmCampaign: string
  results: { leads: number; bookings: number; onlineBookings: number; revenuePaise: number; spendPaise: number; roas: number | null; costPerBookingPaise: number | null }
}

export type CampaignPlanInput = Pick<CampaignPlan, 'name' | 'objective' | 'startDate' | 'endDate' | 'budgetPaise' | 'audience' | 'offerCode' | 'utmCampaign'> & { landingPage: string | null }

export type LinkKind = 'influencer' | 'location' | 'poster' | 'partner' | 'other'

/** A link and QR code of its own for one influencer, place, poster or partner. */
export interface TrackingLink {
  id: string
  name: string
  kind: LinkKind
  /** the link is /q/<code> */
  code: string
  /** the full address that is shared and printed */
  url: string
  /** page of the website it opens */
  destination: string
  utm: { source: string; medium: string; campaign: string; content: string }
  results: { scans: number; sessions: number; enquiries: number; bookings: number; onlineBookings: number; revenuePaise: number }
}

export type TrackingLinkInput = Pick<TrackingLink, 'name' | 'kind' | 'destination' | 'utm'>

/** GET /tracking-links/:id/qr: `png` is a data URL, `svg` is the SVG markup */
export interface LinkQr {
  url: string
  png: string
  svg: string
}
