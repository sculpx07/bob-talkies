import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, Rocket } from 'lucide-react'
import { Badge, Card, CardBody, CardHeader } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import type { WhatsappSetup } from './types'

type State = 'done' | 'todo' | 'info'

function Step({ n, title, state, status, children }: { n: number; title: string; state: State; status?: string; children: ReactNode }) {
  return (
    <li className="relative flex gap-4 [&:not(:last-child)]:pb-7 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-1 [&:not(:last-child)]:before:left-4 [&:not(:last-child)]:before:top-10 [&:not(:last-child)]:before:-ml-px [&:not(:last-child)]:before:border-l-2 [&:not(:last-child)]:before:border-dashed [&:not(:last-child)]:before:border-violet-200 dark:[&:not(:last-child)]:before:border-violet-400/30">
      <span
        aria-hidden="true"
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
          state === 'done' ? 'bg-emerald-500 text-white' : state === 'todo' ? 'bg-amber-100 text-amber-700' : 'bg-violet-100 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200'
        )}
      >
        {state === 'done' ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-white">{title}</h4>
          {status && <Badge tone={state === 'done' ? 'success' : 'warning'}>{status}</Badge>}
        </div>
        <div className="space-y-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{children}</div>
      </div>
    </li>
  )
}

const CRM_MESSAGES_PATH = 'Lead Sources → Connected apps → (this website) → WhatsApp messages'
const SOURCE_LABEL = { login: 'Login OTP', automation: 'Automation' } as const

/**
 * How WhatsApp works here and where setup stands: every WhatsApp message is sent by Sculpx CRM,
 * from the WhatsApp number connected there, with the template chosen there for each message.
 */
export function WhatsappSetupGuide({ setup }: { setup: WhatsappSetup }) {
  const live = setup.messages.filter((m) => m.on)
  const crmOk = setup.crmConnected && setup.crmCheck?.ok !== false
  const allDone = crmOk && setup.otpReady && live.length > 0
  const [open, setOpen] = useState(!allDone)
  const checks: Array<[string, boolean]> = [['CRM connected', crmOk], ['Messages synced', Boolean(setup.messagesSync?.ok)], ['Automations added', setup.messages.length > 0], ['Switched on', live.length > 0], ['Login OTP ready', setup.otpReady]]

  return (
    <Card>
      <CardHeader
        icon={<Rocket />}
        title="How WhatsApp works · setup guide"
        description="Every WhatsApp message from this website is an automation you make below (the login OTP too), sent by Sculpx CRM from the WhatsApp number connected there."
        actions={
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-1 text-sm font-medium text-violet-700 hover:underline">
            {open ? 'Hide' : 'Show'} <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-2 px-6 pb-6 pt-4">
        {checks.map(([label, ok]) => (
          <span key={label} className={cn('inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium', ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300')}>
            <span className={cn('flex h-4 w-4 items-center justify-center rounded-full', ok ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-white')}>{ok ? <Check className="h-3 w-3" strokeWidth={3.5} /> : <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
            {label}
          </span>
        ))}
      </div>
      {open && (
        <CardBody className="space-y-6">
          <div className="rounded-2xl bg-violet-50/80 p-5 text-sm leading-relaxed text-slate-700 dark:bg-violet-500/10 dark:text-slate-200">
            <p className="font-medium">How it works</p>
            <p>
              Nothing is built in. You add an automation for each message you need: when it goes out (a customer asks for a login OTP, a booking is confirmed, 2 days before the slot …) and for whom.
              When it is due, this website asks the CRM to send it, with every value it has (code, name, booking number, date, balance …). The CRM sends it with the approved WhatsApp template you chose
              for that automation, and logs it. No WhatsApp keys are kept here.
            </p>
          </div>

          <ol>
            <Step n={1} title="In Sculpx CRM: connect WhatsApp and this website" state="info">
              <p>In the CRM: connect the WhatsApp Business number (Messages), then <strong>Lead Sources → Connected apps → Connect app</strong>. Copy its <strong>Events URL</strong> and <strong>Secret</strong>.</p>
            </Step>

            <Step n={2} title="Here: save the CRM connection" state={crmOk ? 'done' : 'todo'} status={!setup.crmConnected ? 'Not connected' : setup.crmCheck?.ok === false ? 'Test failed' : setup.crmCheck?.ok ? 'Connected' : 'Saved, not tested'}>
              <p>
                <Link to="?tab=crm" className="font-medium text-violet-700 hover:underline">Settings → CRM</Link>: paste the Events URL and Secret, save, and press <strong>Test connection</strong>.
                WhatsApp works as soon as they are saved, even while lead sending is off.
              </p>
              {setup.crmCheck?.ok === false && <p className="text-red-700">Last test: {setup.crmCheck.message}</p>}
            </Step>

            <Step
              n={3}
              title="The list of messages goes to the CRM by itself"
              state={setup.messagesSync?.ok ? 'done' : setup.messagesSync ? 'todo' : 'info'}
              status={setup.messagesSync ? (setup.messagesSync.ok ? `${setup.messagesSync.count} messages synced` : 'Sync failed') : `${setup.messages.length} messages`}
            >
              <p>
                Each automation below appears in the CRM as a message (nothing else): when the connection is saved or tested, at every server start, every 6 hours, and when an automation changes.
                To sync right away: <Link to="?tab=crm" className="font-medium text-violet-700 hover:underline">Settings → CRM → Sync now</Link>.
              </p>
              {setup.messagesSync?.ok === false && <p className="text-red-700">Last try: {setup.messagesSync.message}</p>}
            </Step>

            <Step n={4} title="Add an automation for each message you need" state={setup.messages.length ? 'done' : 'todo'} status={`${setup.messages.length} automations`}>
              <p>
                <strong>New automation</strong> below: a name, <strong>when</strong> (an event such as “Customer asks for a login OTP”, “Booking confirmed”, “Refund completed”, or a time such as
                “2 days before slot start”) and <strong>only when</strong> (conditions). It starts switched off and appears in the CRM as a message with that name.
              </p>
            </Step>

            <Step n={5} title="In the CRM: a template for each automation" state="info">
              <p>
                Create the templates (CRM → Broadcasts → Templates, or Meta’s WhatsApp Manager) and wait for approval. Then in <strong>{CRM_MESSAGES_PATH}</strong> open each message, choose its
                template, match {'{{1}}'}, {'{{2}}'} … to the values, send a test and switch it on there. The CRM’s Setup guide tab walks through it.
              </p>
              <p className="text-xs text-slate-500">Login OTP: an <strong>Authentication</strong> template with a copy-code button. Updates and reminders: <strong>Utility</strong> (offers: Marketing).</p>
            </Step>

            <Step n={6} title="Switch the automations on here" state={live.length ? 'done' : 'todo'} status={`${live.length} on`}>
              <p>Both sides must be on: the automation here, and its message in the CRM.</p>
              <p>
                <strong>Login OTP:</strong> {setup.otpNote}{' '}
                {!setup.otpReady && 'Add an automation with “When: Customer asks for a login OTP” and switch it on (only one can be on).'}
              </p>
            </Step>

            <Step n={7} title="Check what was sent" state="info">
              <p>“Sent by automations” below shows this side (including messages not sent on purpose, e.g. no WhatsApp consent). The CRM’s Send log shows delivery and read status.</p>
            </Step>
          </ol>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">Messages the CRM knows about (one per automation)</p>
            <ul className="space-y-2">
              {setup.messages.length === 0 && <li className="rounded-2xl bg-zinc-50 px-4 py-3 text-sm text-slate-500 dark:bg-white/[0.04]">None yet: add an automation below.</li>}
              {setup.messages.map((m) => (
                <li key={m.key} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-zinc-50 px-4 py-3 text-sm dark:bg-white/[0.04]">
                  <span>
                    <span className="font-medium text-slate-800">{m.label}</span>
                    <span className="ml-2 font-mono text-xs text-slate-400">{m.key}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge tone="neutral">{SOURCE_LABEL[m.source]}</Badge>
                    <Badge tone={m.on ? 'success' : 'neutral'} dot>{m.on ? 'On here' : 'Off here'}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <details className="rounded-2xl bg-zinc-50 dark:bg-white/[0.04]">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-800 dark:text-white">A message did not arrive?</summary>
            <ul className="space-y-1.5 px-4 pb-4 text-sm text-slate-600 dark:text-slate-300">
              <li><strong>“WhatsApp is sent through Sculpx CRM, which is not connected”</strong>: save the Events URL and Secret in Settings → CRM.</li>
              <li><strong>“The customer did not agree to WhatsApp messages”</strong>: they did not tick the WhatsApp box; turn off “Only customers who agreed” on the automation if it is a service message.</li>
              <li><strong>EVENT_NOT_SET_UP / EVENT_DISABLED</strong>: in the CRM, choose a template for the message and switch it on.</li>
              <li><strong>MISSING_VARIABLES</strong>: in the CRM, the template uses a value this message does not have; match it to another value.</li>
              <li><strong>UNAUTHORIZED</strong>: the secret here is not the CRM’s current one; paste it again (or make a new one in the CRM).</li>
              <li><strong>NOT_ON_WHATSAPP</strong>: the customer’s number has no WhatsApp.</li>
              <li>Customers see “Could not send the OTP right now”: no “Customer asks for a login OTP” automation is on here, its message has no template or is off in the CRM, or the CRM is not connected.</li>
            </ul>
          </details>
        </CardBody>
      )}
    </Card>
  )
}
