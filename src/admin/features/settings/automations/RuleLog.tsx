import { useState } from 'react'
import { RotateCcw, Send } from 'lucide-react'
import { Button, Card, CardBody, CardHeader, ErrorState, LoadingBlock, Pagination, Select, StatusBadge, useToast } from '@/admin/components/ui'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDateTime } from '@/admin/lib/utils/date'
import { STATUS } from '../notifications/labels'
import type { LogStatus } from '../notifications/types'
import { useRetryRuleLog, useRuleLog } from './api'
import type { MessageRule } from './types'

/** What the automations sent (or did not, and why), newest first. */
export function RuleLog({ rules }: { rules: MessageRule[] }) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [rule, setRule] = useState('')
  const [status, setStatus] = useState<LogStatus | ''>('')
  const query = useRuleLog({ page, limit: 15, ...(rule && { rule }), ...(status && { status }) })
  const retry = useRetryRuleLog()
  const names = Object.fromEntries(rules.map((r) => [r.id, r.label]))

  return (
    <>
    <Card>
      <CardHeader icon={<Send />} title="Sent by automations" description="Each automation sends once per booking / enquiry / refund. Failed ones are tried again 3 more times." />
      <CardBody>
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="w-60">
          <Select aria-label="Automation" value={rule} onChange={(e) => { setRule(e.target.value); setPage(1) }} placeholder="All automations"
            options={rules.map((r) => ({ value: r.id, label: r.label }))} />
        </div>
        <div className="w-40">
          <Select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value as LogStatus | ''); setPage(1) }} placeholder="Any status"
            options={(Object.keys(STATUS) as LogStatus[]).map((s) => ({ value: s, label: STATUS[s].label }))} />
        </div>
      </div>
      {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? <LoadingBlock /> : !query.data?.entries.length ? (
        <p className="py-8 text-center text-sm text-slate-500">Nothing sent yet.</p>
      ) : (
        <ul className="space-y-3">
          {query.data.entries.map((e) => (
            <li key={e.id} className="grid items-center gap-x-4 gap-y-2 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(20,19,24,0.05),0_10px_28px_-16px_rgba(79,70,229,0.3)] dark:bg-white/[0.04] dark:shadow-none sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_10rem_auto] sm:px-5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-800 dark:text-white">{names[e.rule] ?? e.ruleKey}</span>
                <span className="block truncate text-xs text-slate-500">{e.subjectLabel || e.subjectType} · {e.to || '—'}</span>
              </span>
              <span className="min-w-0 space-y-1">
                <StatusBadge status={e.status} map={STATUS} />
                {e.error && <span className="block text-xs text-slate-500">{e.error}</span>}
              </span>
              <span className="text-xs text-slate-500">{formatDateTime(e.sentAt ?? e.createdAt)}</span>
              <span className="sm:text-right">
                {/* a login OTP is never sent again (its code is not kept): the customer asks for a new one */}
                {(e.status === 'failed' || e.status === 'skipped') && e.subjectType !== 'otp' && (
                  <Button size="sm" variant="ghost" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} loading={retry.isPending && retry.variables === e.id}
                    onClick={() => retry.mutate(e.id, { onSuccess: () => toast.success('Tried again'), onError: (err) => toast.error('Could not send it', errorMessage(err)) })}>
                    Send again
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
      </CardBody>
    </Card>
    {(query.data?.pagination.totalPages ?? 0) > 1 && <div className="mt-4"><Pagination pagination={query.data?.pagination} onPageChange={setPage} /></div>}
    </>
  )
}
