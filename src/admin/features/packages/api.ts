import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { CelebrationPackage, PackageInput, PackageListParams } from './types'

export const packageKeys = {
  all: ['packages'] as const,
  list: (params: PackageListParams) => [...packageKeys.all, 'list', params] as const,
}

type Reply = { package: CelebrationPackage }

/** Packages staff can book (switched on), in display order; the New booking page filters them by theatre. */
export function usePackageOptions() {
  return useQuery({
    queryKey: packageKeys.list({ isAvailable: true, limit: 100, sort: 'sortOrder' }),
    queryFn: () => api.get<Paginated<'packages', CelebrationPackage>>('/packages', { isAvailable: true, limit: 100, sort: 'sortOrder' }),
    select: (r) => r.packages,
    staleTime: 5 * 60_000,
  })
}

export function usePackages(params: PackageListParams) {
  return useQuery({
    queryKey: packageKeys.list(params),
    queryFn: ({ signal }) => api.get<Paginated<'packages', CelebrationPackage>>('/packages', { ...params }, signal),
    placeholderData: keepPreviousData,
  })
}

function usePackageMutation<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: packageKeys.all }) })
}

export const useCreatePackage = () =>
  usePackageMutation((input: PackageInput) => api.post<Reply>('/packages', input).then((r) => r.package))

export const useUpdatePackage = () =>
  usePackageMutation(({ id, ...input }: Partial<PackageInput> & { id: string }) => api.patch<Reply>(`/packages/${id}`, input).then((r) => r.package))

/** Active and / or "Show on website" (either one, or both). */
export const useSetPackageStatus = () =>
  usePackageMutation(({ id, ...status }: { id: string; isAvailable?: boolean; showOnWebsite?: boolean }) => api.patch<Reply>(`/packages/${id}/status`, status))

export const useDeletePackage = () => usePackageMutation((id: string) => api.delete(`/packages/${id}`))
