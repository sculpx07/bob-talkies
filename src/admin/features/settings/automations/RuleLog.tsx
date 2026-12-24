import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, DataTable, Pagination, Select, StatusBadge, useToast, type Column } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { STATUS } from '../notifications/labels'
import { useRetryRuleLog, useRuleLog } from './api'
import type { MessageRule, RuleLogEntry, RuleLogStatus } from './types'

const LOG_STATUSES = {
  ...STATUS,
  delivered: { label: 'Delivered', tone: 'success' },
  read: { label: 'Read', tone: 'success' },
} as const

/** What the automations sent (or did not, and why), newest first. */
export function RuleLog({ rules }: { rules: MessageRule[] }) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [rule, setRule] = useState('')
  const [status, setStatus] = useState<RuleLogStatus | ''>('')
  const query = useRuleLog({ page, limit: 15, ...(rule && { rule }), ...(status && { status }) })
  const retry = useRetryRuleLog()
  const names = Object.fromEntries(rules.map((r) => [r.id, r.label]))

  const columns: Column<RuleLogEntry>[] = [
    {
      key: 'message',
      header: 'Message',
      cell: (e) => (
        <span>
          <span className="font-medium text-slate-800">{names[e.rule] ?? e.ruleKey}</span>
          <span className="block text-xs text-slate-500">{e.subjectLabel || e.subjectType} · {e.to || '—'}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (e) => (
        <span>
          <StatusBadge status={e.deliveryStatus || e.status} map={LOG_STATUSES} />
          {e.error && <span className="mt-0.5 block max-w-xs text-xs text-slate-500">{e.error}</span>}
        </span>
      ),
    },
    { key: 'when', header: 'When', hideOnMobile: true, cell: (e) => <span className="text-xs text-slate-500">{formatDateTime(e.sentAt ?? e.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      // a login OTP is never sent again (its code is not kept): the customer asks for a new one
      cell: (e) => (e.status === 'failed' || e.status === 'skipped') && e.subjectType !== 'otp' && (
        <Button size="sm" variant="ghost" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} loading={retry.isPending && retry.variables === e.id}
          onClick={() => retry.mutate(e.id, { onSuccess: () => toast.success('Tried again'), onError: (err) => toast.error('Could not send it', errorMessage(err)) })}>
          Send again
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="w-60">
          <Select aria-label="Automation" value={rule} onChange={(e) => { setRule(e.target.value); setPage(1) }} placeholder="All automations"
            options={rules.map((r) => ({ value: r.id, label: r.label }))} />
        </div>
        <div className="w-40">
          <Select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value as RuleLogStatus | ''); setPage(1) }} placeholder="Any status"
            options={(Object.keys(LOG_STATUSES) as RuleLogStatus[]).map((s) => ({ value: s, label: LOG_STATUSES[s].label }))} />
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={query.data?.entries ?? []}
        rowKey={(e) => e.id}
        loading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        empty={<p className="py-6 text-center text-sm text-slate-500">Nothing sent yet.</p>}
        skeletonRows={3}
      />
      {(query.data?.pagination.totalPages ?? 0) > 1 && <Pagination pagination={query.data?.pagination} onPageChange={setPage} />}
    </div>
  )
}
