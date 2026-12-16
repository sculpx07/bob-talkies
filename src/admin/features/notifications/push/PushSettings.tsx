import { BellRing, Send } from 'lucide-react'
import { Button, Skeleton, Switch, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { usePush, type PushState } from './usePush'
import { describeTest } from '../describeTest'

const HELP: Record<Exclude<PushState, 'on' | 'off'>, string> = {
  'not-configured': 'Push notifications are not set up for this website yet.',
  unsupported: 'This browser cannot receive push notifications. Use Chrome, Edge or Firefox.',
  blocked: 'Notifications are blocked for this site. Allow them in the browser’s site settings (the lock icon in the address bar), then reload.',
}

/** "Push notifications on this device": the switch, its state and a test button. */
export function PushSettings() {
  const toast = useToast()
  const push = usePush()

  if (push.loading) return <Skeleton className="h-14" />

  const toggle = async (on: boolean) => {
    try {
      if (on) {
        await push.enable()
        toast.success('Push notifications are on', 'This browser will alert you even when the admin panel is closed.')
      } else {
        await push.disable()
        toast.info('Push notifications are off on this device')
      }
    } catch (err) {
      toast.error('Could not change push notifications', errorMessage(err))
    }
  }

  const test = async () => {
    try {
      toast.success('Test notification sent', describeTest(await push.test()))
    } catch (err) {
      toast.error('Could not send a test', errorMessage(err))
    }
  }

  const available = push.state === 'on' || push.state === 'off'

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
          <BellRing className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <Switch
            checked={push.state === 'on'}
            disabled={!available || Boolean(push.busy)}
            onChange={toggle}
            label="Push notifications on this device"
            description={available
              ? 'Alerts on this computer or phone, even when the admin panel is closed.'
              : HELP[push.state as keyof typeof HELP]}
          />
          {push.state === 'on' && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Button variant="ghost" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />} loading={push.busy === 'test'} onClick={test} className="-ml-2">
                Send a test
              </Button>
              {push.devices > 1 && <span className="text-xs text-slate-500">On {push.devices} of your devices</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
