import { FlaskConical } from 'lucide-react'
import { Button, Menu, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { useNotificationPreferences, useSendTestNotification } from '../api'
import { describeTest } from '../describeTest'
import { EVENT_META } from '../eventMeta'
import type { StaffEvent } from '../types'

/**
 * "Send a test": pick any notification your role receives; an example of it is sent to you
 * only (bell, push, and WhatsApp when a staff automation is on), so the whole path can be checked without a real booking or refund.
 */
export function SendTestMenu() {
  const toast = useToast()
  const prefs = useNotificationPreferences()
  const sendTest = useSendTestNotification()
  const events = prefs.data ?? []

  const send = (event: StaffEvent) =>
    sendTest.mutate(event, {
      onSuccess: (r) => toast.success('Test notification sent', describeTest(r)),
      onError: (err) => toast.error('Could not send a test', errorMessage(err)),
    })

  if (!events.length) return null
  return (
    <Menu
      header={<p className="text-xs text-slate-500">Sends an example to you only</p>}
      items={events.map((p) => ({ label: p.label, icon: EVENT_META[p.key]?.icon, onSelect: () => send(p.key) }))}
      trigger={
        <Button variant="secondary" leftIcon={<FlaskConical className="h-4 w-4" />} loading={sendTest.isPending}>
          Send a test
        </Button>
      }
    />
  )
}
