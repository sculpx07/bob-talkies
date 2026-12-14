import type { ReactNode } from 'react'
import { Eye, FileText, Filter, Globe, LogIn, MessageCircle, Phone, Repeat, UserPlus, Users } from 'lucide-react'
import { BarList, TrendBars } from '@/admin/components/charts'
import { ErrorState, LoadingBlock, SoftCard, SoftHeader, StatCard, TwoColumns, type SoftTone } from '@/admin/components/ui'

const Card = SoftCard
const CardBody = ({ children }: { children: React.ReactNode }) => <div>{children}</div>
const LOOK: Record<string, { icon: React.ReactNode; tone: SoftTone }> = {
  'Visits by day': { icon: <Eye />, tone: 'violet' },
  'Booking funnel': { icon: <Filter />, tone: 'amber' },
  'Most viewed pages': { icon: <FileText />, tone: 'sky' },
  'Entry pages': { icon: <LogIn />, tone: 'emerald' },
  'Traffic sources': { icon: <Globe />, tone: 'fuchsia' },
  'WhatsApp & call clicks by page': { icon: <MessageCircle />, tone: 'rose' },
}
const CardHeader = ({ title, description }: { title: string; description?: string }) => (
  <SoftHeader icon={LOOK[title]?.icon} tone={LOOK[title]?.tone} title={title} description={description} />
)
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

function Section({ title, description, children }: { title: string; description?: string; weight?: number; children: ReactNode }) {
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
    <div className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Visits" value={t.visits.toLocaleString('en-IN')} icon={<Eye />} tone="brand" hint="One visit = one browser tab session" />
        <StatCard label="Unique visitors" value={t.visitors.toLocaleString('en-IN')} icon={<Users />} tone="warning" hint="One visitor = one browser" />
        <StatCard label="New visitors" value={t.newVisitors.toLocaleString('en-IN')} icon={<UserPlus />} tone="success" hint="First seen in this period" />
        <StatCard label="Returning visitors" value={t.returningVisitors.toLocaleString('en-IN')} icon={<Repeat />} tone="brand" hint="Had visited before this period" />
        <StatCard label="WhatsApp clicks" value={t.whatsappClicks.toLocaleString('en-IN')} icon={<MessageCircle />} tone="success" hint="Clicks on any WhatsApp button" />
        <StatCard label="Call clicks" value={t.callClicks.toLocaleString('en-IN')} icon={<Phone />} tone="warning" hint="Clicks on a phone number" />
      </div>

      <Card className="mb-6">
        <CardHeader title="Visits by day" description="Visits (tab sessions) that reached the website each day." />
        <CardBody>
          <TrendBars
            ariaLabel={`Website visits, ${rangeLabel(w.range.from, w.range.to)}`}
            format={(v) => plural(v, 'visit')}
            points={w.daily.map((d) => ({ label: shortDate(d.date), value: d.visits, details: <>{formatDate(d.date)}<br />{plural(d.visitors, 'visitor')}</> }))}
          />
        </CardBody>
      </Card>

      <Card className="mb-6">
        <CardHeader title="Booking funnel" description="Visits that reached each step of the online booking, and how many were lost since the step before." />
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
        </CardBody>
      </Card>

      <TwoColumns>
        <Section weight={w.topPages.length} title="Most viewed pages" description="Page views in this period.">
          <BarList
            rows={w.topPages.map((p) => ({ key: p.page, label: p.page, value: p.views, display: plural(p.views, 'view'), hint: plural(p.visits, 'visit') }))}
          />
        </Section>

        <Section weight={w.entryPages.length} title="Entry pages" description="The first page of each visit.">
          <BarList rows={w.entryPages.map((p) => ({ key: p.page, label: p.page, value: p.visits, display: plural(p.visits, 'visit') }))} />
        </Section>

        <Section weight={w.sources.length} title="Traffic sources" description="Where visits came from: UTM tags and ad click ids, else the referring website.">
          <BarList
            rows={w.sources.map((s) => ({
              key: `${s.channel}|${s.source}|${s.medium}`,
              label: [CHANNEL_LABELS[s.channel] ?? s.channel, s.source, s.medium].filter(Boolean).join(' · '),
              value: s.visits,
              display: plural(s.visits, 'visit'),
            }))}
          />
        </Section>

        <Section weight={w.contactClicks.length} title="WhatsApp & call clicks by page" description="Which pages make people get in touch.">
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
      </TwoColumns>

      <p className="mt-6 text-xs text-slate-500">
        Counted from the website's own tracking. Visitors who declined cookies are not counted, so real traffic is higher.
        Page views are counted from the day this report was added. Each booking's own source is shown on the booking's page.
      </p>
    </div>
  )
}
