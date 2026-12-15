import { Badge } from './Badge'
import { Link2Off, Megaphone } from 'lucide-react'
import { SoftCard } from './SoftCard'
import { formatDateTime } from '@/admin/lib/utils/date'

/** One visit's source, as the website captured it (bob-admin models/schemas/attribution.schema.js). */
export interface Touch {
  channel?: 'campaign' | 'organic' | 'referral' | 'direct' | 'unattributed'
  source?: string
  medium?: string
  campaign?: string
  term?: string
  content?: string
  gclid?: string
  gbraid?: string
  wbraid?: string
  fbclid?: string
  referrer?: string
  landingPage?: string
  ref?: string
  capturedAt?: string
}

export interface Attribution {
  /** how the customer first found BOB Talkies */
  first: Touch | null
  /** the latest identifiable source before the enquiry / booking */
  last: Touch | null
  /** 'lead' when a booking took it from the enquiry it came from */
  via?: string
}

const CHANNEL_LABELS: Record<NonNullable<Touch['channel']>, string> = {
  campaign: 'Campaign',
  organic: 'Organic search',
  referral: 'Referral',
  direct: 'Direct',
  unattributed: 'Unattributed',
}

/** Which ad click ids the visit carried (the ids themselves are long and not useful to read). */
function clickIds(t: Touch): string {
  return [t.gclid && 'Google (gclid)', t.gbraid && 'Google (gbraid)', t.wbraid && 'Google (wbraid)', t.fbclid && 'Meta (fbclid)'].filter(Boolean).join(', ')
}

function host(url?: string): string {
  if (!url) return ''
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

function path(url?: string): string {
  if (!url) return ''
  try { return new URL(url).pathname } catch { return url }
}

function TouchRows({ title, touch }: { title: string; touch: Touch }) {
  const rows: Array<[string, string | undefined]> = [
    ['Source', touch.source],
    ['Medium', touch.medium],
    ['Campaign', touch.campaign],
    ['Term', touch.term],
    ['Content', touch.content],
    ['Ad click', clickIds(touch) || undefined],
    ['Came from', host(touch.referrer) || undefined],
    ['Landing page', path(touch.landingPage) || undefined],
    ['Referral code', touch.ref],
  ]
  const shown = rows.filter(([, value]) => value)
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
        {touch.channel && <Badge tone={touch.channel === 'campaign' ? 'brand' : 'neutral'}>{CHANNEL_LABELS[touch.channel]}</Badge>}
        {touch.capturedAt && <span className="text-xs text-slate-400">{formatDateTime(touch.capturedAt)}</span>}
      </div>
      {shown.length > 0 ? (
        <dl className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-white/[0.06] dark:border-white/[0.06]">
          {shown.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-xs text-slate-400">{label}</dt>
              <dd className="min-w-0 truncate text-right text-[13px] font-medium text-slate-800 dark:text-slate-100" title={value}>{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="border-t border-zinc-100 pt-3 text-sm text-slate-400 dark:border-white/[0.06]">No campaign or referring site.</p>
      )}
    </div>
  )
}

const sameTouch = (a: Touch, b: Touch) =>
  (['channel', 'source', 'medium', 'campaign', 'term', 'content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'referrer', 'ref'] as const).every((k) => (a[k] ?? '') === (b[k] ?? ''))

/**
 * "Source & campaign" on a lead or a booking: where the customer came from, so the team can
 * connect the quality of an enquiry with the campaign that produced it.
 */
export function AttributionCard({ attribution, landing, emptyText }: {
  attribution: Attribution | null | undefined
  /** campaign landing page (and A/B version) they came through */
  landing?: { slug: string; variant: string } | null
  emptyText?: string
}) {
  const first = attribution?.first ?? null
  const last = attribution?.last ?? null
  const single = first && last && sameTouch(first, last)

  return (
    <SoftCard>
      <div className="mb-5">
        <p className="flex items-center gap-2 text-base text-slate-700 dark:text-slate-200"><Megaphone className="h-4 w-4 text-violet-500 dark:text-violet-300" aria-hidden="true" />Source &amp; campaign</p>
        {attribution?.via === 'lead' && <p className="mt-1 text-xs text-slate-400">Taken from the enquiry this booking came from.</p>}
      </div>
      <div className="space-y-6 text-sm">
        {landing?.slug && (
          <div className="flex items-center justify-between gap-4">
            <span className="shrink-0 text-xs text-slate-400">Campaign page</span>
            <span className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
              <span className="break-all text-right font-mono text-xs text-slate-800">/lp/{landing.slug}</span>
              {landing.variant && <Badge tone="brand">Version {landing.variant}</Badge>}
            </span>
          </div>
        )}
        {!first && !last && (
          <div className="flex items-start gap-3 rounded-2xl bg-orange-50 px-4 py-4 text-orange-900 dark:bg-orange-500/10 dark:text-orange-100">
            <Link2Off className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" />
            <p className="text-sm leading-relaxed">{emptyText ?? 'Unattributed: no source was captured.'}</p>
          </div>
        )}
        {single && first && <TouchRows title="First and latest visit" touch={first} />}
        {!single && first && <TouchRows title="First visit" touch={first} />}
        {!single && last && <TouchRows title="Latest visit" touch={last} />}
      </div>
    </SoftCard>
  )
}
