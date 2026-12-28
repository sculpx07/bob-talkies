/**
 * Event confirmation & invoice, as bob-admin builds it (src/services/invoice/invoice.builder.js).
 * Served to the customer site (GET /public/bookings/:ref/invoice) and the admin panel
 * (GET /bookings/:id/invoice). Money is paise; dates are YYYY-MM-DD, times HH:mm (venue time).
 */
export interface Invoice {
  /** e.g. BT/2025/0708 */
  number: string | null
  /** ISO date-time the booking was confirmed */
  issuedAt: string | null
  /** how often the booking was changed since, and when last (null = never) */
  revision: number
  updatedAt: string | null
  bookingNumber: string
  status: string
  statusLabel: string

  title: string
  /** paragraphs under "Dear <name>," */
  intro: string[]
  /** "Important notes" */
  notes: string[]
  business: InvoiceBusiness

  customer: { name: string; mobile: string; email: string }
  event: {
    occasion: string
    theatreName: string
    date: string
    startTime: string
    endTime: string
    guests: number
    kids: number
  }

  /** the table; the first section has no heading, then "Add-ons Selected" */
  sections: InvoiceSection[]
  /** subtotal, discounts, GST, total, paid, refunded and balance, in print order */
  summary: InvoiceSummaryRow[]
  /** names on the LED letters / name board, cake message, requests */
  celebration: { title: string; items: { label: string; value: string }[] }
  totals: { itemsPaise: number; totalPaise: number; paidPaise: number; refundedPaise: number; balancePaise: number }
}

export interface InvoiceBusiness {
  name: string
  tagline: string
  highlights: string
  address: string
  phone: string
  email: string
  website: string
  gstin: string
  signOff: string
}

export interface InvoiceSection {
  title: string | null
  items: InvoiceItem[]
}

export interface InvoiceItem {
  /** running number across sections */
  no: number
  description: string
  quantity: number
  unitPaise: number
  amountPaise: number
}

export type InvoiceSummaryKind = 'subtotal' | 'discount' | 'tax' | 'total' | 'paid' | 'refunded' | 'balance'

export interface InvoiceSummaryRow {
  kind: InvoiceSummaryKind
  label: string
  /** small text after the label, e.g. "To be Paid on Event Day" */
  hint?: string
  /** negative for discounts */
  amountPaise: number
}
