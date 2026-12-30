import { useState } from 'react'
import { EmptyState } from '@/admin/components/ui'
import { cn } from '@/admin/lib/utils/cn'
import type { ReportCell, ReportCellType, ReportTable } from '../types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const NUMERIC: ReportCellType[] = ['int', 'money', 'percent']

function formatCell(value: ReportCell | undefined, type: ReportCellType = 'text'): string {
  if (value === null || value === undefined || value === '') return ''
  if (type === 'date' || type === 'datetime') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(String(value)) // plain venue time: no timezone shift
    return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}${m[4]}` : String(value)
  }
  if (type === 'text' || typeof value !== 'number') return String(value)
  if (type === 'percent') return `${value}%`
  const text = value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: type === 'money' && value % 1 ? 2 : 0 })
  return type === 'money' ? `₹${text}` : text
}

/** Neighbouring columns of one group, for the heading row above them. */
function headingGroups(columns: ReportTable['columns']) {
  const groups: { name?: string; span: number }[] = []
  for (const { group } of columns) {
    const last = groups[groups.length - 1]
    if (last && last.name === group) last.span += 1
    else groups.push({ name: group, span: 1 })
  }
  return groups
}

function TableView({ table }: { table: ReportTable }) {
  const { columns, rows, totals, rowCount } = table
  const groups = columns.some((c) => c.group) ? headingGroups(columns) : null
  const align = (type?: ReportCellType) => (type && NUMERIC.includes(type) ? 'text-right tabular-nums' : 'text-left')

  if (!rowCount) return <EmptyState title="No bookings for these dates" />
  return (
    <>
      <div className="max-h-[560px] overflow-auto rounded-2xl border border-slate-200">
        <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-[13px] text-slate-700">
          <thead className="sticky top-0 z-[2] bg-slate-100 text-xs text-slate-500">
            {groups && (
              <tr>
                {groups.map((g, i) => (
                  <th key={i} colSpan={g.span} className={cn('px-3 pt-2 text-center font-semibold text-slate-800', g.name && 'border-l border-slate-200')}>{g.name}</th>
                ))}
              </tr>
            )}
            <tr>
              {columns.map((c, i) => (
                <th key={i} scope="col" className={cn('border-b border-slate-200 px-3 py-2 font-semibold', align(c.type), i === 0 && 'sticky left-0 bg-slate-100')}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {columns.map((c, i) => (
                  <td key={i} className={cn('max-w-[280px] truncate border-b border-slate-100 px-3 py-2', align(c.type), i === 0 && 'sticky left-0 z-[1] bg-white font-medium')}>{formatCell(row[i], c.type)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {totals && (
            <tfoot className="sticky bottom-0 z-[2] bg-slate-100 font-semibold text-slate-900">
              <tr>
                {columns.map((c, i) => (
                  <td key={i} className={cn('px-3 py-2.5', align(c.type), i === 0 && 'sticky left-0 bg-slate-100')}>{formatCell(totals[i], c.type)}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {rowCount > rows.length && (
        <p className="mt-2 text-xs text-slate-500">Showing the first {rows.length} of {rowCount.toLocaleString('en-IN')} rows. The Excel file has all of them.</p>
      )}
    </>
  )
}

/** A report's tables, one tab each. */
export function ReportTables({ tables }: { tables: ReportTable[] }) {
  const [picked, setPicked] = useState('')
  const table = tables.find((t) => t.key === picked) ?? tables[0]
  if (!table) return null
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Report table" className="flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1">
        {tables.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={t.key === table.key}
            onClick={() => setPicked(t.key)}
            className={cn('focus-ring rounded-xl px-3 py-1.5 text-sm font-medium transition-colors', t.key === table.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}
          >
            {t.title}
          </button>
        ))}
      </div>
      {table.note && <p className="text-xs text-slate-500">{table.note}</p>}
      <TableView key={table.key} table={table} />
    </div>
  )
}
