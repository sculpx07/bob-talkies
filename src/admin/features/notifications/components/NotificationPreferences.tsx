import { BellRing } from 'lucide-react'
import { Card, CardBody, CardHeader, ErrorState, Skeleton, Switch, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '../api'
import type { NotificationPreference, StaffEvent } from '../types'
import { PushSettings } from '../push/PushSettings'
import { WhatsappSettings } from './WhatsappSettings'

const byGroup = (list: NotificationPreference[]) =>
  list.reduce<Array<{ group: string; items: NotificationPreference[] }>>((groups, p) => {
    const g = groups.find((x) => x.group === p.group)
    if (g) g.items.push(p)
    else groups.push({ group: p.group, items: [p] })
    return groups
  }, [])

/**
 * Which notifications the signed-in person wants. Only events their role allows are listed;
 * each switch saves at once.
 */
export function NotificationPreferences({ id }: { id?: string }) {
  const toast = useToast()
  const prefs = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()

  const toggle = (key: StaffEvent, enabled: boolean) => {
    const muted = (prefs.data ?? []).filter((p) => (p.key === key ? !enabled : !p.enabled)).map((p) => p.key)
    update.mutate(muted, {
      onError: (err) => toast.error('Could not save', errorMessage(err)),
    })
  }

  return (
    <Card id={id}>
      <CardHeader icon={<BellRing />} title="What to notify me about" description="Only what your role can see is listed. Changes save at once." />
      <CardBody className="space-y-4">
        <PushSettings />
        <WhatsappSettings />
        {prefs.isPending ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : prefs.isError ? (
          <ErrorState error={prefs.error} retry={() => prefs.refetch()} className="py-6" />
        ) : prefs.data.length === 0 ? (
          <p className="text-sm text-slate-500">Your role does not receive any notifications.</p>
        ) : (
          byGroup(prefs.data).map(({ group, items }) => (
            <section key={group} className="rounded-3xl bg-zinc-50 p-5 dark:bg-white/[0.04]">
              <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-white">{group}</h3>
              <div className="space-y-4">
                {items.map((p) => (
                  <Switch
                    key={p.key}
                    checked={p.enabled}
                    disabled={update.isPending}
                    onChange={(on) => toggle(p.key, on)}
                    label={p.label}
                    description={p.description}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </CardBody>
    </Card>
  )
}
