import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { PackageAddonsField } from './PackageAddonsField'
import { packageDurationText } from '../utils'
import { zodResolver } from '@hookform/resolvers/zod'
import { Package } from 'lucide-react'
import { Button, ChipGroup, FormField, Input, Modal, MoneyInput, Select, SoftLabel, Switch, TagInput, Textarea, useToast } from '@/admin/components/ui'
import { useTheatreOptions } from '@/admin/features/theatres/api'
import { applyServerErrors } from '@/admin/lib/forms'
import { useCreatePackage, useUpdatePackage } from '../api'
import { TIER_OPTIONS } from '../constants'
import { PACKAGE_FORM_FIELDS, formToPackage, packageFieldMap, packageFormSchema, packageToForm, type PackageFormValues } from '../schema'
import type { CelebrationPackage } from '../types'

const num = { valueAsNumber: true } as const

/** Add or edit a website package. */
export function PackageFormModal({ open, onOpenChange, pkg }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** given = edit */
  pkg?: CelebrationPackage
}) {
  const toast = useToast()
  const create = useCreatePackage()
  const update = useUpdatePackage()
  const theatres = useTheatreOptions()
  const [formError, setFormError] = useState('')

  const { register, control, handleSubmit, reset, setError, watch, formState: { errors, isSubmitting } } = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues: packageToForm(pkg),
  })
  useEffect(() => { if (open) { reset(packageToForm(pkg)); setFormError('') } }, [open, pkg, reset])
  const allTheatres = watch('allTheatres')
  const [durationHours, includedGuests, overflowEnabled, overflowExtraPeople] = watch(['durationHours', 'includedGuests', 'overflowEnabled', 'overflowExtraPeople'])
  const upTo = Number(includedGuests) + Number(overflowExtraPeople)
  const durationText = Number.isNaN(durationHours) ? null : packageDurationText(durationHours, includedGuests || 0)

  const submit = handleSubmit(async (v) => {
    setFormError('')
    try {
      const input = formToPackage(v)
      if (pkg) await update.mutateAsync({ id: pkg.id, ...input })
      else await create.mutateAsync(input)
      toast.success(pkg ? 'Package updated' : 'Package added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, PACKAGE_FORM_FIELDS, packageFieldMap).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Package />}
      tone="fuchsia"
      title={pkg ? `Edit ${pkg.name}` : 'Add package'}
      description="Shown on the website's Packages page."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={isSubmitting}>{pkg ? 'Save' : 'Add package'}</Button></>}
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        {formError && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-200">{formError}</p>}
        <div>
        <SoftLabel>Package</SoftLabel>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Name" required error={errors.name?.message}>{(f) => <Input {...f} placeholder="Gold" {...register('name')} />}</FormField>
          <FormField label="Tier" required hint="Sets the colour on the website" error={errors.tier?.message}>
            {(f) => <Select {...f} options={TIER_OPTIONS.map(({ value, label }) => ({ value, label }))} {...register('tier')} />}
          </FormField>
          <FormField label="Badge" hint="Optional, e.g. Most Popular" error={errors.badge?.message}>{(f) => <Input {...f} maxLength={30} {...register('badge')} />}</FormField>
        </div>
        <div className="mt-4"><FormField label="Description" error={errors.description?.message}>{(f) => <Textarea {...f} rows={2} maxLength={500} {...register('description')} />}</FormField></div>
        </div>
        <div>
        <SoftLabel>What's included</SoftLabel>
        <div className="mb-4 grid items-start gap-4 sm:grid-cols-2">
          <FormField
            label="Duration (hours)"
            hint={durationText ? `Shown as “${durationText}”` : 'Optional. Shown with the guests included, e.g. “3 hours for 2 people”'}
            error={errors.durationHours?.message}
          >
            {(f) => <Input {...f} type="number" min={0.5} max={24} step={0.5} placeholder="e.g. 3" {...register('durationHours', num)} />}
          </FormField>
          <Controller control={control} name="decorationIncluded" render={({ field }) => (
            <div className="rounded-xl border border-zinc-200 px-4 py-3 dark:border-white/10">
              <Switch checked={field.value} onChange={field.onChange} label="Decoration included" description="Bookings of this package get decoration at no extra charge" />
            </div>
          )} />
        </div>
        <FormField label="Other items" hint="Only what is not covered above or in the add-ons, e.g. Name board. Type one and press Enter" error={errors.inclusions?.message}>
          {(f) => (
            <Controller control={control} name="inclusions" render={({ field }) => (
              <TagInput id={f.id} invalid={f.invalid} describedBy={f.describedBy} value={field.value} onChange={field.onChange} max={30} placeholder="e.g. Name board" />
            )} />
          )}
        </FormField>
        <div className="mt-4">
          <FormField
            label="Add-ons included"
            hint="From Cakes & add-ons: every booking of this package gets them at no extra charge, and the website lists them."
            error={typeof errors.addons?.message === 'string' ? errors.addons.message : undefined}
          >
            {() => (
              <Controller control={control} name="addons" render={({ field }) => (
                <PackageAddonsField
                  value={field.value}
                  onChange={field.onChange}
                  errors={Object.fromEntries((Array.isArray(errors.addons) ? errors.addons : []).map((e, i) => [i, e?.variant?.message]))}
                />
              )} />
            )}
          </FormField>
        </div>
        </div>
        <div>
        <SoftLabel>Pricing</SoftLabel>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Weekday price" required error={errors.price?.message}>{(f) => <MoneyInput {...f} {...register('price', num)} />}</FormField>
          <FormField label="Weekend price" required hint="Saturday and Sunday" error={errors.weekendPrice?.message}>{(f) => <MoneyInput {...f} {...register('weekendPrice', num)} />}</FormField>
          <FormField label="Guests included" required error={errors.includedGuests?.message}>{(f) => <Input {...f} type="number" min={1} {...register('includedGuests', { ...num, deps: ['overflowExtraPeople'] })} />}</FormField>
        </div>
        <div className="mt-4 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-white/10">
          <Controller control={control} name="overflowEnabled" render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              label="More people than the guests included"
              description="Let a group book more people than included, paying a set price for each extra person (website and admin). Kids under 5: every 5 count as one."
            />
          )} />
          {overflowEnabled && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Extra people allowed" required hint={Number.isFinite(upTo) && overflowExtraPeople > 0 ? `On top of the guests included: up to ${upTo} people in all` : 'How many people can be added on top of the guests included'} error={errors.overflowExtraPeople?.message}>
                {(f) => <Input {...f} type="number" min={1} placeholder="2" {...register('overflowExtraPeople', num)} />}
              </FormField>
              <FormField label="Price per extra person" required hint="Charged for each person above the guests included" error={errors.overflowPrice?.message}>
                {(f) => <MoneyInput {...f} placeholder="300" {...register('overflowPrice', num)} />}
              </FormField>
            </div>
          )}
        </div>
        </div>
        <div className="space-y-3 rounded-[24px] bg-zinc-50 p-5 dark:bg-white/[0.04]">
          <SoftLabel className="!mb-0">Where it is offered</SoftLabel>
          <Controller control={control} name="allTheatres" render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} label="Available in every theatre" />
          )} />
          {!allTheatres && (
            <FormField label="Theatres" required error={errors.theatres?.message}>
              {(f) => (
                <Controller control={control} name="theatres" render={({ field }) => (
                  <ChipGroup label="Theatres" invalid={f.invalid} value={field.value} onChange={field.onChange}
                    options={(theatres.data ?? []).map((t) => ({ value: t.id, label: t.name }))} />
                )} />
              )}
            </FormField>
          )}
        </div>
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <FormField label="Display order" hint="Lower shows first" error={errors.sortOrder?.message}>{(f) => <Input {...f} type="number" min={0} {...register('sortOrder', num)} />}</FormField>
          <div className="grid gap-3 pb-1 sm:col-span-2 sm:grid-cols-2">
            <Controller control={control} name="isAvailable" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} label="Active" description="Off: cannot be booked anywhere" />
            )} />
            <Controller control={control} name="showOnWebsite" render={({ field }) => (
              <Switch checked={field.value} onChange={field.onChange} label="Show on website" description="Off: admin bookings only" />
            )} />
          </div>
        </div>
      </form>
    </Modal>
  )
}
