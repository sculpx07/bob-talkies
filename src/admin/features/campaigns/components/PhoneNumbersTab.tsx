import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MoreHorizontal, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import {
  Button, ConfirmDialog, EmptyState, ErrorState, FormField, IconButton, Input, Menu, Modal, Skeleton, Switch, useToast,
} from '@/admin/components/ui'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { cn } from '@/admin/lib/utils/cn'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { useCampaignNumbers, useDeleteCampaignNumber, useSaveCampaignNumber } from '../api'
import { NUMBER_FORM_FIELDS, formToNumberInput, numberFormSchema, numberToForm, type NumberFormValues } from '../schema'
import type { CampaignNumber } from '../types'

const num = { valueAsNumber: true } as const


function NumberModal({ open, onOpenChange, number }: { open: boolean; onOpenChange: (o: boolean) => void; number?: CampaignNumber }) {
  const toast = useToast()
  const save = useSaveCampaignNumber()
  const [formError, setFormError] = useState('')
  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<NumberFormValues>({
    resolver: zodResolver(numberFormSchema),
    defaultValues: numberToForm(number),
  })
  useEffect(() => { if (open) { reset(numberToForm(number)); setFormError('') } }, [open, number, reset])

  const submit = handleSubmit(async (values) => {
    setFormError('')
    try {
      await save.mutateAsync({ id: number?.id, ...formToNumberInput(values) })
      toast.success(number ? 'Number updated' : 'Number added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, NUMBER_FORM_FIELDS).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Phone />}
      tone="emerald"
      fields="plain"
      title={number ? `Edit ${number.label}` : 'Add campaign number'}
      description="Visitors who arrive from the campaign below see this number on the website instead of the usual one."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={isSubmitting}>{number ? 'Save' : 'Add number'}</Button></>}
    >
      <form onSubmit={submit} noValidate className="space-y-8">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <section>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Number</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">What visitors see and dial.</p>
          <div className="mt-4 grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <FormField label="Label" required hint="For the team, e.g. Google Ads line" error={errors.label?.message}>{(f) => <Input {...f} {...register('label')} />}</FormField>
            <FormField label="Phone number" required hint="Shown and dialled as typed" error={errors.phone?.message}>{(f) => <Input {...f} placeholder="+91 98765 43210" {...register('phone')} />}</FormField>
            <div className="sm:col-span-2">
              <FormField label="WhatsApp number" hint="Optional. Digits with country code; leave empty to keep the usual WhatsApp number" error={errors.whatsappNumber?.message}>
                {(f) => <Input {...f} inputMode="numeric" placeholder="919876543210" {...register('whatsappNumber')} />}
              </FormField>
            </div>
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Who sees it</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Fill in at least one. Every value you fill in must match the visitor's link (utm_source, utm_medium, utm_campaign). Empty means any.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <FormField label="Source" error={errors.source?.message}>{(f) => <Input {...f} placeholder="google" {...register('source')} />}</FormField>
            <FormField label="Medium" error={errors.medium?.message}>{(f) => <Input {...f} placeholder="cpc" {...register('medium')} />}</FormField>
            <FormField label="Campaign" error={errors.campaign?.message}>{(f) => <Input {...f} placeholder="birthday_dec" {...register('campaign')} />}</FormField>
          </div>
        </section>

        <div className="grid items-start gap-5 sm:grid-cols-[10rem_1fr]">
          <FormField label="Order" hint="Lower is checked first" error={errors.sortOrder?.message}>{(f) => <Input {...f} type="number" min={0} {...register('sortOrder', num)} />}</FormField>
          <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-white/[0.04] sm:mt-[1.625rem]">
            <Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="In use" description="Off: visitors see the usual number." />} />
          </div>
        </div>
      </form>
    </Modal>
  )
}

/** Phone numbers shown to visitors of a campaign, so calls can be told apart by the number dialled. */
export function PhoneNumbersTab() {
  const toast = useToast()
  const { can } = useAuth()
  const query = useCampaignNumbers()
  const save = useSaveCampaignNumber()
  const remove = useDeleteCampaignNumber()
  const [editing, setEditing] = useState<CampaignNumber | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CampaignNumber | null>(null)
  const canEdit = can(PERMISSIONS.OFFERS_EDIT)

  const renderNumber = (n: CampaignNumber) => {
    const rules = [n.source && ['source', n.source], n.medium && ['medium', n.medium], n.campaign && ['campaign', n.campaign]].filter((r): r is string[] => Boolean(r))
    return (
      <div key={n.id} className={cn('flex h-full flex-col gap-5 rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(20,19,24,0.04),0_12px_32px_-20px_rgba(20,19,24,0.18)] dark:bg-[#12172a] dark:shadow-none sm:flex-row sm:items-stretch', !n.isActive && 'opacity-70')}>
        {/* the number, on a soft panel like the landing page preview */}
        <div className="flex shrink-0 flex-col rounded-[18px] bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-4 dark:from-emerald-500/10 dark:via-transparent dark:to-teal-500/10 sm:w-56">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"><Phone className="h-[18px] w-[18px]" /></span>
          <p className="mt-4 break-all font-display text-xl font-bold leading-tight tabular-nums text-slate-900 dark:text-white">{n.phone}</p>
          <p className="mt-auto pt-3 text-[13px] text-slate-500 dark:text-slate-400">{n.label}</p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-2 pr-3 sm:pl-1">
          <div>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13px] text-slate-500 dark:text-slate-400">Shown to visitors with</p>
              <div className="-mr-1 -mt-1 flex shrink-0 items-center gap-1">
                {canEdit
                  ? <Switch checked={n.isActive} disabled={save.isPending} onChange={(isActive) => save.mutate({ id: n.id, isActive }, { onError: (err) => toast.error(errorMessage(err)) })} />
                  : <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', n.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-slate-600')}>{n.isActive ? 'On' : 'Off'}</span>}
                <Can permission={[PERMISSIONS.OFFERS_EDIT, PERMISSIONS.OFFERS_DELETE]}>
                  <Menu
                    trigger={<IconButton label={`Actions for ${n.label}`}><MoreHorizontal className="h-4 w-4" /></IconButton>}
                    items={[
                      ...(canEdit ? [{ label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(n) }] : []),
                      ...(can(PERMISSIONS.OFFERS_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setDeleting(n) }] : []),
                    ]}
                  />
                </Can>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {rules.length ? rules.map(([k, v]) => (
                <span key={k} className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">
                  <span className="opacity-60">{k} = </span><span className="font-mono font-semibold">{v}</span>
                </span>
              )) : <span className="text-xs text-slate-400">Anyone</span>}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            {n.whatsappNumber ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">WhatsApp {n.whatsappNumber}</span> : <span>Usual WhatsApp</span>}
            <span>Order {n.sortOrder}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Give a campaign its own phone number. Visitors who arrive from that campaign see it everywhere on the website, so a call to that number came from that campaign.
          Calls themselves are counted by your phone provider; the website records the click.
        </p>
        <Can permission={PERMISSIONS.OFFERS_CREATE}><Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add number</Button></Can>
      </div>
      {query.error ? <ErrorState error={query.error} retry={() => query.refetch()} /> : query.isLoading ? (
        <div className="grid gap-5 xl:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 !rounded-[24px]" />)}</div>
      ) : !query.data?.length ? (
        <EmptyState icon={<Phone className="h-5 w-5" />} title="No campaign numbers yet" description="Everyone sees the usual number from Settings → Contact." />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">{query.data.map(renderNumber)}</div>
      )}

      <NumberModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} number={editing && editing !== 'new' ? editing : undefined} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.label ?? 'number'}?`}
        description="Visitors of that campaign will see the usual number again."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { toast.success('Number deleted'); setDeleting(null) },
          onError: (err) => toast.error(errorMessage(err)),
        })}
      />
    </>
  )
}
