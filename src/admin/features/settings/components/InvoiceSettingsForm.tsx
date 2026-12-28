import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { Button, ConfirmDialog, FormField, FormSection, FullWidth, Input, Textarea, useToast } from '@/admin/components/ui'
import { applyServerErrors } from '@/admin/lib/forms'
import { InvoiceDocument } from '@/features/invoice/InvoiceDocument'
import type { Invoice } from '@/features/invoice/types'
import { useUpdateSettings } from '../api'
import { formatSettingValue, settingLabel } from '../labels'
import { INVOICE_SECTIONS, diffInvoice, invoiceFormSchema, invoiceToForm, type InvoiceFormValues } from '../schema'
import type { SettingChange, Settings } from '../types'

const lines = (text = '') => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

/** A made-up booking to preview the texts with; real invoices take every line from the booking. */
function sampleInvoice(v: InvoiceFormValues['invoice'], contact: Settings['contact']): Invoice {
  const addons: [string, number][] = [['Pineapple Cake (1 Kg)', 40000], ['Fog Entry', 49900], ['Photography (20 Pics)', 29900]]
  const food: [string, number, number][] = [['Veg Samosa', 2, 9000], ['Paneer Pizza', 1, 30900], ['Mojito', 4, 9000]]
  const items = 179900 + 140000 + 75000 + addons.reduce((s, [, p]) => s + p, 0) + food.reduce((s, [, n, p]) => s + n * p, 0)
  return {
    number: `${v.numberPrefix || 'BT'}/${new Date().getFullYear()}/0001`,
    issuedAt: new Date().toISOString(),
    revision: 0,
    updatedAt: null,
    bookingNumber: 'BTSAMPLE1',
    status: 'CONFIRMED',
    statusLabel: 'Confirmed',
    title: v.title,
    intro: lines(v.intro),
    notes: lines(v.notes),
    business: {
      name: v.brandName,
      tagline: v.tagline,
      highlights: v.highlights,
      address: contact.address,
      phone: contact.phones[0]?.number ?? '',
      email: contact.email,
      website: v.website || 'www.bobtalkies.com',
      gstin: v.gstin,
      signOff: v.signOff,
    },
    customer: { name: 'Advik', mobile: '9876543210', email: 'advik@example.com' },
    event: { occasion: 'Birthday Celebration', theatreName: 'Heavens', date: '2025-07-01', startTime: '18:00', endTime: '21:00', guests: 8, kids: 0 },
    sections: [
      {
        title: null,
        items: [
          { no: 1, description: 'Base Package (includes 4 guests)', quantity: 1, unitPaise: 179900, amountPaise: 179900 },
          { no: 2, description: 'Additional Guests', quantity: 4, unitPaise: 35000, amountPaise: 140000 },
          { no: 3, description: 'Decoration', quantity: 1, unitPaise: 75000, amountPaise: 75000 },
        ],
      },
      { title: 'Add-ons Selected', items: addons.map(([description, p], i) => ({ no: 4 + i, description, quantity: 1, unitPaise: p, amountPaise: p })) },
      { title: 'Food & Beverages', items: food.map(([description, quantity, p], i) => ({ no: 4 + addons.length + i, description, quantity, unitPaise: p, amountPaise: quantity * p })) },
    ],
    summary: [
      { kind: 'total', label: 'Total Amount', amountPaise: items },
      { kind: 'paid', label: 'Advance Paid', amountPaise: 100000 },
      { kind: 'balance', label: 'Balance Amount', hint: v.balanceNote, amountPaise: items - 100000 },
    ],
    celebration: { title: 'Decoration Details', items: [{ label: 'LED Letters', value: 'ADVIK' }, { label: 'Name Board', value: 'HBD ADVIK' }] },
    totals: { itemsPaise: items, totalPaise: items, paidPaise: 100000, refundedPaise: 0, balancePaise: items - 100000 },
  }
}

/**
 * Settings → Invoice: the fixed texts of the event confirmation & invoice. The customer, event,
 * items and amounts always come from the booking; address and phone from Settings → Contact.
 */
export function InvoiceSettingsForm({ settings, canEdit }: { settings: Settings; canEdit: boolean }) {
  const toast = useToast()
  const update = useUpdateSettings()
  const [pending, setPending] = useState<{ values: InvoiceFormValues; changes: SettingChange[] } | null>(null)
  const [formErrors, setFormErrors] = useState<string[]>([])

  // Visual only: the action bar slides in once the end of the tab is reached (or the form is edited).
  const endRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    const check = () => {
      const el = endRef.current
      if (el) setAtEnd(el.getBoundingClientRect().top <= window.innerHeight + 160)
    }
    check()
    document.addEventListener('scroll', check, true) // capture: also fires for nested scroll containers
    window.addEventListener('resize', check)
    const ro = new ResizeObserver(check)
    ro.observe(document.body)
    return () => {
      document.removeEventListener('scroll', check, true)
      window.removeEventListener('resize', check)
      ro.disconnect()
    }
  }, [])
  const { register, handleSubmit, reset, setError, watch, formState: { errors, isDirty } } =
    useForm<InvoiceFormValues>({ resolver: zodResolver(invoiceFormSchema), defaultValues: invoiceToForm(settings) })

  useEffect(() => { reset(invoiceToForm(settings)) }, [settings, reset])

  const values = watch('invoice')

  const review = handleSubmit((v) => {
    const { changes } = diffInvoice(settings, v)
    if (!changes.length) { toast.info('Nothing changed'); return }
    setPending({ values: v, changes })
  })

  const save = async () => {
    if (!pending) return
    setFormErrors([])
    try {
      const { changes } = await update.mutateAsync(diffInvoice(settings, pending.values).patch)
      toast.success(`${changes.length} setting(s) saved`)
      setPending(null)
    } catch (err) {
      setPending(null)
      setFormErrors(applyServerErrors(err, setError, INVOICE_SECTIONS))
    }
  }

  const e = errors.invoice

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_auto]">
      <form id="invoice-settings-form" onSubmit={review} noValidate className="space-y-6">
        {!canEdit && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            <Lock className="h-4 w-4 shrink-0" /> Your role can view these settings but not change them.
          </div>
        )}
        {formErrors.length > 0 && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formErrors.map((m) => <p key={m}>{m}</p>)}
          </div>
        )}

        <fieldset disabled={!canEdit} className="space-y-6">
          <FormSection
            title="Numbering"
            description="Each confirmed booking gets the next number of the year, e.g. BT/2026/0001. A new prefix applies to bookings confirmed from now on."
          >
            <FormField label="Number prefix" required hint="Letters, digits or -" error={e?.numberPrefix?.message}>
              {(f) => <Input {...f} maxLength={10} className="uppercase" {...register('invoice.numberPrefix')} />}
            </FormField>
            <FormField label="GSTIN" hint="Printed under the invoice number; leave empty to leave it out" error={e?.gstin?.message}>
              {(f) => <Input {...f} maxLength={15} className="uppercase" placeholder="36ABCDE1234F1Z5" {...register('invoice.gstin')} />}
            </FormField>
          </FormSection>

          <FormSection title="Header" description="The logo is the website logo. Address and phone in the footer come from Settings → Contact.">
            <FormField label="Brand name" required error={e?.brandName?.message}>
              {(f) => <Input {...f} maxLength={40} {...register('invoice.brandName')} />}
            </FormField>
            <FormField label="Tagline" error={e?.tagline?.message}>
              {(f) => <Input {...f} maxLength={60} {...register('invoice.tagline')} />}
            </FormField>
            <FullWidth>
              <FormField label="Highlights line" hint="Under the tagline" error={e?.highlights?.message}>
                {(f) => <Input {...f} maxLength={120} {...register('invoice.highlights')} />}
              </FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Title" required error={e?.title?.message}>
                {(f) => <Input {...f} maxLength={60} {...register('invoice.title')} />}
              </FormField>
            </FullWidth>
          </FormSection>

          <FormSection title="Texts" description="One paragraph or note per line.">
            <FullWidth>
              <FormField label="Greeting" hint='Under "Dear <customer name>,"' error={e?.intro?.message}>
                {(f) => <Textarea {...f} rows={3} maxLength={500} {...register('invoice.intro')} />}
              </FormField>
            </FullWidth>
            <FullWidth>
              <FormField label="Important notes" hint="Each line is one bullet point" error={e?.notes?.message}>
                {(f) => <Textarea {...f} rows={6} maxLength={1500} {...register('invoice.notes')} />}
              </FormField>
            </FullWidth>
            <FormField label="Balance note" hint="Next to the balance while something is due" error={e?.balanceNote?.message}>
              {(f) => <Input {...f} maxLength={60} {...register('invoice.balanceNote')} />}
            </FormField>
            <FormField label="Website" hint="Footer; empty = the website address the server is set up with" error={e?.website?.message}>
              {(f) => <Input {...f} maxLength={100} placeholder="www.bobtalkies.com" {...register('invoice.website')} />}
            </FormField>
            <FormField label="Sign-off" hint='Under "Thank You!"' error={e?.signOff?.message}>
              {(f) => <Input {...f} maxLength={60} {...register('invoice.signOff')} />}
            </FormField>
          </FormSection>
        </fieldset>


        <ConfirmDialog
          open={Boolean(pending)}
          onOpenChange={(o) => !o && setPending(null)}
          title="Save these changes?"
          description="Every invoice opened from now on uses the new texts, including those of earlier bookings."
          confirmLabel="Save settings"
          loading={update.isPending}
          onConfirm={save}
        >
          <ul className="divide-y divide-slate-100 text-sm">
            {pending?.changes.map((c) => (
              <li key={c.path} className="flex items-center justify-between gap-3 py-2">
                <span className="text-slate-600">{settingLabel(c.path)}</span>
                <span className="max-w-[60%] truncate text-right">
                  <span className="text-slate-400 line-through">{formatSettingValue(c.path, c.from)}</span>{' '}
                  <span className="font-medium text-slate-900">{formatSettingValue(c.path, c.to)}</span>
                </span>
              </li>
            ))}
          </ul>
        </ConfirmDialog>
      </form>

      <aside aria-label="Preview">
        <p className="mb-2 text-sm font-medium text-slate-700">Preview <span className="font-normal text-slate-500">(sample booking)</span></p>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3" style={{ width: 'min(100%, 500px)' }}>
          <div style={{ zoom: 0.58 }} className="pointer-events-none select-none">
            <InvoiceDocument invoice={sampleInvoice(values, settings.contact)} />
          </div>
        </div>
      </aside>
        {canEdit && (
          <div
          aria-hidden={!(isDirty || atEnd)}
          className={`2xl:col-span-2 sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 transition-all duration-300 ease-out ${isDirty || atEnd ? 'animate-slide-up py-3 opacity-100' : 'pointer-events-none invisible max-h-0 translate-y-4 overflow-hidden py-0 opacity-0'}`}
        >
            <Button variant="secondary" disabled={!isDirty} onClick={() => reset(invoiceToForm(settings))}>Discard changes</Button>
            <Button type="submit" form="invoice-settings-form" disabled={!isDirty}>Review & save</Button>
          </div>
        )}
        <div ref={endRef} aria-hidden="true" className="h-px 2xl:col-span-2" />
    </div>
  )
}
