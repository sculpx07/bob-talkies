import { useState } from 'react'
import { ArrowRight, History } from 'lucide-react'
import { Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingBlock, Pagination } from '@/admin/components/ui'
import { formatDateTime, timeAgo } from '@/admin/lib/utils/date'
import { useSettingHistory } from '../api'
import { formatSettingValue, settingLabel } from '../labels'

const initials = (name?: string) => (name ?? '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

/** Every saved settings change, newest first, as a timeline: who, when, and each setting from → to. */
export function HistoryTab() {
  const [page, setPage] = useState(1)
  const history = useSettingHistory(page)
  const entries = history.data?.history

  return (
    <>
      <Card>
        <CardHeader icon={<History />} title="Change history" description="Who changed which setting, from what to what." />
        <CardBody>
          {history.isLoading ? <LoadingBlock /> : history.error ? <ErrorState error={history.error} retry={() => history.refetch()} /> : !entries?.length ? (
            <EmptyState icon={<History className="h-5 w-5" />} title="No changes yet" description="Saved changes appear here." />
          ) : (
            <ol className="relative">
              {entries.map((h, i) => (
                <li key={h.id} className="relative flex gap-4 pb-8 last:pb-0">
                  {i < entries.length - 1 && <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-11 -ml-px border-l-2 border-dashed border-violet-200 dark:border-violet-400/30" />}
                  <span className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700 ring-4 ring-white dark:bg-violet-500/25 dark:text-violet-200 dark:ring-[#12172a]">{initials(h.changedBy?.name)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">{h.changedBy?.name ?? 'Someone'}</p>
                      <p className="text-xs text-slate-500" title={formatDateTime(h.createdAt)}>{timeAgo(h.createdAt)} · {formatDateTime(h.createdAt)}</p>
                    </div>
                    <ul className="mt-3 grid gap-2 xl:grid-cols-2">
                      {h.changes.map((c) => (
                        <li key={c.path} className="rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-white/[0.04]">
                          <p className="text-xs font-medium text-slate-500">{settingLabel(c.path)}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-rose-700 line-through decoration-rose-300 dark:bg-rose-500/15 dark:text-rose-300">{formatSettingValue(c.path, c.from)}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">{formatSettingValue(c.path, c.to)}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardBody>
      </Card>
      <div className="mt-4"><Pagination pagination={history.data?.pagination} onPageChange={setPage} /></div>
    </>
  )
}
