import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { Celebration, CelebrationInput, GalleryPhoto, GalleryPhotoInput, InstagramReel, InstagramReelInput } from './types'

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

/** Uploads one picture to the website-content folder and returns its public address. */
export const uploadContentImage = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/images?folder=content', 'files', [file]).then((r) => r.files[0].url)
