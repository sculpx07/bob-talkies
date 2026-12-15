import { useState } from 'react'
import { Clock, Filter, MessageCircle, Pencil, Plus, Send, Trash2, Zap } from 'lucide-react'
import { cn } from '@/admin/lib/utils/cn'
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
    <li className="flex flex-col gap-4 rounded-3xl bg-zinc-50 p-5 transition-colors hover:bg-zinc-100/70 dark:bg-white/[0.04] dark:hover:bg-white/[0.06]">
      <div className="flex items-start gap-3">
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', rule.enabled ? 'bg-violet-100 text-violet-600 dark:bg-violet-500/25 dark:text-violet-200' : 'bg-white text-slate-400 dark:bg-white/10')}><MessageCircle className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-slate-800 dark:text-white">{rule.label}</p>
          <p className="truncate font-mono text-[11px] text-slate-400">{rule.key}</p>
        </div>
        <Switch
          checked={rule.enabled}
          disabled={!canEdit || update.isPending}
          onChange={(enabled) => update.mutate({ id: rule.id, body: { enabled } }, { onError: (err) => toast.error('Could not change it', saveProblems(err)) })}
          label={<span className="sr-only">{rule.label} on or off</span>}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral">{SUBJECT_LABELS[rule.subject]}</Badge>
        {rule.category === 'marketing' && <Badge tone="warning">Marketing</Badge>}
      </div>

      <div className="flex-1 space-y-2 rounded-2xl bg-white p-4 dark:bg-white/[0.05]">
        <p className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />{triggerText(rule, options)}</p>
        {rule.conditions.length > 0 && (
          <p className="flex items-start gap-2.5 text-[13px] text-slate-500"><Filter className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />Only when {rule.conditions.map((c) => conditionText(c, rule.subject, options)).join(' and ')}</p>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <dl className="flex gap-5">
          <div><dt className="text-[11px] text-slate-400">Sent</dt><dd className="text-lg font-semibold leading-tight text-slate-800 dark:text-white">{stats.sent}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Failed</dt><dd className={cn('text-lg font-semibold leading-tight', stats.failed ? 'text-rose-600' : 'text-slate-800 dark:text-white')}>{stats.failed}</dd></div>
          <div><dt className="text-[11px] text-slate-400">Not sent</dt><dd className="text-lg font-semibold leading-tight text-slate-800 dark:text-white">{stats.skipped}</dd></div>
        </dl>
        <div className="flex shrink-0 items-center">
          <IconButton label="Send a test" onClick={onTest}><Send className="h-4 w-4" /></IconButton>
          {canEdit && <IconButton label="Edit" onClick={onEdit}><Pencil className="h-4 w-4" /></IconButton>}
          {canEdit && <IconButton label="Delete" onClick={onDelete}><Trash2 className="h-4 w-4" /></IconButton>}
        </div>
      </div>
      <p className="-mt-2 text-[11px] text-slate-400">Last 30 days</p>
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
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button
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
      <Input aria-label="Mobile number" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Mobile, e.g. 9876543210" inputMode="tel" />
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
    <div className="space-y-6">
      <WhatsappSetupGuide setup={setup} />
      <Card>
        <CardHeader
          icon={<Zap />}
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
            <ul className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {rules.map((r) => (
                <RuleRow key={r.id} rule={r} options={options} canEdit={canEdit} onEdit={() => setEditing(r)} onTest={() => setTesting(r)} onDelete={() => setDeleting(r)} />
              ))}
            </ul>
          )}
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {['Add it here (it starts off)', 'Create its template in WhatsApp Manager and wait for approval', 'Choose the template in the CRM and send a test', 'Switch it on here'].map((t, i) => (
              <li key={t} className="flex items-start gap-3 rounded-2xl bg-violet-50/70 p-4 text-[13px] leading-relaxed text-slate-600 dark:bg-violet-500/10 dark:text-slate-300">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-violet-700 shadow-sm dark:bg-white/10">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>

      <RuleLog rules={rules} />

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
