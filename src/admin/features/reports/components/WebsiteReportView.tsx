import type { ReactNode } from 'react'
import { Eye, MessageCircle, Phone, Repeat, UserPlus, Users } from 'lucide-react'
import { BarList } from '@/admin/components/charts'
import { ErrorState, LoadingBlock } from '@/admin/components/ui'
import { BAR_SKIN, Card, CardBody, CardHeader, RevenueChart, StatCard } from './reportStyle'
import { formatDate } from '@/admin/lib/utils/date'
import { useWebsiteReport } from '../api'
import { rangeLabel, shortDate } from '../utils'

const plural = (n: number, word: string) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`

const CHANNEL_LABELS: Record<string, string> = {
  campaign: 'Campaign',
  organic: 'Search (organic)',
  referral: 'Other website',
  direct: 'Direct',
  unattributed: 'Unknown',
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardBody>{children}</CardBody>
    </Card>
  )
}

/** Reports → Website: visits, pages, sources, booking funnel and WhatsApp / call clicks. */
export function WebsiteReportView({ from, to, enabled }: { from: string; to: string; enabled: boolean }) {
  const query = useWebsiteReport({ from, to }, enabled)
  const w = query.data

  if (query.error && !w) return <ErrorState error={query.error} retry={() => query.refetch()} />
  if (!w) return <LoadingBlock />

  const t = w.totals
  const started = w.funnel[0]?.count ?? 0
  return (
    <div className={`${BAR_SKIN} ${query.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}`}>
      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Visits" value={t.visits.toLocaleString('en-IN')} icon={<Eye />} tone="brand" hint="One visit = one browser tab session" />
        <StatCard label="Unique visitors" value={t.visitors.toLocaleString('en-IN')} icon={<Users />} hint="One visitor = one browser" />
        <StatCard label="New visitors" value={t.newVisitors.toLocaleString('en-IN')} icon={<UserPlus />} hint="First seen in this period" />
        <StatCard label="Returning visitors" value={t.returningVisitors.toLocaleString('en-IN')} icon={<Repeat />} hint="Had visited before this period" />
        <StatCard label="WhatsApp clicks" value={t.whatsappClicks.toLocaleString('en-IN')} icon={<MessageCircle />} tone="success" hint="Clicks on any WhatsApp button" />
        <StatCard label="Call clicks" value={t.callClicks.toLocaleString('en-IN')} icon={<Phone />} hint="Clicks on a phone number" />
      </div>

      <Card className="mb-8">
        <CardHeader title="Visits by day" description="Visits (tab sessions) that reached the website each day." />
        <CardBody>
          <RevenueChart
            height={176}
            ariaLabel={`Website visits, ${rangeLabel(w.range.from, w.range.to)}`}
            format={(v) => plural(v, 'visit')}
            points={w.daily.map((d) => ({ label: shortDate(d.date), value: d.visits, details: <>{formatDate(d.date)}<br />{plural(d.visitors, 'visitor')}</> }))}
          />
        </CardBody>
      </Card>

      <Card className="mb-8">
        <CardHeader title="Booking funnel" description="Visits that reached each step of the online booking, and how many were lost since the step before. Only bookings made on the website are counted here." />
        <CardBody>
          <BarList
            empty="Nobody started a booking in this period"
            max={Math.max(1, started)}
            rows={started ? w.funnel.map((s, i) => ({
              key: s.step,
              label: `${i + 1}. ${s.label}`,
              value: s.count,
              display: s.step === 'booking_confirmed' ? plural(s.count, 'booking') : plural(s.count, 'visit'),
              hint: i === 0 ? '100% of started bookings' : `${s.ofStarted}% of started bookings${s.dropOff ? ` · ${s.dropOff}% dropped off here` : ''}`,
            })) : []}
          />
          <div className="mt-7 flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-5 py-4 text-sm">
            <div>
              <p className="font-medium text-slate-800">Offline bookings confirmed</p>
              <p className="mt-0.5 text-xs text-slate-500">Added by staff (calls, walk-ins, WhatsApp and the rest) in the same dates. Not part of the funnel.</p>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">{plural(w.offlineBookings, 'booking')}</span>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="Most viewed pages" description="Page views in this period.">
          <BarList
            rows={w.topPages.map((p) => ({ key: p.page, label: p.page, value: p.views, display: plural(p.views, 'view'), hint: plural(p.visits, 'visit') }))}
          />
        </Section>

        <Section title="Entry pages" description="The first page of each visit.">
          <BarList rows={w.entryPages.map((p) => ({ key: p.page, label: p.page, value: p.visits, display: plural(p.visits, 'visit') }))} />
        </Section>

        <Section title="Traffic sources" description="Where visits came from: UTM tags and ad click ids, else the referring website.">
          <BarList
            rows={w.sources.map((s) => ({
              key: `${s.channel}|${s.source}|${s.medium}`,
              label: [CHANNEL_LABELS[s.channel] ?? s.channel, s.source, s.medium].filter(Boolean).join(' · '),
              value: s.visits,
              display: plural(s.visits, 'visit'),
            }))}
          />
        </Section>

        <Section title="WhatsApp & call clicks by page" description="Which pages make people get in touch.">
          <BarList
            empty="No WhatsApp or call clicks in this period"
            rows={w.contactClicks.map((c) => ({
              key: c.page,
              label: c.page,
              value: c.total,
              display: plural(c.total, 'click'),
              hint: `${c.whatsapp} WhatsApp · ${c.calls} call`,
            }))}
          />
        </Section>
      </div>

      <p className="mt-6 text-xs text-slate-500">
        Counted from the website's own tracking. Visitors who declined cookies are not counted, so real traffic is higher.
        Page views are counted from the day this report was added. Each booking's own source is shown on the booking's page.
      </p>
    </div>
  )
}
