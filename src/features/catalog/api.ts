import { useQuery } from '@tanstack/react-query'
import { api, ApiError } from '@/lib/api/client'
import { withQuery } from '@/lib/api/query'
import { addonKeys, blogKeys, contentKeys, offerKeys, packageKeys, reviewKeys, theatreKeys } from '@/lib/api/queryKeys'
import type { Theatre } from '@/schemas/theatre'
import type { Addon } from '@/schemas/addon'
import type { Offer } from '@/schemas/offer'
import type { Package } from '@/schemas/package'
import type { ReviewData } from '@/schemas/review'
import type { Celebration, GalleryPhoto, InstagramReel } from '@/schemas/content'
import type { BlogPost, BlogPostSummary } from '@/schemas/blog'

/*
 * Catalogue data from the backend (bob-admin /api/v1/public). Everything here is
 * managed in the admin panel, so pages always read it through these hooks.
 */

export const catalogApi = {
  theatres: () => api.get<Theatre[]>('/theatres'),
  theatre: (slug: string) => api.get<Theatre>(`/theatres/${encodeURIComponent(slug)}`),
  addons: (theatreId?: string | null) => api.get<Addon[]>(withQuery('/addons', { theatreId })),
  packages: (theatreId?: string | null) => api.get<Package[]>(withQuery('/packages', { theatreId })),
  offers: () => api.get<Offer[]>('/offers'),
  reviews: () => api.get<ReviewData>('/reviews'),
  celebrations: () => api.get<Celebration[]>('/celebrations'),
  instagramReels: () => api.get<InstagramReel[]>('/instagram-reels'),
  gallery: () => api.get<GalleryPhoto[]>('/gallery'),
  blogPosts: () => api.get<BlogPostSummary[]>('/blog'),
  blogPost: (slug: string) => api.get<BlogPost>(`/blog/${encodeURIComponent(slug)}`),
}

interface Options {
  /** false to wait (e.g. until a drawer opens) */
  enabled?: boolean
}

/** Catalogue data changes only when staff edit it, so a few minutes of caching is safe. */
const STALE = 5 * 60_000

/** Bundled photos (public/Images/Filmdom) that replace Filmdom's images from the backend. */
const FILMDOM_IMAGES = [
  '/Images/Filmdom/filmdom-main.webp',
  ...['0F1A0046', '0F1A0050', '0F1A0052', '0F1A0054', '0F1A0056', '0F1A0057', '0F1A0059'].map((n) => `/Images/Filmdom/${n}.webp`),
]

/** Same for Cosmos (public/Images/Cosmos). */
const COSMOS_IMAGES = [
  '/Images/Cosmos/cosmos-main.webp',
  ...['0F1A0033', '0F1A0035', '0F1A0037', '0F1A0040', '0F1A0041'].map((n) => `/Images/Cosmos/${n}.webp`),
]

/** Same for Delight (public/Images/Delight). */
const DELIGHT_IMAGES = [
  '/Images/Delight/delight-main.webp',
  ...['0F1A0020', '0F1A0021', '0F1A0026', '0F1A0028', '0F1A0029', '0F1A0030'].map((n) => `/Images/Delight/${n}.webp`),
]

/** Same for Heavens (public/Images/Heavens). */
const HEAVENS_IMAGES = [
  '/Images/Heavens/heavens-main.webp',
  ...['0F1A0004', '0F1A0007', '0F1A0009', '0F1A0010', '0F1A0016', '0F1A0018', 'heavens-extra'].map((n) => `/Images/Heavens/${n}.webp`),
]

/** Same for the Vibe Hall (public/Images/Vibe hall). */
const VIBE_HALL_IMAGES = [
  '/Images/Vibe%20hall/vibe-main.webp',
  ...[
    '0F1A0060', '0F1A0062', '0F1A0065', '0F1A0069', '0F1A0071',
    'DSC09614', 'DSC09615', 'DSC09616', 'DSC09620', 'DSC09621',
    'WhatsApp-Image-2026-11-07-at-11-58-52-AM', 'WhatsApp-Image-2026-11-07-at-11-58-52-AM-1',
    'WhatsApp-Image-2026-11-07-at-11-58-54-AM', 'WhatsApp-Image-2026-11-07-at-11-58-55-AM',
    'WhatsApp-Image-2026-11-07-at-11-58-55-AM-1', 'WhatsApp-Image-2026-11-07-at-11-58-55-AM-2',
  ].map((n) => `/Images/Vibe%20hall/${n}.webp`),
]

const LOCAL_IMAGES: Record<string, string[]> = { delight: DELIGHT_IMAGES, heavens: HEAVENS_IMAGES, filmdom: FILMDOM_IMAGES, cosmos: COSMOS_IMAGES, 'vibe-hall': VIBE_HALL_IMAGES }

function withLocalImages(theatre: Theatre): Theatre {
  const images = LOCAL_IMAGES[theatre.slug]
  return images ? { ...theatre, images } : theatre
}

export function useTheatres({ enabled = true }: Options = {}) {
  return useQuery({ queryKey: theatreKeys.list(), queryFn: catalogApi.theatres, staleTime: STALE, enabled, select: (list) => list.map(withLocalImages) })
}

export function useTheatre(slug: string | undefined) {
  return useQuery({
    queryKey: theatreKeys.detail(slug ?? ''),
    queryFn: () => catalogApi.theatre(slug!),
    select: withLocalImages,
    staleTime: STALE,
    enabled: Boolean(slug),
  })
}

/** Add-ons and cakes; with a theatre, only those offered there. */
export function useAddons(theatreId?: string | null, { enabled = true }: Options = {}) {
  return useQuery({
    queryKey: addonKeys.list(theatreId ?? undefined),
    queryFn: () => catalogApi.addons(theatreId),
    staleTime: STALE,
    enabled,
  })
}

export function usePackages(theatreId?: string | null, { enabled = true }: Options = {}) {
  return useQuery({
    queryKey: packageKeys.list(theatreId ?? undefined),
    queryFn: () => catalogApi.packages(theatreId),
    staleTime: STALE,
    enabled,
  })
}

export function useOffers() {
  return useQuery({ queryKey: offerKeys.list(), queryFn: catalogApi.offers, staleTime: STALE })
}

export function useReviews() {
  return useQuery({ queryKey: reviewKeys.list(), queryFn: catalogApi.reviews, staleTime: STALE })
}

/** Celebrations (Admin → Website content), in menu order. */
export function useCelebrationsQuery() {
  return useQuery({ queryKey: contentKeys.celebrations(), queryFn: catalogApi.celebrations, staleTime: STALE })
}

/** Celebrations, or none while they load. */
export function useCelebrations(): Celebration[] {
  return useCelebrationsQuery().data ?? []
}

/** Celebrations listed in the header's Celebrations menu. */
export function useMenuCelebrations(): Celebration[] {
  return useCelebrations().filter((c) => c.showInMenu !== false)
}

export function useCelebration(slug: string | null | undefined): Celebration | undefined {
  const celebrations = useCelebrations()
  return slug ? celebrations.find((c) => c.slug === slug) : undefined
}

/** Cards of the home page's Instagram reels strip (Admin → Website content). */
export function useInstagramReels() {
  return useQuery({ queryKey: contentKeys.instagramReels(), queryFn: catalogApi.instagramReels, staleTime: STALE })
}

/** Gallery page photos (Admin → Website content → Gallery), in display order. */
export function useGalleryPhotos() {
  return useQuery({ queryKey: contentKeys.gallery(), queryFn: catalogApi.gallery, staleTime: STALE })
}

/** Published blog posts, newest first (Admin → Blog). */
export function useBlogPosts() {
  return useQuery({ queryKey: blogKeys.list(), queryFn: catalogApi.blogPosts, staleTime: STALE })
}

/** One published post; a post's old slug also finds it (its `slug` is then the current one). */
export function useBlogPost(slug: string | undefined) {
  return useQuery({
    queryKey: blogKeys.detail(slug ?? ''),
    queryFn: () => catalogApi.blogPost(slug!),
    staleTime: STALE,
    enabled: Boolean(slug),
    // a missing post is an answer, not a failure: show "not found" at once
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  })
}
