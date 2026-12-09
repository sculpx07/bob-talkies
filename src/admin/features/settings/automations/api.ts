import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import { settingKeys } from '../api'
import type { MessageRule, RuleInput, RuleLogPage, RuleLogParams, RuleOptions, WhatsappSetup } from './types'

export const automationKeys = {
  all: () => [...settingKeys.all, 'automations'] as const,
  rules: () => [...settingKeys.all, 'automations', 'rules'] as const,
  log: (params: RuleLogParams) => [...settingKeys.all, 'automations', 'log', params] as const,
}

/** The automations, the options of the form, and where WhatsApp setup stands. */
export function useAutomations() {
  return useQuery({
    queryKey: automationKeys.rules(),
    queryFn: () => api.get<{ rules: MessageRule[]; options: RuleOptions; setup: WhatsappSetup }>('/message-rules'),
  })
}

function useRuleMutation<V>(fn: (vars: V) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: automationKeys.rules() }) })
}

export const useCreateRule = () => useRuleMutation((body: RuleInput) => api.post<{ rule: MessageRule }>('/message-rules', body))
export const useUpdateRule = () =>
  useRuleMutation(({ id, body }: { id: string; body: Partial<RuleInput> }) => api.patch<{ rule: MessageRule }>(`/message-rules/${id}`, body))
export const useDeleteRule = () => useRuleMutation((id: string) => api.delete(`/message-rules/${id}`))

export function useTestRule() {
  return useMutation({
    mutationFn: ({ id, to }: { id: string; to: string }) => api.post<{ ok: boolean; message: string }>(`/message-rules/${id}/test`, { to }),
  })
}

export function useRuleLog(params: RuleLogParams) {
  return useQuery({
    queryKey: automationKeys.log(params),
    queryFn: ({ signal }) => api.get<RuleLogPage>('/message-rules/log', { ...params }, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
}

export function useRetryRuleLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/message-rules/log/${id}/retry`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...automationKeys.all(), 'log'] }),
  })
}
