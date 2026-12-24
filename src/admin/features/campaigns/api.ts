import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { CampaignNumber, CampaignNumberInput, LandingListParams, LandingPage, LandingPageInput, LandingResults, LandingStatus, CampaignPlan, CampaignPlanInput, LinkQr, TrackingLink, TrackingLinkInput } from './types'

export const campaignKeys = {
  all: ['campaigns'] as const,
  pages: () => [...campaignKeys.all, 'pages'] as const,
  pageList: (params: LandingListParams) => [...campaignKeys.pages(), 'list', params] as const,
  page: (id: string) => [...campaignKeys.pages(), 'detail', id] as const,
  results: (id: string, from: string, to: string) => [...campaignKeys.pages(), 'results', id, from, to] as const,
  numbers: () => [...campaignKeys.all, 'numbers'] as const,
  plans: () => [...campaignKeys.all, 'plans'] as const,
  links: () => [...campaignKeys.all, 'links'] as const,
}

type PageReply = { page: LandingPage }
type NumberReply = { number: CampaignNumber }

// ---------------------------------------------------------------- landing pages

export function useLandingPages(params: LandingListParams) {
  return useQuery({
    queryKey: campaignKeys.pageList(params),
    queryFn: ({ signal }) => api.get<Paginated<'pages', LandingPage>>('/landing-pages', { ...params }, signal),
    placeholderData: keepPreviousData,
  })
}

export function useLandingPage(id: string) {
  return useQuery({
    queryKey: campaignKeys.page(id),
    queryFn: ({ signal }) => api.get<PageReply>(`/landing-pages/${id}`, undefined, signal).then((r) => r.page),
    enabled: Boolean(id),
  })
}

/** Visitors, enquiries and bookings per version; empty dates mean all time. */
export function useLandingResults(id: string, from: string, to: string) {
  return useQuery({
    queryKey: campaignKeys.results(id, from, to),
    queryFn: ({ signal }) => api.get<LandingResults>(`/landing-pages/${id}/results`, { from: from || undefined, to: to || undefined }, signal),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  })
}

function useOnPageSaved() {
  const qc = useQueryClient()
  return (page: LandingPage) => {
    qc.setQueryData(campaignKeys.page(page.id), page)
    qc.invalidateQueries({ queryKey: campaignKeys.pages() })
  }
}

export function useCreateLandingPage() {
  const onSaved = useOnPageSaved()
  return useMutation({
    mutationFn: (input: LandingPageInput) => api.post<PageReply>('/landing-pages', input).then((r) => r.page),
    onSuccess: onSaved,
  })
}

export function useUpdateLandingPage(id: string) {
  const onSaved = useOnPageSaved()
  return useMutation({
    mutationFn: (input: Partial<LandingPageInput>) => api.patch<PageReply>(`/landing-pages/${id}`, input).then((r) => r.page),
    onSuccess: onSaved,
  })
}

export function useSetLandingStatus() {
  const onSaved = useOnPageSaved()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LandingStatus }) => api.patch<PageReply>(`/landing-pages/${id}/status`, { status }).then((r) => r.page),
    onSuccess: onSaved,
  })
}

export function useDeleteLandingPage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/landing-pages/${id}`),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: campaignKeys.page(id) })
      qc.invalidateQueries({ queryKey: campaignKeys.pages() })
    },
  })
}

/** Uploads one picture and returns its public address (for a version's image). */
export const uploadCampaignImage = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/images', 'files', [file]).then((r) => r.files[0].url)

// ---------------------------------------------------------------- campaign phone numbers

export function useCampaignNumbers() {
  return useQuery({
    queryKey: campaignKeys.numbers(),
    queryFn: ({ signal }) => api.get<{ numbers: CampaignNumber[] }>('/campaign-numbers', undefined, signal).then((r) => r.numbers),
  })
}

export function useSaveCampaignNumber() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<CampaignNumberInput> & { id?: string }) =>
      (id ? api.patch<NumberReply>(`/campaign-numbers/${id}`, input) : api.post<NumberReply>('/campaign-numbers', input)).then((r) => r.number),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.numbers() }),
  })
}

export function useDeleteCampaignNumber() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/campaign-numbers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.numbers() }),
  })
}

// ---------------------------------------------------------------- campaign calendar

type PlanReply = { plan: CampaignPlan }

/** Campaigns running on any day of the range. */
export function useCampaignPlans(from: string, to: string) {
  return useQuery<CampaignPlan[]>({
    queryKey: [...campaignKeys.plans(), from, to],
    queryFn: ({ signal }) => api.get<{ plans: CampaignPlan[] }>('/campaign-plans', { from, to }, signal).then((r) => r.plans),
    placeholderData: keepPreviousData,
  })
}

export function useSaveCampaignPlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: CampaignPlanInput & { id?: string }) =>
      (id ? api.patch<PlanReply>(`/campaign-plans/${id}`, input) : api.post<PlanReply>('/campaign-plans', input)).then((r) => r.plan),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.plans() }),
  })
}

export function useDeleteCampaignPlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/campaign-plans/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.plans() }),
  })
}

// ---------------------------------------------------------------- tracking links and QR codes

type LinkReply = { link: TrackingLink }

/** Every link with its scans, sessions, enquiries and bookings; empty dates mean all time. */
export function useTrackingLinks(from: string, to: string) {
  return useQuery<TrackingLink[]>({
    queryKey: [...campaignKeys.links(), from, to],
    queryFn: ({ signal }) => api.get<{ links: TrackingLink[] }>('/tracking-links', { from: from || undefined, to: to || undefined }, signal).then((r) => r.links),
    placeholderData: keepPreviousData,
  })
}

export function useLinkQr(id: string) {
  return useQuery({
    queryKey: [...campaignKeys.all, 'qr', id],
    queryFn: ({ signal }) => api.get<LinkQr>(`/tracking-links/${id}/qr`, undefined, signal),
    enabled: Boolean(id),
  })
}

export function useSaveTrackingLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: TrackingLinkInput & { id?: string }) =>
      (id ? api.patch<LinkReply>(`/tracking-links/${id}`, input) : api.post<LinkReply>('/tracking-links', input)).then((r) => r.link),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.links() }),
  })
}

export function useDeleteTrackingLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tracking-links/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: campaignKeys.links() }),
  })
}
