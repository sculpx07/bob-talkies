import { MessageCircle } from 'lucide-react'
import { Skeleton, Switch, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { useUpdateWhatsappPreference, useWhatsappPreference } from '../api'

/**
 * "WhatsApp alerts": the person's own on / off for getting their bell notifications on WhatsApp too.
 * The same per-event switches below decide which ones (a muted kind is not sent on WhatsApp either).
 * The number is set by an admin on the Staff screen; this only switches WhatsApp off or back on.
 */
export function WhatsappSettings() {
  const toast = useToast()
  const pref = useWhatsappPreference()
  const update = useUpdateWhatsappPreference()

  if (pref.isPending) return <Skeleton className="h-14" />
  if (pref.isError || !pref.data) return null
  const p = pref.data

  const toggle = (enabled: boolean) =>
    update.mutate({ enabled }, {
      onSuccess: () => toast.success(enabled ? 'WhatsApp alerts are on' : 'WhatsApp alerts are off'),
      onError: (err) => toast.error('Could not save', errorMessage(err)),
    })

  const description = !p.available
    ? 'WhatsApp is sent through Sculpx CRM, which is not connected yet.'
    : !p.mobile
      ? 'No WhatsApp number on your account yet: ask an admin to add it on the Staff screen.'
      : p.enabled
        ? `Your notifications also come on WhatsApp to ${p.mobile}.`
        : `Off: notifications stay in the bell only (your number: ${p.mobile}).`

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <MessageCircle className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-2.5">
          <Switch
            checked={p.enabled}
            disabled={update.isPending}
            onChange={toggle}
            label="WhatsApp alerts"
            description={description}
          />
          {p.available && (p.events.length ? (
            <div className="text-xs text-slate-600">
              <p className="font-medium text-slate-700">{p.active ? 'You get on WhatsApp:' : 'Would come on WhatsApp:'}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {p.events.map((e) => <li key={e.key}>{e.label}</li>)}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Every notification is muted below, so nothing is sent on WhatsApp.</p>
          ))}
        </div>
      </div>
    </div>
  )
}
