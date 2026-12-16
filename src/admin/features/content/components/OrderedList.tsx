import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Badge, ErrorState, IconButton, LoadingBlock, Menu, type MenuItem } from '@/admin/components/ui'

/** One row of an ordered content list. */
export interface OrderedRow {
  id: string
  isActive: boolean
}

/**
 * A short list shown in website order, with move up / down, show / hide, edit
 * and delete. Used for celebrations and Instagram reels.
 */
export function OrderedList<T extends OrderedRow>({
  items, loading, error, onRetry, empty, renderItem, onEdit, onToggle, onDelete, onMove, canEdit, canDelete, busy,
}: {
  items: T[] | undefined
  loading: boolean
  error: unknown
  onRetry: () => void
  empty: ReactNode
  renderItem: (item: T) => ReactNode
  onEdit: (item: T) => void
  onToggle: (item: T) => void
  onDelete: (item: T) => void
  /** new order of the whole list */
  onMove: (items: T[]) => void
  canEdit: boolean
  canDelete: boolean
  /** disables reordering while a save is running */
  busy?: boolean
}) {
  if (loading) return <LoadingBlock />
  if (error) return <ErrorState error={error} retry={onRetry} />
  if (!items?.length) return <>{empty}</>

  const move = (from: number, to: number) => {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onMove(next)
  }

  const actions = (item: T): MenuItem[] => [
    { label: canEdit ? 'Edit' : 'View', icon: <Pencil />, onSelect: () => onEdit(item) },
    ...(canEdit ? [{ label: item.isActive ? 'Hide from website' : 'Show on website', icon: item.isActive ? <EyeOff /> : <Eye />, onSelect: () => onToggle(item) }] : []),
    ...(canDelete ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => onDelete(item) }] : []),
  ]

  return (
    <ol className="divide-y divide-slate-100">
      {items.map((item, i) => (
        <li key={item.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60">
          <span className="w-6 shrink-0 text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
          <button type="button" onClick={() => onEdit(item)} className="focus-ring flex min-w-0 flex-1 items-center gap-3 rounded-md text-left">
            {renderItem(item)}
          </button>
          {!item.isActive && <Badge dot>Hidden</Badge>}
          {canEdit && (
            <div className="flex shrink-0">
              <IconButton label="Move up" size="sm" disabled={busy || i === 0} onClick={() => move(i, i - 1)}><ArrowUp className="h-4 w-4" /></IconButton>
              <IconButton label="Move down" size="sm" disabled={busy || i === items.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="h-4 w-4" /></IconButton>
            </div>
          )}
          <Menu items={actions(item)} trigger={<IconButton label="Actions"><MoreHorizontal className="h-4 w-4" /></IconButton>} />
        </li>
      ))}
    </ol>
  )
}
