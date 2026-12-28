import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MoreHorizontal, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, FormField, IconButton, Input, Menu, Modal, Switch, useToast, type Column,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, ROW_CARDS, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { useCampaignNumbers, useDeleteCampaignNumber, useSaveCampaignNumber } from '../api'
import { NUMBER_FORM_FIELDS, formToNumberInput, numberFormSchema, numberToForm, type NumberFormValues } from '../schema'
import type { CampaignNumber } from '../types'

const num = { valueAsNumber: true } as const

/** "source = google · medium = cpc" */
const rule = (n: CampaignNumber) =>
  [n.source && `source = ${n.source}`, n.medium && `medium = ${n.medium}`, n.campaign && `campaign = ${n.campaign}`].filter(Boolean).join(' · ')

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
      title={number ? `Edit ${number.label}` : 'Add campaign number'}
      description="Visitors who arrive from the campaign below see this number on the website instead of the usual one."
      footer={<><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{number ? 'Save' : 'Add number'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={`space-y-5 ${SOFT_MODAL}`}>
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Label" required hint="For the team, e.g. Google Ads line" error={errors.label?.message}>{(f) => <Input {...f} {...register('label')} />}</FormField>
          <FormField label="Phone number" required hint="Shown and dialled as typed" error={errors.phone?.message}>{(f) => <Input {...f} placeholder="+91 98765 43210" {...register('phone')} />}</FormField>
        </div>
        <FormField label="WhatsApp number" hint="Optional. Digits with country code; leave empty to keep the usual WhatsApp number" error={errors.whatsappNumber?.message}>
          {(f) => <Input {...f} inputMode="numeric" placeholder="919876543210" {...register('whatsappNumber')} />}
        </FormField>
        <fieldset className="rounded-xl border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-700">Shown to visitors whose link has</legend>
          <p className="mb-3 text-xs text-slate-500">Fill in at least one. Every value you fill in must match the visitor's link (utm_source, utm_medium, utm_campaign). Empty means any.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Source" error={errors.source?.message}>{(f) => <Input {...f} placeholder="google" {...register('source')} />}</FormField>
            <FormField label="Medium" error={errors.medium?.message}>{(f) => <Input {...f} placeholder="cpc" {...register('medium')} />}</FormField>
            <FormField label="Campaign" error={errors.campaign?.message}>{(f) => <Input {...f} placeholder="birthday_dec" {...register('campaign')} />}</FormField>
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Order" hint="Lower is checked first" error={errors.sortOrder?.message}>{(f) => <Input {...f} type="number" min={0} {...register('sortOrder', num)} />}</FormField>
          <div className="flex items-end pb-2 sm:col-span-2">
            <Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="In use" />} />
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
  const canEdit = can(PERMISSIONS.CAMPAIGNS_EDIT)

  const columns: Column<CampaignNumber>[] = [
    { key: 'label', header: 'Number', cell: (n) => <div><p className="font-medium text-slate-900">{n.label}</p><p className="text-xs text-slate-500">{n.phone}{n.whatsappNumber ? ` · WhatsApp ${n.whatsappNumber}` : ''}</p></div> },
    { key: 'rule', header: 'Shown to visitors with', cell: (n) => <span className="font-mono text-xs text-slate-700">{rule(n) || '—'}</span> },
    { key: 'order', header: 'Order', align: 'right', hideOnMobile: true, cell: (n) => n.sortOrder },
    {
      key: 'active',
      header: 'In use',
      cell: (n) => canEdit
        ? <Switch checked={n.isActive} disabled={save.isPending} onChange={(isActive) => save.mutate({ id: n.id, isActive }, { onError: (err) => toast.error(errorMessage(err)) })} label={n.isActive ? 'On' : 'Off'} />
        : <Badge tone={n.isActive ? 'success' : 'neutral'}>{n.isActive ? 'On' : 'Off'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (n) => (
        <Can permission={[PERMISSIONS.CAMPAIGNS_EDIT, PERMISSIONS.CAMPAIGNS_DELETE]}>
          <Menu
            trigger={<IconButton label={`Actions for ${n.label}`}><MoreHorizontal className="h-4 w-4" /></IconButton>}
            items={[
              ...(canEdit ? [{ label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(n) }] : []),
              ...(can(PERMISSIONS.CAMPAIGNS_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setDeleting(n) }] : []),
            ]}
          />
        </Can>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">
          Give a campaign its own phone number. Visitors who arrive from that campaign see it everywhere on the website, so a call to that number came from that campaign.
          Calls themselves are counted by your phone provider; the website records the click.
        </p>
        <Can permission={PERMISSIONS.CAMPAIGNS_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>Add number</Button></Can>
      </div>
      <Card className="border-0 bg-transparent shadow-none">
        <div className={ROW_CARDS}>
        <DataTable
          columns={columns}
          rows={query.data}
          rowKey={(n) => n.id}
          loading={query.isLoading}
          error={query.error}
          onRetry={() => query.refetch()}
          empty={<EmptyState icon={<Phone className="h-5 w-5" />} title="No campaign numbers yet" description="Everyone sees the usual number from Settings → Contact." />}
        />
        </div>
      </Card>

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
