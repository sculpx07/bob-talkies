import { CalendarClock, CalendarDays, Clock, MoreHorizontal, Pencil, Plus, Tag, Trash2, Users } from 'lucide-react'
import { useAuth } from '@/admin/auth/AuthProvider'
import {
  Badge, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Menu, Skeleton, SoftHeader, Switch, useToast, type MenuItem,
} from '@/admin/components/ui'
import { useDisclosure, useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { errorMessage } from '@/admin/lib/api/errors'
import { cn } from '@/admin/lib/utils/cn'
import { formatTime } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { PERMISSIONS } from '@/admin/types/permissions'
import { useDeleteSlot, useSetSlotActive, useSlots } from '../api'
import type { Slot, TheatreRef } from '../types'
import { endsNextDay, formatDays, formatDuration, formatOfferDiscount, formatOfferWhen } from '../utils'
import { SlotFormModal } from './SlotFormModal'
import { Can } from '@/admin/auth/guards'

/** The daily slots of one theatre. */
export function SlotsTab({ theatre }: { theatre: TheatreRef }) {
  const toast = useToast()
  const { can } = useAuth()
  const slots = useSlots(theatre.id)
  const setActive = useSetSlotActive()
  const remove = useDeleteSlot()
  const add = useDisclosure()
  const edit = useDisclosureWith<Slot>()
  const confirmDelete = useDisclosureWith<Slot>()
  // option names in use, suggested when adding or editing a slot
  const optionNames = [...new Set((slots.data ?? []).map((s) => s.option).filter(Boolean))]

  const toggle = (s: Slot) =>
    setActive.mutate(
      { id: s.id, isActive: !s.isActive },
      {
        onSuccess: (saved) => toast.success(`Slot ${formatTime(saved.startTime)} ${saved.isActive ? 'activated' : 'deactivated'}`),
        onError: (err) => toast.error('Could not change the slot', errorMessage(err)),
      },
    )

  const doDelete = () => {
    const s = confirmDelete.item
    if (!s) return
    remove.mutate(s.id, {
      onSuccess: () => { toast.success('Slot deleted'); confirmDelete.close() },
      onError: (err) => { confirmDelete.close(); toast.error('Could not delete the slot', errorMessage(err)) },
    })
  }

  const renderSlot = (s: Slot) => {
    const guests = [
      s.minGuests != null && `min ${s.minGuests}`,
      s.maxGuests != null && `max ${s.maxGuests}`,
      s.includedGuests != null && `${s.includedGuests} included`,
      s.extraGuestPricePaise != null && `${formatPaise(s.extraGuestPricePaise)}/extra`,
    ].filter(Boolean).join(' · ')
    const ownPrice = s.weekdayPricePaise !== null || s.weekendPricePaise !== null
    const items: MenuItem[] = [{ label: 'Edit', icon: <Pencil />, onSelect: () => edit.open(s) }]
    if (can(PERMISSIONS.SLOTS_DELETE)) items.push({ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => confirmDelete.open(s) })
    const price = (paise: number | null) => (paise === null
      ? <span className="text-sm font-medium text-slate-400">Theatre price</span>
      : <span className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">{formatPaise(paise)}</span>)
    return (
      <div key={s.id} className={cn('flex h-full flex-col rounded-[24px] bg-white p-6 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] transition-opacity dark:bg-[#12172a] dark:shadow-none', !s.isActive && 'opacity-60')}>
        {/* when it runs, and the switch */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="whitespace-nowrap font-display text-xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
              {formatTime(s.startTime)} – {formatTime(s.endTime)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {formatDuration(s.durationMinutes)}{endsNextDay(s.startTime, s.endTime) && ' · ends next day'}{s.label && ` · ${s.label}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Switch checked={s.isActive} onChange={() => toggle(s)} disabled={setActive.isPending && setActive.variables?.id === s.id} />
            <Menu trigger={<IconButton label={`Actions for ${s.startTime} slot`}><MoreHorizontal className="h-4 w-4" /></IconButton>} items={items} />
          </div>
        </div>

        {s.option && (
          <p className="mt-3"><span className="inline-flex items-center rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-semibold text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-200">{s.option}{s.note && ` · ${s.note}`}</span></p>
        )}

        {/* prices: always weekday and weekend, so every card reads the same */}
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-violet-500" />Weekday</dt>
            <dd className="mt-1.5">{price(s.weekdayPricePaise)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />Weekend</dt>
            <dd className="mt-1.5">{price(s.weekendPricePaise)}</dd>
          </div>
        </dl>

        {/* the rest, as plain lines */}
        <ul className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-slate-500 dark:text-slate-400">
          <li className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1.5 dark:bg-white/[0.06]"><CalendarDays className="h-3.5 w-3.5 shrink-0" />{formatDays(s.daysOfWeek)}</li>
          <li className="inline-flex items-center gap-2 rounded-full bg-zinc-100 px-3 py-1.5 dark:bg-white/[0.06]"><Users className="h-3.5 w-3.5 shrink-0" />{guests || "Theatre's guests"}</li>
        </ul>

        {s.offer && (
          <div className="mt-auto pt-5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-emerald-50/80 px-4 py-3 text-[13px] dark:bg-emerald-500/10">
              <Tag className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <span className="font-semibold text-slate-800 dark:text-slate-100">{s.offer.label}</span>
              <Badge tone={s.offer.isActive ? 'success' : 'neutral'}>{s.offer.isActive ? formatOfferDiscount(s.offer) : 'Paused'}</Badge>
              <span className="w-full pl-6 text-xs text-slate-500 dark:text-slate-400">{formatOfferWhen(s.offer)}</span>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <SoftHeader
        icon={<CalendarClock />}
        tone="violet"
        title={`${theatre.name} slots`}
        description="Repeat every day they run. Active slots of the same option cannot overlap; slots of different options (e.g. the Vibe Hall's 3-hour party and 4-hour full hall) can, and a booking takes the overlapping ones off sale for that day."
        actions={<Can permission={PERMISSIONS.SLOTS_EDIT}><Button className="!h-11 !px-6 !text-sm" leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Add slot</Button></Can>}
      />
      {slots.error ? <ErrorState error={slots.error} retry={() => slots.refetch()} /> : slots.isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-56 !rounded-[28px]" />)}</div>
      ) : !slots.data?.length ? (
        <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="No slots yet" description="Add the time slots customers can book." action={<Can permission={PERMISSIONS.SLOTS_EDIT}><Button onClick={add.open}>Add slot</Button></Can>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">{[...slots.data.filter((s) => s.offer), ...slots.data.filter((s) => !s.offer)].map(renderSlot)}</div>
      )}

      <SlotFormModal open={add.isOpen} onOpenChange={add.setOpen} theatre={theatre} options={optionNames} />
      <SlotFormModal open={edit.isOpen} onOpenChange={(o) => !o && edit.close()} theatre={theatre} slot={edit.item ?? undefined} options={optionNames} />
      <ConfirmDialog
        open={confirmDelete.isOpen}
        onOpenChange={(o) => !o && confirmDelete.close()}
        title="Delete this slot?"
        description="It disappears from the schedule. Slots with upcoming bookings cannot be deleted; deactivate them instead."
        confirmLabel="Delete slot"
        tone="danger"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
    </div>
  )
}
