import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { MoreHorizontal, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import {
  Button, DateField, ConfirmDialog, EmptyState, ErrorState, FormField, IconButton, Input, Menu, Modal, ROW_CARD, Select, Skeleton, SoftHeader, useToast,
} from '@/admin/components/ui'
import { useDisclosure, useDisclosureWith } from '@/admin/hooks/useDisclosure'
import { format, parseISO } from 'date-fns'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatDate, todayISO } from '@/admin/lib/utils/date'
import { useDeleteSpecialDate, useSaveSpecialDate, useSpecialDates } from '../api'
import type { SpecialDate, TheatreRef } from '../types'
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

const TYPE_OPTIONS = [
  { value: 'high_demand', label: 'High demand' },
  { value: 'offer_date', label: 'Offer date' },
]

const schema = z.object({
  scope: z.enum(['all', 'theatre']),
  date: z.string().min(1, 'Pick a date'),
  type: z.enum(['high_demand', 'offer_date']),
  note: z.string().trim().max(200),
})
type FormValues = z.infer<typeof schema>

/** Create (any field) or edit (type and note only) a calendar marker. */
function SpecialDateModal({ open, onOpenChange, theatre, entry }: { open: boolean; onOpenChange: (o: boolean) => void; theatre: TheatreRef; entry?: SpecialDate }) {
  const toast = useToast()
  const save = useSaveSpecialDate()
  const [formError, setFormError] = useState('')
  const defaults = (): FormValues => ({
    scope: entry && !entry.theatre ? 'all' : 'theatre',
    date: entry?.date ?? todayISO(),
    type: entry?.type ?? 'high_demand',
    note: entry?.note ?? '',
  })
  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults() })

  useEffect(() => { if (open) { reset(defaults()); setFormError('') } }, [open, entry]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      await save.mutateAsync(entry
        ? { id: entry.id, type: v.type, note: v.note }
        : { theatre: v.scope === 'all' ? null : theatre.id, date: v.date, type: v.type, note: v.note })
      toast.success(entry ? 'Special date updated' : 'Special date added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, ['date', 'type', 'note'] as const).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={entry ? 'Edit special date' : 'Mark a special date'}
      description="Shown on the customer calendar."
      fields="plain"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
          <Button onClick={submit} loading={isSubmitting}>{entry ? 'Save' : 'Add'}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Applies to">
            {(f) => <Select {...f} disabled={Boolean(entry)} options={[{ value: 'theatre', label: theatre.name }, { value: 'all', label: 'All theatres' }]} {...register('scope')} />}
          </FormField>
          <FormField label="Date" required error={errors.date?.message}>
            {(f) => <DateField control={control} name="date" id={f.id} invalid={f.invalid} disabled={Boolean(entry)} />}
          </FormField>
        </div>
        <FormField label="Type" required error={errors.type?.message}>
          {(f) => <Select {...f} options={TYPE_OPTIONS} {...register('type')} />}
        </FormField>
        <FormField label="Note" hint="Optional, e.g. Diwali weekend" error={errors.note?.message}>
          {(f) => <Input {...f} {...register('note')} />}
        </FormField>
      </form>
    </Modal>
  )
}

/** High-demand and offer dates for a theatre (and all theatres). */
export function SpecialDatesTab({ theatre }: { theatre: TheatreRef }) {
  const toast = useToast()
  const [range, setRange] = useState<'upcoming' | 'all'>('upcoming')
  const list = useSpecialDates({ theatre: theatre.id, from: range === 'upcoming' ? todayISO() : undefined })
  const remove = useDeleteSpecialDate()
  const add = useDisclosure()
  const edit = useDisclosureWith<SpecialDate>()
  const confirmDelete = useDisclosureWith<SpecialDate>()

  const doDelete = () => {
    if (!confirmDelete.item) return
    remove.mutate(confirmDelete.item.id, {
      onSuccess: () => { toast.success('Special date removed'); confirmDelete.close() },
      onError: (err) => toast.error('Could not remove it', errorMessage(err)),
    })
  }

  return (
    <div>
      <SoftHeader
        icon={<Sparkles />}
        tone="amber"
        title="Special dates"
        description="Highlighted on the customer calendar. A theatre's own marker wins over an all-theatres one."
        actions={
          <>
            <div className="w-40">
              <Select className="!rounded-full !border !border-zinc-200/80 !bg-white !px-5 !text-[13px] !font-medium !shadow-none dark:!border-white/10 dark:!bg-[#12172a]" aria-label="Which dates" value={range} onChange={(e) => setRange(e.target.value as 'upcoming' | 'all')} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'all', label: 'All, incl. past' }]} />
            </div>
            <Can permission={PERMISSIONS.SLOTS_EDIT}><Button className="!h-11 !px-6 !text-sm" leftIcon={<Plus className="h-4 w-4" />} onClick={add.open}>Mark date</Button></Can>
          </>
        }
      />
      {list.error ? <ErrorState error={list.error} retry={() => list.refetch()} /> : list.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[1, 2].map((i) => <Skeleton key={i} className="h-24 !rounded-[28px]" />)}</div>
      ) : !list.data?.specialDates.length ? (
        <EmptyState icon={<Sparkles className="h-5 w-5" />} title="No special dates" description="Mark busy days or offer days to highlight them for customers." />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {list.data.specialDates.map((s) => {
            const offer = s.type === 'offer_date'
            return (
              <div key={s.id} className={cn(ROW_CARD, 'flex items-start gap-4')}>
                <DateTile iso={s.date} tone={offer ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300'} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 dark:text-white">{formatDate(s.date)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', offer ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200')}>{offer ? 'Offer date' : 'High demand'}</span>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">{s.theatre ? s.theatre.name : 'All theatres'}</span>
                  </div>
                  {s.note && <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200">{s.note}</p>}
                </div>
                <Menu
                  trigger={<IconButton label="Actions"><MoreHorizontal className="h-4 w-4" /></IconButton>}
                  items={[
                    { label: 'Edit', icon: <Pencil />, onSelect: () => edit.open(s) },
                    { label: 'Remove', icon: <Trash2 />, danger: true, onSelect: () => confirmDelete.open(s) },
                  ]}
                />
              </div>
            )
          })}
        </div>
      )}

      <SpecialDateModal open={add.isOpen} onOpenChange={add.setOpen} theatre={theatre} />
      <SpecialDateModal open={edit.isOpen} onOpenChange={(o) => !o && edit.close()} theatre={theatre} entry={edit.item ?? undefined} />
      <ConfirmDialog
        open={confirmDelete.isOpen}
        onOpenChange={(o) => !o && confirmDelete.close()}
        title="Remove this special date?"
        confirmLabel="Remove"
        tone="danger"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
    </div>
  )
}
