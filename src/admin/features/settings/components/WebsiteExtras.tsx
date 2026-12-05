import { useEffect, useState } from 'react'
import { Send } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, DataTable, ErrorState, FormField, Input, LoadingBlock, Pagination, Switch, useToast, type Column } from '@/admin/components/ui'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { ApiError, errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { useConsentLog, useMetaCapi, useTestMetaCapi, useUpdateMetaCapi } from '../api'
import type { ConsentRecord, MetaCapiSettings } from '../types'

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
    <Card>
      <CardHeader
        title="Cookie consent records"
        description={t ? `Last 30 days: ${t.accept_all} accepted all · ${t.custom} chose · ${t.reject_all} rejected. Kept as proof of each visitor's choice.` : 'Every choice made on the cookie banner, kept as proof of consent.'}
      />
      <DataTable
        columns={COLUMNS}
        rows={query.data?.records}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        empty="No cookie choices recorded yet"
      />
      <Pagination pagination={query.data?.pagination} onPageChange={setPage} />
    </Card>
  )
}
