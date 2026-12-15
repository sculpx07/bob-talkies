import { Link } from 'react-router-dom'
import { KeyRound, MessageSquare, RefreshCw, Smartphone } from 'lucide-react'
import { Badge, Button, Card, CardBody, CardHeader, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { useSyncCrmMessages } from './api'
import type { CrmSettings } from './types'

function Row({ icon: Icon, title, status, tone, children }: { icon: typeof KeyRound; title: string; status: string; tone: 'success' | 'warning' | 'danger' | 'neutral'; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-zinc-50 p-6 dark:bg-white/[0.04]">
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm dark:bg-white/10"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <Badge tone={tone} dot>{status}</Badge>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-base font-semibold text-slate-800 dark:text-white">{title}</p>
        <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{children}</div>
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
        icon={<MessageSquare />}
        title="WhatsApp & OTP"
        description="Every WhatsApp message from this website is a WhatsApp automation (the login OTP too), sent by Sculpx CRM through this connection."
      />
      <CardBody className="grid gap-4 lg:grid-cols-3">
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
              className="mt-3"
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
