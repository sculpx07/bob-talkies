import { Lock, Send } from 'lucide-react'
import { Card, CardBody, CardHeader, ErrorState, LoadingBlock } from '@/admin/components/ui'
import { useNotificationSettings } from './api'
import { MessagesCard, StaffAlertCard } from './MessagesCard'
import { NotificationLogTable } from './NotificationLog'
import { EmailProviderCard, SecretsWarning, SmsProviderCard } from './ProviderCards'

/** Settings → Notifications: how messages go out, what they say, and what was sent. */
export function NotificationsPanel({ canEdit }: { canEdit: boolean }) {
  const query = useNotificationSettings()
  const s = query.data
  if (query.isLoading) return <LoadingBlock />
  if (query.error || !s) return <ErrorState error={query.error} retry={() => query.refetch()} />

  return (
    <div className="space-y-6">
      {!canEdit && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <Lock className="h-4 w-4 shrink-0" /> Your role can view these settings but not change them.
        </div>
      )}
      {!s.canStoreSecrets && <SecretsWarning />}

      <div>
        <h2 className="mb-1 font-display text-lg font-semibold text-slate-900 dark:text-white">How messages are sent</h2>
        <p className="mb-4 text-[13px] text-slate-500">Email and SMS. Each message below can be switched on for the channels that are set up. WhatsApp messages are WhatsApp automations (their own tab).</p>
        <div className="space-y-6">
          <EmailProviderCard s={s} canEdit={canEdit} />
          <SmsProviderCard s={s} canEdit={canEdit} />
        </div>
      </div>

      <MessagesCard s={s} canEdit={canEdit} />
      <StaffAlertCard s={s} canEdit={canEdit} />

      <Card>
        <CardHeader icon={<Send />} title="Recently sent" description="Every message, once per booking. Failed ones are tried again 3 more times, further apart each time." />
        <CardBody><NotificationLogTable limit={15} /></CardBody>
      </Card>
    </div>
  )
}
