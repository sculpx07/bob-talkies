import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, ApiError } from '@/lib/api/client'
import { withQuery } from '@/lib/api/query'
import { addonKeys, blogKeys, contentKeys, offerKeys, packageKeys, reviewKeys, theatreKeys } from '@/lib/api/queryKeys'
import type { Theatre } from '@/schemas/theatre'
import type { Addon } from '@/schemas/addon'
import type { Offer } from '@/schemas/offer'
import type { Package } from '@/schemas/package'
import type { Review, ReviewData } from '@/schemas/review'
import type { Celebration, GalleryData, InstagramReel } from '@/schemas/content'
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
  gallery: () => api.get<GalleryData>('/gallery'),
  blogPosts: () => api.get<BlogPostSummary[]>('/blog'),
  blogPost: (slug: string) => api.get<BlogPost>(`/blog/${encodeURIComponent(slug)}`),
}

interface Options {
  /** false to wait (e.g. until a drawer opens) */
  enabled?: boolean
}

/** Catalogue data changes only when staff edit it, so a few minutes of caching is safe. */
const STALE = 5 * 60_000

export function useTheatres({ enabled = true }: Options = {}) {
  return useQuery({ queryKey: theatreKeys.list(), queryFn: catalogApi.theatres, staleTime: STALE, enabled })
}

export function useTheatre(slug: string | undefined) {
  return useQuery({
    queryKey: theatreKeys.detail(slug ?? ''),
    queryFn: () => catalogApi.theatre(slug!),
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

const NO_REVIEWS: Review[] = []

/** Published reviews staff linked to this theatre (Admin → Reviews), in the admin's order. */
export function useTheatreReviews(slug: string | undefined): Review[] {
  const { data } = useReviews()
  return useMemo(() => (slug && data ? data.data.filter((r) => r.theatreSlug === slug) : NO_REVIEWS), [data, slug])
}

/** Celebrations (Admin → Website content), in menu order. */
export function useCelebrationsQuery() {
  return useQuery({ queryKey: contentKeys.celebrations(), queryFn: catalogApi.celebrations, staleTime: STALE })
}

/** Every occasion (celebrations and entertainment), or none while they load. Booking forms offer all of them. */
export function useCelebrations(): Celebration[] {
  return useCelebrationsQuery().data ?? []
}

export type OccasionKind = 'celebration' | 'entertainment'

/** An occasion's kind; older servers send none = celebration. */
export const kindOf = (c: Pick<Celebration, 'kind'>): OccasionKind => c.kind ?? 'celebration'

/** The page of an occasion: /celebrations/<slug> or /entertainment/<slug>. */
export const occasionPath = (c: Pick<Celebration, 'kind' | 'slug'>) =>
  `/${kindOf(c) === 'entertainment' ? 'entertainment' : 'celebrations'}/${c.slug}`

/** Occasions of one kind (the Celebrations or the Entertainment page), in menu order. */
export function useOccasionsOfKind(kind: OccasionKind): Celebration[] {
  return useCelebrations().filter((c) => kindOf(c) === kind)
}

/** Items of the header's Celebrations or Entertainment menu. */
export function useMenuOccasions(kind: OccasionKind): Celebration[] {
  return useOccasionsOfKind(kind).filter((c) => c.showInMenu !== false)
}

/** Celebrations listed in the header's Celebrations menu. */
export function useMenuCelebrations(): Celebration[] {
  return useMenuOccasions('celebration')
}

export function useCelebration(slug: string | null | undefined): Celebration | undefined {
  const celebrations = useCelebrations()
  return slug ? celebrations.find((c) => c.slug === slug) : undefined
}

/** Cards of the home page's Instagram reels strip (Admin → Website content). */
export function useInstagramReels() {
  return useQuery({ queryKey: contentKeys.instagramReels(), queryFn: catalogApi.instagramReels, staleTime: STALE })
}

/** The Gallery page's tabs and photos (Admin → Website content → Gallery tabs, Gallery), in display order. */
export function useGallery() {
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
