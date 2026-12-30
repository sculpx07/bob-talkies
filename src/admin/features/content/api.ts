import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type {
  Celebration, CelebrationInput, ExperienceCategory, ExperienceCategoryInput, GalleryPhoto, GalleryPhotoInput, GalleryTab, GalleryTabInput, HomeContent, MomentPhoto, MomentPhotoInput,
  InstagramReel, InstagramReelInput, LandingContent, PageSeo, SurpriseIdea, SurpriseIdeaInput,
} from './types'
import type { LandingContentInput } from './landingSchema'

/*
 * Admin → Website content. The lists are short (tens of items, the gallery a few hundred),
 * so each is loaded whole, in display order, and reordered in place.
 */

const ALL = { limit: 200, sort: 'sortOrder' } as const
const ALL_PHOTOS = { limit: 500, sort: 'sortOrder' } as const

export const contentKeys = {
  all: ['content'] as const,
  celebrations: () => [...contentKeys.all, 'celebrations'] as const,
  reels: () => [...contentKeys.all, 'reels'] as const,
  gallery: () => [...contentKeys.all, 'gallery'] as const,
  galleryTabs: () => [...contentKeys.all, 'gallery-tabs'] as const,
  experienceCategories: () => [...contentKeys.all, 'experience-categories'] as const,
  surpriseIdeas: () => [...contentKeys.all, 'surprise-ideas'] as const,
  momentPhotos: () => [...contentKeys.all, 'moment-photos'] as const,
  homeContent: () => [...contentKeys.all, 'home-content'] as const,
  pageSeo: () => [...contentKeys.all, 'page-seo'] as const,
  landingContent: () => [...contentKeys.all, 'landing-content'] as const,
}

/** Shared create / update / show-hide / reorder / delete hooks for one kind of content. */
function contentHooks<T extends { id: string }, Input>(path: string, key: () => readonly string[], one: string, many: string, listParams: Record<string, string | number> = ALL) {
  const useList = () =>
    useQuery({
      queryKey: key(),
      queryFn: ({ signal }) => api.get<Paginated<string, T>>(path, { ...listParams }, signal).then((r) => r[many] as T[]),
    })

  const useChange = <V,>(fn: (vars: V) => Promise<unknown>) => {
    const qc = useQueryClient()
    return useMutation({ mutationFn: fn, onSettled: () => qc.invalidateQueries({ queryKey: key() }) })
  }

  return {
    useList,
    useCreate: () => useChange((input: Input) => api.post<Record<string, T>>(path, input).then((r) => r[one])),
    useUpdate: () => useChange(({ id, ...input }: Partial<Input> & { id: string }) => api.patch<Record<string, T>>(`${path}/${id}`, input).then((r) => r[one])),
    useSetActive: () => useChange(({ id, isActive }: { id: string; isActive: boolean }) => api.patch(`${path}/${id}/status`, { isActive })),
    useDelete: () => useChange((id: string) => api.delete(`${path}/${id}`)),
    /** Saves a new order. The list updates at once and is refreshed afterwards. */
    useReorder: () => {
      const qc = useQueryClient()
      return useMutation({
        mutationFn: (items: T[]) => api.put(`${path}/order`, { ids: items.map((i) => i.id) }),
        onMutate: (items) => qc.setQueryData(key(), items),
        onSettled: () => qc.invalidateQueries({ queryKey: key() }),
      })
    },
  }
}

export const celebrationApi = contentHooks<Celebration, CelebrationInput>('/celebrations', contentKeys.celebrations, 'celebration', 'celebrations')
export const reelApi = contentHooks<InstagramReel, InstagramReelInput>('/instagram-reels', contentKeys.reels, 'reel', 'reels')
export const galleryApi = contentHooks<GalleryPhoto, GalleryPhotoInput>('/gallery-photos', contentKeys.gallery, 'photo', 'photos', ALL_PHOTOS)
export const galleryTabApi = contentHooks<GalleryTab, GalleryTabInput>('/gallery-tabs', contentKeys.galleryTabs, 'tab', 'tabs', { limit: 100, sort: 'sortOrder' })

// home page: "Every Experience" tabs and "Personalise Your Surprise" ideas
export const experienceCategoryApi = contentHooks<ExperienceCategory, ExperienceCategoryInput>('/experience-categories', contentKeys.experienceCategories, 'category', 'categories', { limit: 100, sort: 'sortOrder' })
export const momentPhotoApi = contentHooks<MomentPhoto, MomentPhotoInput>('/moment-photos', contentKeys.momentPhotos, 'photo', 'photos', { limit: 100, sort: 'sortOrder' })
export const surpriseIdeaApi = contentHooks<SurpriseIdea, SurpriseIdeaInput>('/surprise-ideas', contentKeys.surpriseIdeas, 'idea', 'ideas', { limit: 100, sort: 'sortOrder' })

/** Headings of the two home sections. */
export function useHomeContent() {
  return useQuery({
    queryKey: contentKeys.homeContent(),
    queryFn: ({ signal }) => api.get<{ homeContent: HomeContent }>('/home-content', undefined, signal).then((r) => r.homeContent),
  })
}

/** Saves the parts given; the rest keeps its value. */
export function useUpdateHomeContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { experiences?: Partial<HomeContent['experiences']>; personalise?: Partial<HomeContent['personalise']> }) =>
      api.patch<{ homeContent: HomeContent }>('/home-content', input).then((r) => r.homeContent),
    onSuccess: (data) => qc.setQueryData(contentKeys.homeContent(), data),
  })
}

/** Titles and descriptions staff gave the website's fixed pages. */
export function usePageSeo() {
  return useQuery({
    queryKey: contentKeys.pageSeo(),
    queryFn: ({ signal }) => api.get<{ pages: PageSeo[] }>('/page-seo', undefined, signal).then((r) => r.pages),
  })
}

/** Saves one page; an empty text goes back to the built-in one. */
export function useSavePageSeo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: PageSeo) => api.put('/page-seo', input),
    onSettled: () => qc.invalidateQueries({ queryKey: contentKeys.pageSeo() }),
  })
}

/** Texts, videos and phone number of the landing website. */
export function useLandingContent() {
  return useQuery({
    queryKey: contentKeys.landingContent(),
    queryFn: ({ signal }) => api.get<{ landingContent: LandingContent }>('/landing-content', undefined, signal).then((r) => r.landingContent),
  })
}

export function useUpdateLandingContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: LandingContentInput) => api.patch<{ landingContent: LandingContent }>('/landing-content', input).then((r) => r.landingContent),
    onSuccess: (data) => qc.setQueryData(contentKeys.landingContent(), data),
  })
}

/** Uploads one picture to the website-content folder and returns its public address. */
export const uploadContentImage = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/images?folder=content', 'files', [file]).then((r) => r.files[0].url)

/** Uploads one video (mp4, webm, mov) to the videos folder and returns its public address. */
export const uploadContentVideo = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/files?folder=videos', 'files', [file]).then((r) => r.files[0].url)
