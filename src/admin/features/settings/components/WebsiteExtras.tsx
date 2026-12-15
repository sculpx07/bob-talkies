import { useEffect, useState } from 'react'
import { Cookie, Globe, RefreshCw, Send } from 'lucide-react'
import { format } from 'date-fns'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, ErrorState, FormField, Input, LoadingBlock, Pagination, Select, Switch, useToast, type Column } from '@/admin/components/ui'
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
    <Card>
      <CardHeader
        title="Meta Conversions API"
        description="The server tells Meta about each confirmed website booking, so ad results are counted even when a browser blocks the pixel. Only for visitors who allowed marketing cookies; email and mobile are hashed before they are sent."
      />
      <CardBody className="space-y-4">
        {!s.pixelId && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Enter the Meta Pixel ID under Tracking tags first.</p>}
        {!s.canStoreSecrets && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the token cannot be saved.</p>}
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
          <Button onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
          <Button variant="secondary" leftIcon={<Send className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={!s.hasToken || !s.pixelId}>Send test event</Button>
          <span className="text-xs text-slate-500">
            {s.lastError ? <span className="text-red-600">Last error {timeAgo(s.lastError.at)}: {s.lastError.message}</span>
              : s.lastSentAt ? `Last sent ${timeAgo(s.lastSentAt)}` : 'Nothing sent yet'}
          </span>
        </div>
      </CardBody>
    </Card>
  )
}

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
    <Card>
      <CardHeader
        title="Google reviews"
        description="Shows your live Google rating, review count and latest reviews on the website (rating badge, homepage and Reviews page), refreshed every 6 hours. Google sends at most 5 reviews, the ones it finds most relevant. While this is on, it replaces the rating typed in under Settings → Reviews."
      />
      <CardBody className="space-y-4">
        {!s.canStoreSecrets && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">SETTINGS_ENCRYPTION_KEY is not set on the server, so the API key cannot be saved.</p>}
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
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Showing <span className="font-semibold">{s.live.rating.toFixed(1)} ★</span> from {s.live.reviewCount.toLocaleString('en-IN')} Google reviews · {s.live.reviewsShown} of the {s.live.reviewsReturned} latest reviews on the website.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={save} disabled={!dirty} loading={update.isPending}>Save</Button>
          <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={runTest} loading={test.isPending} disabled={!s.hasApiKey || !s.placeId}>Fetch now</Button>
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

const GROUPS = (r: ConsentRecord) => [r.analytics && 'Analytics', r.marketing && 'Marketing'].filter(Boolean).join(', ') || 'Essential only'

function ConsentRow({ r }: { r: ConsentRecord }) {
  const at = new Date(r.createdAt)
  return (
    <li className="grid items-center gap-x-4 gap-y-2 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(20,19,24,0.05),0_10px_28px_-16px_rgba(79,70,229,0.3)] dark:bg-white/[0.04] dark:shadow-none sm:grid-cols-[3.5rem_minmax(0,1.3fr)_9rem_minmax(0,1.2fr)_4rem_minmax(0,1.4fr)] sm:px-5">
      <span className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-zinc-50 dark:bg-white/10">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-violet-600">{format(at, 'MMM')}</span>
        <span className="text-lg font-bold leading-none text-slate-800 dark:text-white">{format(at, 'd')}</span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800 dark:text-white">{format(at, 'h:mm a')}</span>
        <span className="block text-xs text-slate-500">{format(at, 'EEE, d MMM yyyy')}</span>
      </span>
      <span><Badge tone={ACTIONS[r.action].tone}>{ACTIONS[r.action].label}</Badge></span>
      <span className="min-w-0 truncate text-sm text-slate-600 dark:text-slate-300">{GROUPS(r)}</span>
      <span className="hidden rounded-full bg-violet-50 px-2.5 py-1 text-center text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200 sm:block">v{r.version}</span>
      <span className="hidden min-w-0 truncate font-mono text-xs text-slate-500 sm:block" title={r.userAgent}>{r.anonymousId.slice(0, 10) || '—'} · {r.ipPrefix || '—'}</span>
    </li>
  )
}

/** Proof of consent: every choice made on the cookie banner (no names or numbers, shortened IP). */
export function ConsentLogCard() {
  const [page, setPage] = useState(1)
  const query = useConsentLog(page)
  const t = query.data?.last30Days
  return (
    <>
    <Card>
      <CardHeader
        icon={<Cookie />}
        title="Cookie consent records"
        description={t ? `Last 30 days: ${t.accept_all} accepted all · ${t.custom} chose · ${t.reject_all} rejected. Kept as proof of each visitor's choice.` : 'Every choice made on the cookie banner, kept as proof of consent.'}
      />
      <CardBody className="space-y-3">
        {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? <LoadingBlock /> : !query.data?.records.length ? (
          <p className="flex items-center gap-2 py-6 text-sm text-slate-500"><Globe className="h-4 w-4" /> No cookie choices recorded yet</p>
        ) : (
          <>
            <div aria-hidden className="hidden grid-cols-[3.5rem_minmax(0,1.3fr)_9rem_minmax(0,1.2fr)_4rem_minmax(0,1.4fr)] gap-x-4 px-5 text-[13px] font-medium text-slate-400 sm:grid">
              <span /><span>When</span><span>Choice</span><span>Allowed</span><span>Banner</span><span>Visitor</span>
            </div>
            <ul className="space-y-3">{query.data.records.map((r) => <ConsentRow key={r.id} r={r} />)}</ul>
          </>
        )}
      </CardBody>
    </Card>
    <div className="mt-4"><Pagination pagination={query.data?.pagination} onPageChange={setPage} /></div>
    </>
  )
}
