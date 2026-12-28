import type { UserRef } from '@/admin/types/api'
import type { Attribution } from '@/admin/components/ui'
import type { BookingStatus } from '@/admin/features/bookings/types'

/** Lead shapes from the bob-admin backend (src/models/lead.model.js). */

export type LeadStatus = 'new' | 'contacted' | 'follow_up' | 'converted' | 'lost' | 'spam'
export type LeadSource = 'contact_page' | 'website' | 'vibe_hall_enquiry' | 'landing_page' | 'phone' | 'whatsapp' | 'instagram' | 'walk_in' | 'referral' | 'other' | 'unfinished_booking'
export type LeadPriority = 'low' | 'normal' | 'high'
export type LeadActivityType = 'created' | 'note' | 'call' | 'whatsapp' | 'email' | 'status_change' | 'assigned' | 'converted' | 'enquiry'

export interface LeadActivity {
  type: LeadActivityType
  text: string
  from: LeadStatus | null
  to: LeadStatus | null
  by: UserRef | null
  /** 'crm' = came from Sculpx CRM */
  via?: string
  at: string
}

/** A row in the inbox (no activity). */
/** What Sculpx CRM says about the lead (sent back by the CRM). */
export interface LeadCrm {
  status: { code: string; name: string; color: string | null } | null
  owner: { name: string; email: string } | null
  priority: string
  followUpAt: string | null
  /** the lead's page in the CRM */
  url: string
  updatedAt: string | null
}

export interface LeadListItem {
  id: string
  name: string
  mobile: string
  email: string
  occasion: string
  message: string
  consentWhatsapp: boolean
  source: LeadSource
  status: LeadStatus
  priority: LeadPriority
  assignedTo: UserRef | null
  followUpAt: string | null
  lostReason: string
  /** set once the CRM has sent this lead back */
  crm?: LeadCrm | null
  createdAt: string
  updatedAt: string
}

export interface Lead extends LeadListItem {
  /** asked for on the enquiry form */
  preferredDate?: string
  preferredTheatre?: string
  guests?: number | null
  utm: Partial<Record<'source' | 'medium' | 'campaign' | 'term' | 'content' | 'gclid' | 'gbraid' | 'wbraid' | 'fbclid' | 'referrer' | 'landingPage' | 'ref', string>> | null
  /** first and latest source of the visitor who sent it (website leads) */
  attribution?: Attribution | null
  /** campaign landing page (and A/B version) the enquiry came from */
  landing?: { slug: string; variant: string } | null
  convertedBooking: { id: string; bookingNumber: string; status: BookingStatus; date: string; slotStart: string; theatreName: string; totalPaise: number } | null
  /** every booking of this lead (older leads only have convertedBooking) */
  bookings?: Array<NonNullable<Lead['convertedBooking']>>
  firstContactedAt: string | null
  closedAt: string | null
  activity: LeadActivity[]
  createdBy: UserRef | null
}

/** GET /leads/:id */
export interface LeadDetail {
  lead: Lead
  otherLeads: Array<{ id: string; name: string; status: LeadStatus; source: LeadSource; occasion: string; createdAt: string }>
  bookings: Array<{ id: string; bookingNumber: string; status: BookingStatus; date: string; slotStart: string; theatreName: string; totalPaise: number }>
}

/** GET /leads/stats */
export interface LeadStats {
  total: number
  byStatus: Record<LeadStatus, number>
  bySource: Record<string, number>
  open: number
  dueFollowUps: number
  unassignedOpen: number
  conversionRate: number
}

export interface LeadListParams {
  page?: number
  limit?: number
  sort?: string
  search?: string
  /** statuses, or "open" = new + contacted + follow_up */
  status?: Array<LeadStatus | 'open'>
  source?: LeadSource
  /** a user id, "me" or "unassigned" */
  assignedTo?: string
  priority?: LeadPriority
  followUp?: 'due' | 'scheduled'
}

export interface LeadInput {
  name: string
  mobile: string
  email?: string
  occasion?: string
  message?: string
  consentWhatsapp?: boolean
  source?: LeadSource
  priority?: LeadPriority
  assignedTo?: string | null
  followUpAt?: string | null
}
