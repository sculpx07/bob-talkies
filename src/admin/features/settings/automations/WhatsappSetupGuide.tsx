import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown } from 'lucide-react'
import { Badge, Card, CardBody, CardHeader } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import type { WhatsappSetup } from './types'

type State = 'done' | 'todo' | 'info'

function Step({ n, title, state, status, children }: { n: number; title: string; state: State; status?: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
          state === 'done' ? 'bg-emerald-500 text-white' : state === 'todo' ? 'bg-amber-100 text-amber-700' : 'bg-violet-50 text-violet-700'
        )}
      >
        {state === 'done' ? <Check className="h-4 w-4" /> : n}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5 pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
          {status && <Badge tone={state === 'done' ? 'success' : 'warning'}>{status}</Badge>}
        </div>
        <div className="space-y-1.5 text-sm leading-relaxed text-slate-600">{children}</div>
      </div>
    </li>
  )
}

const CRM_MESSAGES_PATH = 'Lead Sources → Connected apps → (this website) → WhatsApp messages'
const SOURCE_LABEL = { login: 'Login', notifications: 'Notifications', automation: 'Automation' } as const

/**
 * How WhatsApp works here and where setup stands: every WhatsApp message is sent by Sculpx CRM,
 * from the WhatsApp number connected there, with the template chosen there for each message.
 */
export function WhatsappSetupGuide({ setup }: { setup: WhatsappSetup }) {
  const live = setup.messages.filter((m) => m.on)
  const crmOk = setup.crmConnected && setup.crmCheck?.ok !== false
  const allDone = crmOk && setup.otpViaWhatsapp && live.length > 0
  const [open, setOpen] = useState(!allDone)

  return (
    <Card>
      <CardHeader
        title="How WhatsApp works · setup guide"
        description="Every WhatsApp message from this website (login OTPs, booking messages, automations) is sent by Sculpx CRM, from the WhatsApp number connected there."
        actions={
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-1 text-sm font-medium text-violet-700 hover:underline">
            {open ? 'Hide' : 'Show'} <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
          </button>
        }
      />
      {open && (
        <CardBody className="space-y-5">
          <div className="rounded-lg bg-violet-50 px-4 py-3 text-sm leading-relaxed text-violet-950 ring-1 ring-violet-100">
            <p className="font-medium">How it works</p>
            <p>
              Something happens here (a customer asks for an OTP, a booking is confirmed, an automation is due) → this website asks the CRM to send that message, with every value
              it has (name, booking number, date, balance …) → the CRM sends it with the approved WhatsApp template chosen for it, and logs it. No WhatsApp keys are kept here.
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
                Login OTP, the booking messages and every automation below are sent to the CRM when the connection is saved or tested, at every server start, every 6 hours, and when an automation changes.
                To sync right away: <Link to="?tab=crm" className="font-medium text-violet-700 hover:underline">Settings → CRM → Sync now</Link>.
              </p>
              {setup.messagesSync?.ok === false && <p className="text-red-700">Last try: {setup.messagesSync.message}</p>}
            </Step>

            <Step n={4} title="In the CRM: a template for each message" state="info">
              <p>
                Create the templates (CRM → Broadcasts → Templates, or Meta’s WhatsApp Manager) and wait for approval. Then in <strong>{CRM_MESSAGES_PATH}</strong> open each message, choose its
                template, match {'{{1}}'}, {'{{2}}'} … to the values, send a test and switch it on there. The CRM’s Setup guide tab walks through it.
              </p>
              <p className="text-xs text-slate-500">Login OTP: an <strong>Authentication</strong> template with a copy-code button. Booking messages and automations: <strong>Utility</strong> (offers: Marketing).</p>
            </Step>

            <Step n={5} title="Login OTP by WhatsApp (automatic)" state={setup.otpViaWhatsapp && setup.crmConnected ? 'done' : 'todo'} status={setup.otpViaWhatsapp ? (setup.crmConnected ? 'On' : 'Waiting for the CRM') : 'Test mode'}>
              <p>{setup.otpNote}</p>
              <p>
                Nothing to switch on here: once the CRM connection is saved, login codes go out on WhatsApp with the “Login OTP” template chosen in the CRM.
                Until that template is on in the CRM, customers see “Could not send the OTP right now”.
              </p>
            </Step>

            <Step n={6} title="Switch messages on here" state={live.length ? 'done' : 'todo'} status={`${live.length} on`}>
              <p>
                Booking confirmed, payment received, reminder and cancelled: <Link to="?tab=notifications" className="font-medium text-violet-700 hover:underline">Settings → Notifications</Link>, WhatsApp switch on each message.
                Anything else (payment reminders, review requests, reschedule notices …): add an automation below. Both sides must be on: here, and the message in the CRM.
              </p>
            </Step>

            <Step n={7} title="Check what was sent" state="info">
              <p>“Sent by automations” below and Notifications → Recently sent show this side (including messages not sent on purpose, e.g. no WhatsApp consent). The CRM’s Send log shows delivery and read status.</p>
            </Step>
          </ol>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">Messages the CRM knows about</p>
            <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
              {setup.messages.map((m) => (
                <li key={m.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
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

          <details className="rounded-lg ring-1 ring-slate-200">
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-slate-800">A message did not arrive?</summary>
            <ul className="space-y-1.5 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
              <li><strong>“WhatsApp is sent through Sculpx CRM, which is not connected”</strong>: save the Events URL and Secret in Settings → CRM.</li>
              <li><strong>“The customer did not agree to WhatsApp messages”</strong>: they did not tick the WhatsApp box; turn off “Only customers who agreed” on the automation if it is a service message.</li>
              <li><strong>EVENT_NOT_SET_UP / EVENT_DISABLED</strong>: in the CRM, choose a template for the message and switch it on.</li>
              <li><strong>MISSING_VARIABLES</strong>: in the CRM, the template uses a value this message does not have; match it to another value.</li>
              <li><strong>UNAUTHORIZED</strong>: the secret here is not the CRM’s current one; paste it again (or make a new one in the CRM).</li>
              <li><strong>NOT_ON_WHATSAPP</strong>: the customer’s number has no WhatsApp.</li>
              <li>Customers see “Could not send the OTP right now”: the Login OTP message has no template or is off in the CRM, or the CRM is not connected.</li>
            </ul>
          </details>
        </CardBody>
      )}
    </Card>
  )
}
