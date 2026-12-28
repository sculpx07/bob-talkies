import { useEffect, useState } from 'react'
import { Copy, KeyRound } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import { Button, Card, CardBody, CardHeader, ErrorState, FormField, Input, LoadingBlock, Switch, useToast } from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY } from '@/admin/components/ui/pillStyles'
import { errorMessage } from '@/admin/lib/api/errors'
import { timeAgo } from '@/admin/lib/utils/date'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useGoogleAdsFeed, useNewGoogleAdsFeedPassword, useUpdateGoogleAdsFeed } from '../api'
import type { GoogleAdsFeed } from '../types'
import { CARD_BODY, CARD_HEAD, CARD_SKIN } from './cardSkin'

function CopyRow({ label, value }: { label: string; value: string }) {
  const toast = useToast()
  const copy = () => navigator.clipboard.writeText(value).then(() => toast.success('Copied'), () => toast.error('Could not copy'))
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-28 shrink-0 text-slate-500">{label}</span>
      <code className="min-w-0 flex-1 truncate rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-800 ring-1 ring-slate-200" title={value}>{value}</code>
      <Button size="sm" variant="ghost" aria-label={`Copy ${label}`} onClick={copy}><Copy className="h-4 w-4" /></Button>
    </div>
  )
}

/**
 * Two files Google Ads collects every day: bookings (and qualified leads) that came from an ad
 * click, and corrections for cancelled or refunded ones.
 */
function GoogleAdsFeedForm({ s }: { s: GoogleAdsFeed }) {
  const toast = useToast()
  const update = useUpdateGoogleAdsFeed()
  const newPassword = useNewGoogleAdsFeedPassword()
  const [names, setNames] = useState({ bookingConversion: s.bookingConversion, leadConversion: s.leadConversion })
  useEffect(() => setNames({ bookingConversion: s.bookingConversion, leadConversion: s.leadConversion }), [s.bookingConversion, s.leadConversion])

  const onError = (err: unknown) => toast.error('Could not save', errorMessage(err))
  const dirty = names.bookingConversion.trim() !== s.bookingConversion || names.leadConversion.trim() !== s.leadConversion
  const makePassword = () => {
    if (s.hasPassword && !window.confirm('Make a new password? The one entered in Google Ads stops working.')) return
    newPassword.mutate(undefined, { onError })
  }

  return (
    <Card className={CARD_SKIN}>
      <CardHeader
        className={CARD_HEAD}
        title="Google Ads: confirmed bookings"
        description="Google Ads collects confirmed bookings from this server, so ads are measured by real sales, not clicks. Only bookings from a Google ad click whose visitor allowed marketing cookies; no names, numbers or emails."
      />
      <CardBody className={CARD_BODY}>
        <Switch id="googleAdsFeed" checked={s.enabled} disabled={update.isPending || (!s.enabled && !s.hasPassword)} label="Let Google Ads collect the files"
          onChange={(enabled) => update.mutate({ enabled }, { onSuccess: () => toast.success(enabled ? 'Google Ads can collect the files' : 'The files are off'), onError })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Conversion action for bookings" hint="Exactly as it is named in Google Ads">
            {(f) => <Input {...f} value={names.bookingConversion} maxLength={100} onChange={(e) => setNames((n) => ({ ...n, bookingConversion: e.target.value }))} />}
          </FormField>
          <FormField label="Conversion action for qualified leads" hint="Optional. Empty = not sent">
            {(f) => <Input {...f} value={names.leadConversion} maxLength={100} onChange={(e) => setNames((n) => ({ ...n, leadConversion: e.target.value }))} />}
          </FormField>
        </div>
        <div className="space-y-2">
          <CopyRow label="Conversions file" value={s.conversionsUrl} />
          <CopyRow label="Corrections file" value={s.adjustmentsUrl} />
          <CopyRow label="Username" value={s.username} />
          {newPassword.data && <CopyRow label="Password" value={newPassword.data.password} />}
          {newPassword.data && <p className="text-xs text-amber-700">Copy the password now: it is not shown again.</p>}
        </div>
        <p className="text-xs leading-5 text-slate-500">
          In Google Ads, make a conversion action of the type “Import from clicks”, then add a daily HTTPS schedule for each file under Goals → Conversions → Uploads.
          If the website tag also reports bookings, keep only one of the two actions as Primary, or bookings are counted twice.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button className={PILL_BUTTON} disabled={!dirty} loading={update.isPending} onClick={() => update.mutate({ bookingConversion: names.bookingConversion.trim(), leadConversion: names.leadConversion.trim() }, { onSuccess: () => toast.success('Saved'), onError })}>Save</Button>
          <Button className={PILL_SECONDARY} variant="secondary" leftIcon={<KeyRound className="h-4 w-4" />} loading={newPassword.isPending} onClick={makePassword}>{s.hasPassword ? 'New password' : 'Create password'}</Button>
          <span className="text-xs text-slate-500">{s.lastFetchedAt ? `Last collected ${timeAgo(s.lastFetchedAt)}` : 'Not collected yet'}</span>
        </div>
      </CardBody>
    </Card>
  )
}

export function GoogleAdsFeedCard() {
  const { can } = useAuth()
  const allowed = can(PERMISSIONS.SETTINGS_INTEGRATIONS)
  const query = useGoogleAdsFeed(allowed)
  if (!allowed) return null
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  return <GoogleAdsFeedForm s={query.data} />
}
