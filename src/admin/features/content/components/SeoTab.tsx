import { useState } from 'react'
import { Badge, Card, DataTable, SegmentedControl, type Column } from '@/admin/components/ui'
import { ROW_CARDS } from '@/admin/components/ui/pillStyles'
import { useSeoRows, type SeoGroup, type SeoRow } from '../seoRows'
import { SeoFormModal } from './SeoFormModal'

const GROUPS: { value: SeoGroup; label: string }[] = [
  { value: 'pages', label: 'Pages' },
  { value: 'theatres', label: 'Theatres' },
  { value: 'celebrations', label: 'Celebrations' },
  { value: 'entertainment', label: 'Entertainment' },
]

function Status({ row }: { row: SeoRow }) {
  if (row.title && row.description) return <Badge tone="success">Filled in</Badge>
  if (row.title || row.description) return <Badge tone="warning">{row.title ? 'No description' : 'No title'}</Badge>
  return <Badge tone="neutral">Built-in text</Badge>
}

const COLUMNS: Column<SeoRow>[] = [
  { key: 'name', header: 'Page', className: 'min-w-[11rem]', cell: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="font-mono text-xs text-slate-500">{r.path}</p></div> },
  {
    key: 'text',
    header: 'Title and description',
    hideOnMobile: true,
    cell: (r) => (
      <div className="max-w-xl">
        <p className={`line-clamp-1 ${r.title ? 'text-slate-800' : 'text-slate-400'}`}>{r.title || r.fallback.title}</p>
        <p className="line-clamp-1 text-xs text-slate-500">{r.description || r.fallback.description}</p>
      </div>
    ),
  },
  { key: 'status', header: 'Status', align: 'right', cell: (r) => <Status row={r} /> },
]

/** Search-result title and description of every page of the website, in one list. */
export function SeoTab() {
  const { rows, error, refetch } = useSeoRows()
  const [group, setGroup] = useState<SeoGroup>('pages')
  const [editing, setEditing] = useState<SeoRow | null>(null)
  const inGroup = (g: SeoGroup) => rows?.filter((r) => r.group === g)

  return (
    <Card className="border-0 bg-transparent shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
        <p className="max-w-2xl text-sm text-slate-600">The title and description each page shows in Google. Select a page to change them. Blog posts have their own in the blog editor.</p>
        <SegmentedControl label="Pages" value={group} onChange={setGroup} options={GROUPS.map((g) => ({ ...g, label: rows ? `${g.label} (${inGroup(g.value)!.length})` : g.label }))} />
      </div>
      <div className={ROW_CARDS}>
        <DataTable columns={COLUMNS} rows={inGroup(group)} rowKey={(r) => r.path} loading={!rows && !error} error={rows ? undefined : error} onRetry={refetch} onRowClick={setEditing} />
      </div>
      <SeoFormModal row={editing} onClose={() => setEditing(null)} />
    </Card>
  )
}
