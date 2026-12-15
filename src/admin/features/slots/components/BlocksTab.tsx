import { useState } from 'react'
import { CalendarX2, Plus, Trash2 } from 'lucide-react'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Pagination, ROW_CARD, Select, Skeleton, SoftHeader, useToast } from '@/admin/components/ui'
import { useDisclosure, useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { formatDate, formatTime, todayISO } from '@/admin/lib/utils/date'
import { useDeleteBlock, useSlotBlocks } from '../api'
import type { SlotBlock, TheatreRef } from '../types'
import { BlockFormModal } from './BlockFormModal'
import { Can } from '@/admin/auth/guards'
import { PERMISSIONS } from '@/admin/types/permissions'

function DateTile({ iso, tone }: { iso: string; tone: string }) {
  const d = parseISO(iso)
  return (
    <span className={cn('flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl leading-none', tone)}>
      <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">{format(d, 'MMM')}</span>
      <span className="mt-1 text-xl font-bold">{format(d, 'd')}</span>
    </span>
  )
}

const days = (b: SlotBlock) => differenceInCalendarDays(parseISO(b.endDate), parseISO(b.startDate)) + 1

/** Blocks affecting a theatre: its own and the all-theatre ones. */
export function BlocksTab({ theatre }: { theatre: TheatreRef }) {
  const toast = useToast()
  const [range, setRange] = useState<'upcoming' | 'all'>('upcoming')
  const [page, setPage] = useState(1)
  const blocks = useSlotBlocks({ theatre: theatre.id, startDate: range === 'upcoming' ? todayISO() : undefined, page })
  const remove = useDeleteBlock()
  const add = useDisclosure()
  const confirmDelete = useDisclosureWith<SlotBlock>()

  const doDelete = () => {
    if (!confirmDelete.item) return
    remove.mutate(confirmDelete.item.id, {
      onSuccess: () => { toast.success('Block removed: those dates can be booked again'); confirmDelete.close() },
      onError: (err) => toast.error('Could not remove the block', errorMessage(err)),
    })
  }

  const header = (
    <SoftHeader
      icon={<CalendarX2 />}
      tone="rose"
      title="Blocked dates"
      description={`Blocks for ${theatre.name}, plus those for all theatres.`}
      actions={
        <>
          <div className="w-40">
            <Select className="!rounded-full !border !border-zinc-200/80 !bg-white !px-5 !text-[13px] !font-medium !shadow-none dark:!border-white/10 dark:!bg-[#12172a]" aria-label="Which blocks" value={range} onChange={(e) => { setRange(e.target.value as 'upcoming' | 'all'); setPage(1) }} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'all', label: 'All, incl. past' }]} />
          </div>
          <Can permission={PERMISSIONS.SLOTS_EDIT}><Button className="!h-11 !px-6 !text-sm" leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Block dates</Button></Can>
        </>
      }
    />
  )

  return (
    <div>
      {header}
      {blocks.error ? <ErrorState error={blocks.error} retry={() => blocks.refetch()} /> : blocks.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[1, 2].map((i) => <Skeleton key={i} className="h-28 !rounded-[28px]" />)}</div>
      ) : !blocks.data?.blocks.length ? (
        <EmptyState icon={<CalendarX2 className="h-5 w-5" />} title={range === 'upcoming' ? 'No upcoming blocks' : 'No blocks'} description="Every slot can be booked." />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {blocks.data.blocks.map((b) => (
            <div key={b.id} className={cn(ROW_CARD, 'flex items-start gap-4')}>
              <DateTile iso={b.startDate} tone="bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900 dark:text-white">
                  {formatDate(b.startDate)}{b.endDate !== b.startDate && <> – {formatDate(b.endDate)}</>}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {days(b) > 1 && <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">{days(b)} days</span>}
                  {!b.theatre
                    ? <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">All theatres</span>
                    : <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">{b.theatre.name} · {b.slot ? `${formatTime(b.slot.startTime)} slot` : 'whole day'}</span>}
                </div>
                <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200">{b.reason}</p>
                <p className="mt-1 text-xs text-slate-400">Added by {b.createdBy?.name ?? '—'}</p>
              </div>
              <IconButton label="Remove block" onClick={() => confirmDelete.open(b)}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
        </div>
      )}
      <Pagination pagination={blocks.data?.pagination} onPageChange={setPage} />

      <BlockFormModal open={add.isOpen} onOpenChange={add.setOpen} theatre={theatre} />
      <ConfirmDialog
        open={confirmDelete.isOpen}
        onOpenChange={(o) => !o && confirmDelete.close()}
        title="Remove this block?"
        description="Those dates become bookable again."
        confirmLabel="Remove block"
        tone="danger"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
    </div>
  )
}
