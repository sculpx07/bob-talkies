import { useEffect, useState } from 'react'
import { Check, Clapperboard, Clock, Globe } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, DateField, FormField, Input, Modal, Select, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatTime, todayISO } from '@/admin/lib/utils/date'
import { cn } from '@/admin/lib/utils/cn'
import { useCreateBlock, useSlots } from '../api'
import type { TheatreRef } from '../types'

const SCOPES = [
  { value: 'all', label: 'All theatres', hint: 'e.g. a holiday' },
  { value: 'theatre', label: 'This theatre', hint: 'the whole day' },
  { value: 'slot', label: 'One slot', hint: 'of this theatre' },
] as const

const schema = z
  .object({
    scope: z.enum(['all', 'theatre', 'slot']),
    slot: z.string(),
    startDate: z.string().min(1, 'Pick a start date'),
    endDate: z.string().min(1, 'Pick an end date'),
    reason: z.string().trim().min(3, 'Give a short reason').max(300),
  })
  .superRefine((v, ctx) => {
    if (v.scope === 'slot' && !v.slot) ctx.addIssue({ code: 'custom', path: ['slot'], message: 'Pick the slot to block' })
    if (v.startDate && v.endDate && v.endDate < v.startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Cannot be before the start date' })
  })

type FormValues = z.infer<typeof schema>
const FIELDS = ['slot', 'startDate', 'endDate', 'reason'] as const

/** Close all theatres, one theatre, or one slot for a date range. */
export function BlockFormModal({ open, onOpenChange, theatre }: { open: boolean; onOpenChange: (o: boolean) => void; theatre: TheatreRef }) {
  const toast = useToast()
  const create = useCreateBlock()
  const slots = useSlots(theatre.id)
  const [formError, setFormError] = useState('')
  const today = todayISO()

  const { register, control, handleSubmit, reset, setError, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { scope: 'theatre', slot: '', startDate: today, endDate: today, reason: '' },
  })

  useEffect(() => {
    if (open) { reset({ scope: 'theatre', slot: '', startDate: today, endDate: today, reason: '' }); setFormError('') }
  }, [open, reset, today])

  const scope = watch('scope')
  const startDate = watch('startDate')

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      await create.mutateAsync({
        theatre: v.scope === 'all' ? null : theatre.id,
        slot: v.scope === 'slot' ? v.slot : null,
        startDate: v.startDate,
        endDate: v.endDate,
        reason: v.reason,
      })
      toast.success('Dates blocked')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Block dates"
      description="Blocked slots cannot be booked. Existing bookings are not affected."
      fields="plain"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
          <Button onClick={submit} loading={isSubmitting}>Block</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-slate-600 dark:text-slate-300">Applies to</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {SCOPES.map((s) => {
              const on = scope === s.value
              const Icon = s.value === 'all' ? Globe : s.value === 'theatre' ? Clapperboard : Clock
              return (
                <label
                  key={s.value}
                  className={cn(
                    'group relative flex cursor-pointer flex-col gap-3 rounded-2xl p-4 text-sm transition-colors',
                    on ? 'bg-violet-50 dark:bg-violet-500/15' : 'bg-zinc-50 hover:bg-zinc-100/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]',
                  )}
                >
                  <input type="radio" value={s.value} className="peer sr-only" {...register('scope')} />
                  <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl transition-colors', on ? 'bg-violet-600 text-white' : 'bg-white text-slate-500 dark:bg-white/10 dark:text-slate-300')}><Icon className="h-4 w-4" /></span>
                  <span>
                    <span className={cn('block font-semibold', on ? 'text-violet-800 dark:text-violet-200' : 'text-slate-800 dark:text-slate-100')}>{s.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{s.value === 'all' ? s.hint : `${theatre.name}, ${s.hint}`}</span>
                  </span>
                  <span aria-hidden="true" className={cn('absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full transition-all', on ? 'bg-violet-600 text-white' : 'scale-75 opacity-0')}><Check className="h-3 w-3" strokeWidth={3} /></span>
                </label>
              )
            })}
          </div>
        </fieldset>

        {scope === 'slot' && (
          <FormField label="Slot" required error={errors.slot?.message}>
            {(f) => (
              <Select
                {...f}
                placeholder="Pick a slot"
                options={(slots.data ?? []).map((s) => ({ value: s.id, label: `${formatTime(s.startTime)} – ${formatTime(s.endTime)}${s.label ? ` (${s.label})` : ''}` }))}
                {...register('slot')}
              />
            )}
          </FormField>
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormField label="From" required error={errors.startDate?.message}>
            {(f) => <DateField control={control} name="startDate" id={f.id} invalid={f.invalid} onValueChange={(v) => { if (watch('endDate') < v) setValue('endDate', v) }} />}
          </FormField>
          <FormField label="To" required error={errors.endDate?.message} hint="Same day for a single date">
            {(f) => <DateField control={control} name="endDate" id={f.id} invalid={f.invalid} min={startDate} />}
          </FormField>
        </div>

        <FormField label="Reason" required error={errors.reason?.message}>
          {(f) => <Textarea {...f} rows={2} placeholder="e.g. Projector maintenance" {...register('reason')} />}
        </FormField>
      </form>
    </Modal>
  )
}
