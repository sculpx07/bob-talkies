import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { FoodCategory, FoodCategoryInput, FoodItem, FoodItemInput } from './types'

/* The food menu is small: it is read whole, and read again after every change. */

const menuKey = ['food', 'menu'] as const

export function useFoodMenu() {
  return useQuery({
    queryKey: menuKey,
    queryFn: ({ signal }) => api.get<{ categories: FoodCategory[] }>('/food', undefined, signal).then((r) => r.categories),
    staleTime: 60_000,
  })
}

function useMenuChange<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const qc = useQueryClient()
  // returned, so a switch or dialog stays busy until the fresh menu is shown
  return useMutation({ mutationFn, onSuccess: () => qc.invalidateQueries({ queryKey: menuKey }) })
}

/** Adds an item, or changes the one with `id` (only the fields sent). */
export const useSaveFoodItem = () =>
  useMenuChange(({ id, ...input }: Partial<FoodItemInput> & { id?: string }) =>
    (id ? api.patch<{ item: FoodItem }>(`/food/items/${id}`, input) : api.post<{ item: FoodItem }>('/food/items', input)).then((r) => r.item))

export const useDeleteFoodItem = () => useMenuChange((id: string) => api.delete(`/food/items/${id}`))

export const useSaveFoodCategory = () =>
  useMenuChange(({ id, ...input }: Partial<FoodCategoryInput> & { id?: string }) =>
    (id ? api.patch<{ category: FoodCategory }>(`/food/categories/${id}`, input) : api.post<{ category: FoodCategory }>('/food/categories', input)).then((r) => r.category))

export const useDeleteFoodCategory = () => useMenuChange((id: string) => api.delete(`/food/categories/${id}`))

/** Uploads a photo; its URL is saved with the item. */
export const uploadFoodPhoto = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/images?folder=food', 'files', [file]).then((r) => r.files[0].url)
