import { Link } from 'react-router-dom'
import { KeyRound, MessageSquare, RefreshCw, Smartphone } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { useSyncCrmMessages } from './api'
import type { CrmSettings } from './types'

function Row({ icon: Icon, title, status, tone, children }: { icon: typeof KeyRound; title: string; status: string; tone: 'success' | 'warning' | 'danger' | 'neutral'; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl bg-slate-50/70 p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_16px_-8px_rgba(15,23,42,0.25)]"><Icon className="h-5 w-5 text-violet-500" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-slate-900">{title}</p>
          <Badge tone={tone} dot>{status}</Badge>
        </div>
        <div className="mt-0.5 text-sm text-slate-600">{children}</div>
      </div>
    </div>
  )
}

/**
 * WhatsApp & OTP through this CRM connection: everything follows it automatically.
 * Login OTPs switch to WhatsApp when the connection is saved; the message list syncs by itself.
 */
export function WhatsappStatusCard({ s, canEdit }: { s: CrmSettings; canEdit: boolean }) {
  const toast = useToast()
  const sync = useSyncCrmMessages()
  const connected = Boolean(s.eventsUrl && s.hasSecret)
  const synced = s.messagesSync

  return (
    <Card>
      <CardHeader
        title="WhatsApp & OTP"
        description="Every WhatsApp message from this website is a WhatsApp automation (the login OTP too), sent by Sculpx CRM through this connection."
      />
      <CardBody className="space-y-3">
        <Row icon={KeyRound} title="Connection" status={connected ? (s.lastCheck?.ok === false ? 'Test failed' : 'Connected') : 'Not connected'} tone={connected ? (s.lastCheck?.ok === false ? 'danger' : 'success') : 'warning'}>
          {connected ? 'Uses the Events URL and secret above (works even while lead sending is off).' : 'Save the Events URL and secret above; WhatsApp and OTP switch on by themselves.'}
        </Row>

        <Row icon={Smartphone} title="Login OTP" status={s.otp.ready ? 'On WhatsApp' : s.otp.viaWhatsapp ? 'Not set up' : 'Test mode'} tone={s.otp.ready ? 'success' : s.otp.viaWhatsapp ? 'warning' : 'neutral'}>
          <p>{s.otp.note}</p>
          <p className="text-xs text-slate-500">Uses the automation with “When: Customer asks for a login OTP” and the template chosen for it in the CRM (Authentication, with a copy-code button). <Link to="?tab=automations" className="font-medium text-violet-700 hover:underline">WhatsApp automations</Link></p>
        </Row>

        <Row
          icon={MessageSquare}
          title="Message list in the CRM"
          status={!synced ? 'Not synced yet' : synced.ok ? `${synced.count} messages` : 'Sync failed'}
          tone={!synced ? 'neutral' : synced.ok ? 'success' : 'danger'}
        >
          <p>
            {synced
              ? <>{synced.ok ? 'Synced' : 'Last try'} {timeAgo(synced.at)} <span className="text-slate-400">({formatDateTime(synced.at)})</span>{!synced.ok && <>: <span className="text-red-700">{synced.message}</span></>}</>
              : 'One message per WhatsApp automation. Synced by itself when this connection is saved or tested, at every server start, every 6 hours, and when an automation changes.'}
          </p>
          <p className="text-xs text-slate-500">
            Templates for each message are chosen in the CRM: Lead Sources → Connected apps → this website → WhatsApp messages.{' '}
            <Link to="?tab=automations" className="font-medium text-violet-700 hover:underline">Setup guide</Link>
          </p>
          {canEdit && (
            <Button
              className="mt-2"
              size="sm"
              variant="secondary"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              loading={sync.isPending}
              disabled={!connected}
              onClick={() => sync.mutate(undefined, {
                onSuccess: (r) => (r.result.ok ? toast.success('Synced', r.result.message) : toast.error('Not synced', r.result.message)),
                onError: (err) => toast.error('Not synced', errorMessage(err)),
              })}
            >
              Sync now
            </Button>
          )}
        </Row>
      </CardBody>
    </Card>
  )
}
