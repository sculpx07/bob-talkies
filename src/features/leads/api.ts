import { useMutation } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { Attribution } from '@/features/tracking/attribution'
import type { LandingRef } from '@/features/landing/landing'

/*
 * Website enquiry forms (contact page, Vibe Hall). Each one lands in
 * Admin → Leads (bob-admin POST /public/leads).
 */

export interface LeadRequest {
  name: string
  mobile: string
  email?: string
  occasion?: string
  message: string
  /** preferred date ("YYYY-MM-DD") and party size, from the contact form */
  date?: string
  guests?: string
  consentWhatsapp?: boolean
  /** which form: 'contact_page' | 'vibe_hall_enquiry' | 'landing_page' */
  source: string
  /** where this visitor came from: first and last source (features/tracking/attribution.ts) */
  attribution?: Attribution | null
  /** the campaign landing page (and version) the form is on */
  landing?: LandingRef | null
}

export interface LeadReply {
  success: boolean
  leadId: string | null
  message: string
}

export const leadApi = {
  submit: (lead: LeadRequest) => api.post<LeadReply>('/leads', lead),
}

export function useSubmitLead() {
  return useMutation({ mutationFn: leadApi.submit })
}
