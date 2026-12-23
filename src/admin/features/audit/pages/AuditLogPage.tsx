import { useState } from 'react'
import { ScrollText } from 'lucide-react'
import { PageHeader } from '@/admin/components/layout/PageHeader'
import { Badge, Button, Card, DataTable, EmptyState, Input, Modal, Pagination, SearchInput, Select, type Column } from '@/admin/components/ui'
import { PILL_SEARCH, PILL_SELECT } from '@/admin/components/ui/pillStyles'
import { useUrlFilters } from '@/admin/hooks/useUrlFilters'
import { formatDateTime } from '@/admin/lib/utils/date'
import { useStaffOptions } from '@/admin/features/users/api'
import { useAuditLog } from '../api'
import type { AuditEntry } from '../types'
import { ACTIONS, fieldName, showValue, summary, words } from '../utils'

const ACTION_OPTIONS = Object.entries(ACTIONS).map(([value, a]) => ({ value, label: a.label }))

const who = (e: AuditEntry) => e.actorName || e.actorEmail || 'Unknown'

const COLUMNS: Column<AuditEntry>[] = [
  { key: 'createdAt', header: 'When', sortable: true, className: 'whitespace-nowrap', cell: (e) => formatDateTime(e.createdAt) },
  {
    key: 'actor',
    header: 'Who',
    cell: (e) => (
      <>
        <p className="font-medium text-slate-900">{who(e)}</p>
        {e.actorRole && <p className="text-xs text-slate-400">{e.actorRole}</p>}
      </>
    ),
  },
  { key: 'action', header: 'Action', cell: (e) => <Badge tone={ACTIONS[e.action]?.tone}>{ACTIONS[e.action]?.label ?? e.action}</Badge> },
  {
    key: 'what',
    header: 'What',
    className: 'max-w-[24rem]',
    cell: (e) => (
      <button type="button" className="focus-ring max-w-full truncate rounded text-left hover:text-violet-700" title="View details">
        {summary(e) === '—' ? 'View details' : summary(e)}
      </button>
    ),
  },
  { key: 'ip', header: 'IP address', hideOnMobile: true, cell: (e) => e.ip || '—' },
]

/** One entry in full: every record it touched, with old and new values. */
function EntryDetails({ entry }: { entry: AuditEntry }) {
  return (
    <div className="space-y-5 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {[
          ['Who', `${who(entry)}${entry.actorEmail && entry.actorName ? ` (${entry.actorEmail})` : ''}`],
          ['Role', entry.actorRole || '—'],
          ['IP address', entry.ip || '—'],
          ['Device', entry.userAgent || '—'],
          ['Request', entry.method ? `${entry.method} ${entry.path} · ${entry.status}` : '—'],
        ].map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-slate-400">{label}</dt>
            <dd className="break-all text-slate-700">{value}</dd>
          </div>
        ))}
      </dl>

      {entry.changes.map((change, i) => (
        <section key={`${change.entityId}-${i}`}>
          <h3 className="mb-2 font-semibold text-slate-900">
            {words(change.entity)} {change.label && `“${change.label}”`}
            <span className="ml-2 text-xs font-normal text-slate-400">{ACTIONS[change.op].label}</span>
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th scope="col" className="px-3 py-2">Field</th><th scope="col" className="px-3 py-2">Before</th><th scope="col" className="px-3 py-2">After</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {change.fields.map((f) => (
                  <tr key={f.path}>
                    <td className="px-3 py-2 text-slate-500">{fieldName(f.path)}</td>
                    <td className="break-all px-3 py-2 text-slate-500">{showValue(f.from)}</td>
                    <td className="break-all px-3 py-2 text-slate-900">{showValue(f.to)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {!entry.changes.length && <p className="text-slate-500">No field values were recorded for this action.</p>}
    </div>
  )
}

/** Audit log: what staff did, when and from where. Read only. */
export default function AuditLogPage() {
  const [f, setFilters, reset] = useUrlFilters({ page: 1, search: '', actor: '', action: '', area: '', from: '', to: '', sort: '-createdAt' })
  const staff = useStaffOptions()
  const [open, setOpen] = useState<AuditEntry | null>(null)
  const query = useAuditLog({
    page: f.page,
    limit: 25,
    sort: f.sort,
    search: f.search || undefined,
    actor: f.actor || undefined,
    action: f.action || undefined,
    area: f.area || undefined,
    from: f.from || undefined,
    to: f.to || undefined,
  })
  const hasFilters = Boolean(f.search || f.actor || f.action || f.area || f.from || f.to)

  return (
    <>
      <PageHeader title="Audit log" description="Who did what and when. Entries cannot be edited or deleted here." />

      <div className="flex flex-wrap items-center gap-3 px-1 pb-4">
        <SearchInput className={`${PILL_SEARCH} sm:!w-64`} value={f.search} onChange={(search) => setFilters({ search })} placeholder="Name, record or IP" />
        <div className="w-44"><Select className={PILL_SELECT} aria-label="Staff member" value={f.actor} onChange={(e) => setFilters({ actor: e.target.value })} placeholder="Anyone" options={(staff.data ?? []).map((u) => ({ value: u.id, label: u.name }))} /></div>
        <div className="w-48"><Select className={PILL_SELECT} aria-label="Action" value={f.action} onChange={(e) => setFilters({ action: e.target.value })} placeholder="Any action" options={ACTION_OPTIONS} /></div>
        <div className="w-44"><Select className={PILL_SELECT} aria-label="Area" value={f.area} onChange={(e) => setFilters({ area: e.target.value })} placeholder="Any area" options={(query.data?.areas ?? []).map((a) => ({ value: a, label: words(a) }))} /></div>
        <div className="w-40"><Input type="date" aria-label="From date" value={f.from} max={f.to || undefined} onChange={(e) => setFilters({ from: e.target.value })} /></div>
        <div className="w-40"><Input type="date" aria-label="To date" value={f.to} min={f.from || undefined} onChange={(e) => setFilters({ to: e.target.value })} /></div>
        {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>Clear filters</Button>}
      </div>

      <Card className="overflow-hidden">
        <DataTable
          columns={COLUMNS}
          rows={query.data?.entries}
          rowKey={(e) => e.id}
          loading={query.isLoading || query.isPlaceholderData}
          error={query.error}
          onRetry={() => query.refetch()}
          sort={f.sort}
          onSortChange={(sort) => setFilters({ sort })}
          onRowClick={setOpen}
          empty={<EmptyState icon={<ScrollText className="h-5 w-5" />} title={hasFilters ? 'Nothing matches' : 'Nothing recorded yet'} />}
        />
      </Card>
      <Pagination pagination={query.data?.pagination} onPageChange={(page) => setFilters({ page })} />

      <Modal
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open ? (ACTIONS[open.action]?.label ?? open.action) : ''}
        description={open ? formatDateTime(open.createdAt) : undefined}
        size="lg"
      >
        {open && <EntryDetails entry={open} />}
      </Modal>
    </>
  )
}
