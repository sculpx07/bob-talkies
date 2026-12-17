import { useEffect, useState } from 'react'
import { RefreshCw, Send } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, ErrorState, FormField, Input, LoadingBlock, Pagination, Select, Switch, useToast, type Column } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, ROW_CARDS } from '@/admin/components/ui/pillStyles'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { useConsentLog, useGoogleReviewsSettings, useMetaCapi, useTestGoogleReviews, useTestMetaCapi, useUpdateGoogleReviews, useUpdateMetaCapi } from '../api'
import type { ConsentRecord, GoogleReviewsSettings, MetaCapiSettings } from '../types'

/**
 * Meta Conversions API: the server reports confirmed website bookings to Meta (only for visitors
 * who allowed marketing cookies), so ads are measured even when the browser pixel is blocked.
 */
function MetaCapiForm({ s }: { s: MetaCapiSettings }) {
  const toast = useToast()
  const update = useUpdateMetaCapi()
  const test = useTestMetaCapi()
  const [token, setToken] = useState('')
  const [testCode, setTestCode] = useState(s.testEventCode)
  const [error, setError] = useState('')
  useEffect(() => setTestCode(s.testEventCode), [s.testEventCode])

  const onError = (err: unknown) => setError(err instanceof ApiError && Object.keys(err.fieldErrors).length
    ? Object.values(err.fieldErrors).join(' · ')
    : errorMessage(err))

  const save = () => {
    setError('')
    update.mutate({ testEventCode: testCode.trim(), ...(token.trim() && { accessToken: token.trim() }) }, {
      onSuccess: () => { setToken(''); toast.success('Meta Conversions API saved') },
      onError,
    })
  }

  const toggle = (enabled: boolean) => {
    setError('')
    update.mutate({ enabled }, { onSuccess: () => toast.success(enabled ? 'Bookings are now sent to Meta' : 'Sending to Meta is off'), onError })
  }

  const runTest = () => test.mutate(undefined, {
    onSuccess: (r) => (r.ok ? toast.success('Test event sent', r.message) : toast.error('Meta refused the test event', r.message)),
    onError: (err) => toast.error(errorMessage(err)),
  })

  const dirty = token.trim() !== '' || testCode.trim() !== s.testEventCode
  return (
    <Card className={CARD}>
      <CardHeader
        className={HEAD}
        title="Meta Conversions API"
        description="The server tells Meta about each confirmed website booking, so ad results are counted even when a browser blocks the pixel. Only for visitors who allowed marketing cookies; email and mobile are hashed before they are sent."
      />
      <CardBody className={BODY}>
        {!s.pixelId && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">Enter the Meta Pixel ID under Tracking tags first.</p>}
        {!s.canStoreSecrets && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the token cannot be saved.</p>}
        <Switch id="metaCapiEnabled" checked={s.enabled} onChange={toggle} disabled={update.isPending} label="Send confirmed bookings to Meta" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Access token" hint={s.hasToken ? `Saved, ends in …${s.tokenLast4}. Leave empty to keep it.` : 'Events Manager → your pixel → Settings → Conversions API → Generate access token'}>
            {(f) => <Input {...f} type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={s.hasToken ? '••••••••' : ''} />}
          </FormField>
          <FormField label="Test event code" hint="Optional (Events Manager → Test events). While set, events only show there: clear it to go live.">
            {(f) => <Input {...f} autoComplete="off" value={testCode} onChange={(e) => setTestCode(e.target.value)} placeholder="TEST12345" />}
          </FormField>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button className={PILL_BUTTON} onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
          <Button className={PILL_SECONDARY} variant="secondary" leftIcon={<Send className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={!s.hasToken || !s.pixelId}>Send test event</Button>
          <span className="text-xs text-slate-500">
            {s.lastError ? <span className="text-red-600">Last error {timeAgo(s.lastError.at)}: {s.lastError.message}</span>
              : s.lastSentAt ? `Last sent ${timeAgo(s.lastSentAt)}` : 'Nothing sent yet'}
          </span>
        </div>
      </CardBody>
    </Card>
  )
}

/** Visual skin only: soft rounded cards, quiet fields, pill buttons. */
const CARD = 'rounded-[28px] border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_16px_40px_-24px_rgba(15,23,42,0.2)]'
const HEAD = 'border-0 px-7 pb-1 pt-7 [&_h2]:text-[15px] [&_h2]:tracking-tight [&_p]:mt-1 [&_p]:text-[13px] [&_p]:text-slate-400'
const BODY = 'space-y-5 px-7 pb-7 [&_.field]:rounded-xl [&_.field]:border-slate-200 [&_.field]:bg-slate-50/70 [&_.field]:shadow-none [&_.field:focus]:bg-white [&_input.field]:h-11 [&_select.field]:h-11'

export function MetaCapiCard() {
  const { can } = useAuth()
  const allowed = can(PERMISSIONS.SETTINGS_INTEGRATIONS)
  const query = useMetaCapi(allowed)
  // the access token is an integration secret: only roles with "Integrations" see this card
  if (!allowed) return null
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  return <MetaCapiForm s={query.data} />
}

const MIN_RATING_OPTIONS = [
  { value: '1', label: 'All reviews (1 ★ and up)' },
  { value: '3', label: '3 ★ and up' },
  { value: '4', label: '4 ★ and up' },
  { value: '5', label: '5 ★ only' },
]

/**
 * Google reviews: the live Google rating, review count and latest reviews (Places API), shown on
 * the website's rating badge, homepage and Reviews page. Replaces the rating typed in under
 * Settings → Reviews while it works.
 */
function GoogleReviewsForm({ s }: { s: GoogleReviewsSettings }) {
  const toast = useToast()
  const update = useUpdateGoogleReviews()
  const test = useTestGoogleReviews()
  const [apiKey, setApiKey] = useState('')
  const [placeId, setPlaceId] = useState(s.placeId)
  const [minRating, setMinRating] = useState(String(s.minRating))
  const [error, setError] = useState('')
  useEffect(() => setPlaceId(s.placeId), [s.placeId])
  useEffect(() => setMinRating(String(s.minRating)), [s.minRating])

  const onError = (err: unknown) => setError(err instanceof ApiError && Object.keys(err.fieldErrors).length
    ? Object.values(err.fieldErrors).join(' · ')
    : errorMessage(err))

  const save = () => {
    setError('')
    update.mutate({ placeId: placeId.trim(), minRating: Number(minRating), ...(apiKey.trim() && { apiKey: apiKey.trim() }) }, {
      onSuccess: () => { setApiKey(''); toast.success('Google reviews saved') },
      onError,
    })
  }

  const toggle = (enabled: boolean) => {
    setError('')
    update.mutate({ enabled }, { onSuccess: () => toast.success(enabled ? 'The website now shows the live Google rating' : 'The website shows the rating from Settings → Reviews'), onError })
  }

  const runTest = () => test.mutate(undefined, {
    onSuccess: (r) => (r.ok ? toast.success('Fetched from Google', r.message) : toast.error('Google refused the request', r.message)),
    onError: (err) => toast.error(errorMessage(err)),
  })

  const dirty = apiKey.trim() !== '' || placeId.trim() !== s.placeId || Number(minRating) !== s.minRating
  return (
    <Card className={CARD}>
      <CardHeader
        className={HEAD}
        title="Google reviews"
        description="Shows your live Google rating, review count and latest reviews on the website (rating badge, homepage and Reviews page), refreshed every 6 hours. Google sends at most 5 reviews, the ones it finds most relevant. While this is on, it replaces the rating typed in under Settings → Reviews."
      />
      <CardBody className={BODY}>
        {!s.canStoreSecrets && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the API key cannot be saved.</p>}
        <Switch id="googleReviewsEnabled" checked={s.enabled} onChange={toggle} disabled={update.isPending} label="Show the live Google rating and reviews" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Place ID" hint="Find it with Google's Place ID Finder (search “Place ID Finder”) by typing your business name. Starts with ChIJ.">
            {(f) => <Input {...f} autoComplete="off" value={placeId} onChange={(e) => setPlaceId(e.target.value)} placeholder="ChIJ…" />}
          </FormField>
          <FormField label="Google Maps API key" hint={s.hasApiKey ? `Saved, ends in …${s.apiKeyLast4}. Leave empty to keep it.` : 'Google Cloud console → APIs & Services → Credentials. Enable “Places API (New)” and restrict the key to it.'}>
            {(f) => <Input {...f} type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={s.hasApiKey ? '••••••••' : ''} />}
          </FormField>
          <FormField label="Reviews to show" hint="The rating and count always include every review.">
            {(f) => <Select {...f} options={MIN_RATING_OPTIONS} value={minRating} onChange={(e) => setMinRating(e.target.value)} />}
          </FormField>
        </div>
        {s.live && (
          <p className="rounded-2xl bg-slate-50/80 px-4 py-3 text-sm text-slate-700">
            Showing <span className="font-semibold">{s.live.rating.toFixed(1)} ★</span> from {s.live.reviewCount.toLocaleString('en-IN')} Google reviews · {s.live.reviewsShown} of the {s.live.reviewsReturned} latest reviews on the website.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button className={PILL_BUTTON} onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
          <Button className={PILL_SECONDARY} variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={!s.hasApiKey || !s.placeId}>Fetch now</Button>
          <span className="text-xs text-slate-500">
            {s.lastError ? <span className="text-red-600">Last error {timeAgo(s.lastError.at)}: {s.lastError.message}</span>
              : s.lastFetchedAt ? `Last fetched ${timeAgo(s.lastFetchedAt)}` : 'Not fetched yet'}
          </span>
        </div>
      </CardBody>
    </Card>
  )
}

export function GoogleReviewsCard() {
  const { can } = useAuth()
  const allowed = can(PERMISSIONS.SETTINGS_INTEGRATIONS)
  const query = useGoogleReviewsSettings(allowed)
  // the API key is an integration secret: only roles with "Integrations" see this card
  if (!allowed) return null
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  return <GoogleReviewsForm s={query.data} />
}

const ACTIONS: Record<ConsentRecord['action'], { label: string; tone: 'success' | 'danger' | 'info' }> = {
  accept_all: { label: 'Accepted all', tone: 'success' },
  reject_all: { label: 'Rejected', tone: 'danger' },
  custom: { label: 'Chose', tone: 'info' },
}

const COLUMNS: Column<ConsentRecord>[] = [
  { key: 'createdAt', header: 'When', cell: (r) => formatDateTime(r.createdAt) },
  { key: 'action', header: 'Choice', cell: (r) => <Badge tone={ACTIONS[r.action].tone}>{ACTIONS[r.action].label}</Badge> },
  { key: 'groups', header: 'Allowed', cell: (r) => [r.analytics && 'Analytics', r.marketing && 'Marketing'].filter(Boolean).join(', ') || 'Essential only' },
  { key: 'version', header: 'Banner', cell: (r) => `v${r.version}`, hideOnMobile: true },
  { key: 'visitor', header: 'Visitor', cell: (r) => <span className="font-mono text-xs text-slate-500" title={r.userAgent}>{r.anonymousId.slice(0, 10) || '—'} · {r.ipPrefix || '—'}</span>, hideOnMobile: true },
]

/** Proof of consent: every choice made on the cookie banner (no names or numbers, shortened IP). */
export function ConsentLogCard() {
  const [page, setPage] = useState(1)
  const query = useConsentLog(page)
  const t = query.data?.last30Days
  return (
    <Card className="border-0 bg-transparent shadow-none">
      <CardHeader
        className="border-0 px-1 pb-3 pt-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_p]:mt-1 [&_p]:text-[13px] [&_p]:text-slate-400"
        title="Cookie consent records"
        description={t ? `Last 30 days: ${t.accept_all} accepted all · ${t.custom} chose · ${t.reject_all} rejected. Kept as proof of each visitor's choice.` : 'Every choice made on the cookie banner, kept as proof of consent.'}
      />
      <div className={ROW_CARDS}>
        <DataTable
        columns={COLUMNS}
        rows={query.data?.records}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        empty="No cookie choices recorded yet"
      />
      </div>
      <Pagination pagination={query.data?.pagination} onPageChange={setPage} />
    </Card>
  )
}
