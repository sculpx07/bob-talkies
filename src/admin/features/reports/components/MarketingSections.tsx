import type { ReactNode } from 'react'
import { DataTable, EmptyState, type Column } from '@/admin/components/ui'
import { formatPaise } from '@/admin/lib/utils/money'
import type { AddonRow, MarketingNumbers } from '../marketing'
import { Card, CardBody, CardHeader } from './reportStyle'

const count = (n: number | null) => (n === null ? '—' : n.toLocaleString('en-IN'))
const money = (paise: number | null) => (paise === null ? '—' : formatPaise(paise))
const percent = (n: number | null) => (n === null ? '—' : `${n}%`)

/** Where a number comes from: the ad platform's own file, or our bookings, leads and website. */
function Source({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{children}</span>
}

function Section({ title, source, note, rows }: { title: string; source: string; note?: string; rows: [string, string][] }) {
  return (
    <Card>
      <CardHeader title={title} actions={<Source>{source}</Source>} />
      <CardBody>
        <dl className="divide-y divide-slate-100 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-slate-600">{label}</dt><dd className="font-medium tabular-nums text-slate-900">{value}</dd></div>
          ))}
        </dl>
        {note && <p className="mt-3 text-xs leading-5 text-slate-500">{note}</p>}
      </CardBody>
    </Card>
  )
}

/** Spend and traffic, enquiries, calls, booking funnel and commercial results of the chosen period and filters. */
export function MarketingSections({ t }: { t: MarketingNumbers }) {
  return (
    <div className="mb-8 grid gap-5 lg:grid-cols-2">
      <Section
        title="Ad traffic"
        source="Reported by Google / Meta"
        note="From the files uploaded with “Upload ad spend”. Reach adds up each day, so someone reached on two days counts twice."
        rows={[['Impressions', count(t.impressions)], ['Reach', count(t.reach)], ['Ad clicks', count(t.clicks)], ['Click rate (CTR)', percent(t.ctr)], ['Cost per click', money(t.costPerClickPaise)]]}
      />
      <Section
        title="Enquiries"
        source="Website and leads"
        note="A button click is not a call or a chat: real calls are under Calls."
        rows={[['Website visits', count(t.sessions)], ['Visits that enquired or booked', percent(t.conversionRate)], ['Form enquiries', count(t.formEnquiries)], ['Call button clicks', count(t.callClicks)], ['WhatsApp button clicks', count(t.whatsappClicks)], ['Leads (one per number)', count(t.leads)]]}
      />
      <Section
        title="Calls"
        source="Reported by Sculpx CRM"
        note="Incoming calls to the number in the CRM. A call counts under a campaign when its own number was dialled, else under the caller’s enquiry. Genuine: the caller’s lead is qualified or booked. Invalid: marked spam or duplicate."
        rows={[['Incoming calls', count(t.calls)], ['Answered', count(t.answeredCalls)], ['Missed', count(t.missedCalls)], ['Missed, reached later', count(t.missedReached)], ['Talked under 30 seconds', count(t.callsUnder30s)], ['30 seconds to 2 minutes', count(t.callsUnder2m)], ['2 to 5 minutes', count(t.callsUnder5m)], ['5 minutes or more', count(t.calls5mOrMore)], ['Genuine calls', count(t.genuineCalls)], ['Invalid calls', count(t.invalidCalls)]]}
      />
      <Section
        title="Booking funnel"
        source="Verified by our bookings and CRM"
        note="Starts, slots and payment attempts count website visits. The rest are bookings confirmed in this period and what became of them."
        rows={[['Qualified leads', count(t.qualifiedLeads)], ['Booking starts', count(t.bookingStarts)], ['Slots chosen', count(t.slotSelections)], ['Payment attempts', count(t.paymentAttempts)], ['Confirmed online (website)', count(t.onlineBookings)], ['Confirmed offline (added by staff)', count(t.bookings - t.onlineBookings)], ['All confirmed bookings', count(t.bookings)], ['Cancelled later', count(t.cancelled)], ['Refunded', money(t.refundedPaise)], ['Completed visits', count(t.completed)]]}
      />
      <Section
        title="Commercial results"
        source="Verified by our bookings and CRM"
        note="Costs per result compare spend only with campaigns that have spend."
        rows={[['Cost per lead', money(t.costPerLeadPaise)], ['Cost per qualified lead', money(t.costPerQualifiedPaise)], ['Cost per confirmed booking', money(t.costPerBookingPaise)], ['Online booking revenue', money(t.onlineRevenuePaise)], ['Offline booking revenue', money(t.revenuePaise - t.onlineRevenuePaise)], ['All booking revenue', money(t.revenuePaise)], ['Average booking value', money(t.averageBookingPaise)], ['Return on ad spend', t.roas === null ? '—' : `${t.roas}×`]]}
      />
    </div>
  )
}

const words = (slug: string) => slug.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

const ADDON_COLUMNS: Column<AddonRow>[] = [
  { key: 'occasion', header: 'Occasion', cell: (r) => (r.occasion ? words(r.occasion) : 'Not chosen') },
  { key: 'views', header: 'Visits that saw add-ons', align: 'right', hideOnMobile: true, cell: (r) => count(r.views) },
  { key: 'picks', header: 'Visits that added one', align: 'right', hideOnMobile: true, cell: (r) => count(r.picks) },
  { key: 'bookings', header: 'Bookings', align: 'right', cell: (r) => r.bookings },
  { key: 'attach', header: 'With add-ons', align: 'right', cell: (r) => percent(r.attachRate) },
  { key: 'revenue', header: 'Add-on revenue', align: 'right', cell: (r) => formatPaise(r.revenuePaise) },
]

export function AddonResults({ rows }: { rows: AddonRow[] }) {
  return (
    <Card className="mt-8">
      <CardHeader title="Add-ons by occasion" description="How many confirmed bookings took add-ons, and what they brought. By campaign, it is in the table above." />
      <CardBody><DataTable columns={ADDON_COLUMNS} rows={rows} rowKey={(r) => r.occasion} empty={<EmptyState title="No bookings in this period" />} /></CardBody>
    </Card>
  )
}
