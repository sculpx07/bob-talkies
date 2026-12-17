import { AUTOMATION_SKIN, PILL_BUTTON, PILL_SECONDARY, ROW_CARDS, SOFT_HEADER } from '@/admin/components/ui/pillStyles'
import { useState } from 'react'
import { Pencil, Plus, Send, Trash2, Zap } from 'lucide-react'
import {
  Badge, Button, Card, CardBody, CardHeader, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, LoadingBlock, Modal, Switch, useToast,
} from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { saveProblems } from '../notifications/labels'
import { useAutomations, useDeleteRule, useTestRule, useUpdateRule } from './api'
import { conditionText, SUBJECT_LABELS, triggerText } from './labels'
import { RuleEditor } from './RuleEditor'
import { RuleLog } from './RuleLog'
import { WhatsappSetupGuide } from './WhatsappSetupGuide'
import type { MessageRule, RuleOptions } from './types'

function RuleRow({ rule, options, canEdit, onEdit, onTest, onDelete }: {
  rule: MessageRule; options: RuleOptions; canEdit: boolean; onEdit: () => void; onTest: () => void; onDelete: () => void
}) {
  const toast = useToast()
  const update = useUpdateRule()
  const stats = rule.last30Days
  return (
    <li className="flex flex-wrap items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-900">{rule.label}</span>
          <Badge tone="neutral">{SUBJECT_LABELS[rule.subject]}</Badge>
          {rule.category === 'marketing' && <Badge tone="warning">Marketing</Badge>}
        </div>
        <p className="text-sm text-slate-600">{triggerText(rule, options)}</p>
        {rule.conditions.length > 0 && (
          <p className="text-xs text-slate-500">Only when {rule.conditions.map((c) => conditionText(c, rule.subject, options)).join(' and ')}</p>
        )}
        <p className="mt-0.5 font-mono text-[11px] text-slate-400">{rule.key}</p>
        <p className="mt-0.5 text-xs text-slate-500">Last 30 days: {stats.sent} sent{stats.failed ? ` · ${stats.failed} failed` : ''}{stats.skipped ? ` · ${stats.skipped} not sent` : ''}</p>
      </div>
      <div className="flex items-center gap-1">
        <Switch
          checked={rule.enabled}
          disabled={!canEdit || update.isPending}
          onChange={(enabled) => update.mutate({ id: rule.id, body: { enabled } }, { onError: (err) => toast.error('Could not change it', saveProblems(err)) })}
          label={<span className="sr-only">{rule.label} on or off</span>}
        />
        <IconButton label="Send a test" onClick={onTest}><Send className="h-4 w-4" /></IconButton>
        {canEdit && <IconButton label="Edit" onClick={onEdit}><Pencil className="h-4 w-4" /></IconButton>}
        {canEdit && <IconButton label="Delete" onClick={onDelete}><Trash2 className="h-4 w-4" /></IconButton>}
      </div>
    </li>
  )
}

function TestDialog({ rule, onClose }: { rule: MessageRule | null; onClose: () => void }) {
  const toast = useToast()
  const test = useTestRule()
  const [to, setTo] = useState('')
  return (
    <Modal
      open={Boolean(rule)}
      onOpenChange={(o) => !o && onClose()}
      size="sm"
      title={`Test: ${rule?.label ?? ''}`}
      description="Sends it now with example values, through Sculpx CRM, with the template chosen there."
      footer={
        <>
          <Button variant="secondary" className={PILL_SECONDARY} onClick={onClose}>Close</Button>
          <Button
            className={PILL_BUTTON}
            leftIcon={<Send className="h-4 w-4" />}
            loading={test.isPending}
            disabled={to.trim().length < 10}
            onClick={() => rule && test.mutate({ id: rule.id, to: to.trim() }, {
              onSuccess: (r) => (r.ok ? toast.success('Test sent', r.message) : toast.error('Not sent', r.message)),
              onError: (err) => toast.error('Test failed', errorMessage(err)),
            })}
          >
            Send test
          </Button>
        </>
      }
    >
      <Input className="!h-11 !rounded-xl !border-slate-200 !bg-slate-50/70 !shadow-none" aria-label="Mobile number" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Mobile, e.g. 9876543210" inputMode="tel" />
    </Modal>
  )
}

/**
 * Settings → WhatsApp automations: messages staff add without code. Each one is listed in
 * Sculpx CRM, where its template is chosen.
 */
export function AutomationsPanel({ canEdit }: { canEdit: boolean }) {
  const toast = useToast()
  const query = useAutomations()
  const remove = useDeleteRule()
  const [editing, setEditing] = useState<MessageRule | null>(null)
  const [creating, setCreating] = useState(false)
  const [testing, setTesting] = useState<MessageRule | null>(null)
  const [deleting, setDeleting] = useState<MessageRule | null>(null)

  if (query.isLoading) return <LoadingBlock />
  if (query.error || !query.data) return <ErrorState error={query.error} retry={() => query.refetch()} />
  const { rules, options, setup } = query.data

  return (
    <div className={`space-y-6 ${AUTOMATION_SKIN}`}>
      <WhatsappSetupGuide setup={setup} />
      <Card>
        <CardHeader
          title="WhatsApp automations"
          description="Every WhatsApp message this website sends: login OTP, booking updates, reminders, review requests … Each is sent by Sculpx CRM with the template chosen for it there (Lead Sources → Connected apps → WhatsApp messages)."
          actions={canEdit && <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>New automation</Button>}
        />
        <CardBody>
          {rules.length === 0 ? (
            <EmptyState
              icon={<Zap className="h-6 w-6" />}
              title="No automations yet"
              description="For example: “Invoice reminder”, 2 days before the slot, only when a balance is due."
              action={canEdit && <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>New automation</Button>}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {rules.map((r) => (
                <RuleRow key={r.id} rule={r} options={options} canEdit={canEdit} onEdit={() => setEditing(r)} onTest={() => setTesting(r)} onDelete={() => setDeleting(r)} />
              ))}
            </ul>
          )}
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">
            Steps for a new message: 1. add it here (it starts off) · 2. create its template in WhatsApp Manager and wait for approval · 3. choose the template in the CRM and send a test · 4. switch it on here.
          </p>
        </CardBody>
      </Card>

      <Card className="!border-0 !bg-transparent !shadow-none">
        <CardHeader className={`${SOFT_HEADER} !px-1 !pt-1`} title="Sent by automations" description="Each automation sends once per booking / enquiry / refund. Failed ones are tried again 3 more times." />
        <CardBody className="!p-0"><div className={`${ROW_CARDS} [&_select]:!h-12 [&_select]:!rounded-full [&_select]:!border-transparent [&_select]:!bg-white [&_select]:!px-5 [&_select]:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.25)]`}><RuleLog rules={rules} /></div></CardBody>
      </Card>

      <RuleEditor open={creating || Boolean(editing)} onOpenChange={(o) => { if (!o) { setCreating(false); setEditing(null) } }} rule={editing} options={options} />
      <TestDialog rule={testing} onClose={() => setTesting(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this automation?"
        description={`${deleting?.label ?? ''} stops being sent. Messages already sent stay in the log.`}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { toast.success('Automation deleted'); setDeleting(null) },
          onError: (err) => toast.error('Could not delete it', errorMessage(err)),
        })}
      />
    </div>
  )
}
