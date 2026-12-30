import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addMonths, differenceInCalendarDays, endOfMonth, format, parseISO, startOfMonth } from 'date-fns'
import { z } from 'zod'
import { CalendarRange, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  Button, Card, ConfirmDialog, DataTable, EmptyState, FormField, IconButton, Input, Menu, Modal, MoneyInput, Select, useToast, type Column,
} from '@/admin/components/ui'
import { PILL_BUTTON, PILL_SECONDARY, ROW_CARDS, SOFT_MODAL } from '@/admin/components/ui/pillStyles'
import { Can } from '@/admin/auth/guards'
import { useAuth } from '@/admin/auth/AuthProvider'
import { PERMISSIONS } from '@/admin/types/permissions'
import { errorMessage } from '@/admin/lib/api/errors'
import { applyServerErrors } from '@/admin/lib/forms'
import { formatDate, todayISO } from '@/admin/lib/utils/date'
import { formatPaise } from '@/admin/lib/utils/money'
import { useOfferOptions } from '@/admin/features/offers/api'
import { onlineOffline } from '@/admin/features/bookings/constants'
import { useCampaignPlans, useDeleteCampaignPlan, useLandingPages, useSaveCampaignPlan } from '../api'
import type { CampaignPlan } from '../types'

const iso = (date: Date) => format(date, 'yyyy-MM-dd')

const schema = z
  .object({
    name: z.string().trim().min(2, 'Name is required').max(80),
    objective: z.string().trim().max(300),
    startDate: z.string().min(1, 'Pick a start date'),
    endDate: z.string().min(1, 'Pick an end date'),
    budget: z.string().refine((v) => !v || Number(v) >= 0, 'Enter an amount'),
    audience: z.string().trim().max(300),
    offerCode: z.string(),
    landingPage: z.string(),
    utmCampaign: z.string().trim().max(150),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, { path: ['endDate'], message: 'Must be on or after the start date' })

type FormValues = z.infer<typeof schema>
const FIELDS = ['name', 'objective', 'startDate', 'endDate', 'budget', 'audience', 'offerCode', 'landingPage', 'utmCampaign']

/** `day`: the date a new campaign starts on (the one clicked in the calendar). */
const toForm = (p?: CampaignPlan, day = todayISO()): FormValues => ({
  name: p?.name ?? '', objective: p?.objective ?? '', startDate: p?.startDate ?? day, endDate: p?.endDate ?? day,
  budget: p?.budgetPaise ? String(p.budgetPaise / 100) : '', audience: p?.audience ?? '', offerCode: p?.offerCode ?? '',
  landingPage: p?.landingPage?.id ?? '', utmCampaign: p?.utmCampaign ?? '',
})

function PlanModal({ open, onOpenChange, plan, day }: { open: boolean; onOpenChange: (o: boolean) => void; plan?: CampaignPlan; day?: string }) {
  const toast = useToast()
  const save = useSaveCampaignPlan()
  const offers = useOfferOptions()
  const pages = useLandingPages({ page: 1, limit: 100, sort: 'name' })
  const [formError, setFormError] = useState('')
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toForm(plan, day),
  })
  // the lists arrive after the form opens: reset again so their saved choice shows
  useEffect(() => { if (open) { reset(toForm(plan, day)); setFormError('') } }, [open, plan, day, reset, offers.data, pages.data])

  const submit = handleSubmit(async ({ budget, landingPage, utmCampaign, ...values }) => {
    setFormError('')
    try {
      await save.mutateAsync({
        id: plan?.id, ...values,
        budgetPaise: Math.round(Number(budget || 0) * 100),
        landingPage: landingPage || null,
        utmCampaign: utmCampaign.toLowerCase().replace(/\s+/g, '_'),
      })
      toast.success(plan ? 'Campaign updated' : 'Campaign added')
      onOpenChange(false)
    } catch (err) {
      setFormError(applyServerErrors(err, setError, FIELDS, { budgetPaise: 'budget' }).join(' '))
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={plan ? `Edit ${plan.name}` : 'Add campaign'}
      footer={<><Button variant="secondary" className={PILL_SECONDARY} onClick={() => onOpenChange(false)}>Cancel</Button><Button className={PILL_BUTTON} onClick={submit} loading={isSubmitting}>{plan ? 'Save' : 'Add campaign'}</Button></>}
    >
      <form onSubmit={submit} noValidate className={`space-y-5 ${SOFT_MODAL}`}>
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <FormField label="Campaign name" required error={errors.name?.message}>{(f) => <Input {...f} placeholder="New Year birthday offer" {...register('name')} />}</FormField>
        <FormField label="Objective" error={errors.objective?.message}>{(f) => <Input {...f} placeholder="30 birthday bookings in January" {...register('objective')} />}</FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Starts" required error={errors.startDate?.message}>{(f) => <Input {...f} type="date" {...register('startDate')} />}</FormField>
          <FormField label="Ends" required error={errors.endDate?.message}>{(f) => <Input {...f} type="date" {...register('endDate')} />}</FormField>
          <FormField label="Budget" error={errors.budget?.message}>{(f) => <MoneyInput {...f} {...register('budget')} />}</FormField>
        </div>
        <FormField label="Target audience" error={errors.audience?.message}>{(f) => <Input {...f} placeholder="Couples and families in the city" {...register('audience')} />}</FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Offer code" error={errors.offerCode?.message}>
            {(f) => <Select {...f} {...register('offerCode')} placeholder="No offer" options={(offers.data ?? []).map((o) => ({ value: o.code, label: `${o.code} · ${o.title}` }))} />}
          </FormField>
          <FormField label="Landing page" error={errors.landingPage?.message}>
            {(f) => <Select {...f} {...register('landingPage')} placeholder="No landing page" options={(pages.data?.pages ?? []).map((p) => ({ value: p.id, label: p.name }))} />}
          </FormField>
        </div>
        <FormField label="utm_campaign used in the links" hint="Spend, enquiries and bookings are matched on this. Empty uses the campaign name." error={errors.utmCampaign?.message}>
          {(f) => <Input {...f} placeholder="new_year_birthday" {...register('utmCampaign')} />}
        </FormField>
      </form>
    </Modal>
  )
}

/** One bar per campaign across the days of the month. A day starts a new campaign on it. */
function MonthStrip({ month, plans, onOpen, onPickDay }: { month: Date; plans: CampaignPlan[]; onOpen?: (plan: CampaignPlan) => void; onPickDay?: (day: string) => void }) {
  const first = startOfMonth(month)
  const days = endOfMonth(month).getDate()
  const today = todayISO()
  const columns = { gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }
  return (
    <Card className="mb-4 overflow-x-auto p-4">
      <div className="min-w-[640px]">
        <div className="grid text-center text-[11px] text-slate-400" style={columns}>
          {Array.from({ length: days }, (_, i) => {
            const day = iso(new Date(first.getFullYear(), first.getMonth(), i + 1))
            return (
              <button
                key={day}
                type="button"
                disabled={!onPickDay}
                onClick={() => onPickDay?.(day)}
                aria-label={`Add a campaign starting ${formatDate(day)}`}
                className={day === today ? 'rounded-full bg-violet-600 py-0.5 font-semibold text-white' : 'rounded-full py-0.5 enabled:hover:bg-violet-100 enabled:hover:text-violet-700'}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        <div className="mt-2 space-y-1.5">
          {plans.map((p) => {
            const from = Math.max(0, differenceInCalendarDays(parseISO(p.startDate), first))
            const to = Math.min(days - 1, differenceInCalendarDays(parseISO(p.endDate), first))
            return (
              <div key={p.id} className="grid" style={columns}>
                <button
                  type="button"
                  disabled={!onOpen}
                  onClick={() => onOpen?.(p)}
                  title={`${p.name}: ${formatDate(p.startDate)} to ${formatDate(p.endDate)}`}
                  style={{ gridColumn: `${from + 1} / ${to + 2}` }}
                  className="truncate rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-2 py-1.5 text-left text-xs font-semibold text-white"
                >
                  {p.name}
                </button>
              </div>
            )
          })}
          {!plans.length && <p className="py-3 text-center text-sm text-slate-500">No campaigns this month</p>}
        </div>
      </div>
    </Card>
  )
}

/** The campaign calendar: what is planned each month, and what each campaign brought in. */
export function CalendarTab() {
  const toast = useToast()
  const { can } = useAuth()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const query = useCampaignPlans(iso(month), iso(endOfMonth(month)))
  const remove = useDeleteCampaignPlan()
  const [editing, setEditing] = useState<CampaignPlan | 'new' | null>(null)
  const [newDay, setNewDay] = useState<string>()
  const [deleting, setDeleting] = useState<CampaignPlan | null>(null)
  const addOn = (day?: string) => { setNewDay(day); setEditing('new') }
  const canEdit = can(PERMISSIONS.CAMPAIGNS_EDIT)

  const columns: Column<CampaignPlan>[] = [
    {
      key: 'name',
      header: 'Campaign',
      cell: (p) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{p.name}</p>
          <p className="text-xs text-slate-500">{formatDate(p.startDate)} to {formatDate(p.endDate)}</p>
          {p.objective && <p className="text-xs text-slate-500">{p.objective}</p>}
        </div>
      ),
    },
    {
      key: 'setup',
      header: 'Offer and page',
      hideOnMobile: true,
      cell: (p) => (
        <div className="text-xs text-slate-600">
          <p>{p.offerCode || 'No offer'}</p>
          <p>{p.landingPage?.name ?? 'No landing page'}</p>
          {p.audience && <p className="text-slate-500">{p.audience}</p>}
        </div>
      ),
    },
    { key: 'budget', header: 'Budget', align: 'right', cell: (p) => (p.budgetPaise ? formatPaise(p.budgetPaise) : '—') },
    {
      key: 'spent',
      header: 'Spent',
      align: 'right',
      cell: (p) => <span className={p.budgetPaise && p.results.spendPaise > p.budgetPaise ? 'font-semibold text-red-600' : undefined}>{formatPaise(p.results.spendPaise)}</span>,
    },
    { key: 'leads', header: 'Enquiries', align: 'right', hideOnMobile: true, cell: (p) => p.results.leads },
    { key: 'bookings', header: 'Bookings', align: 'right', cell: (p) => <span>{p.results.bookings}{p.results.bookings > 0 && <span className="block whitespace-nowrap text-xs font-normal text-slate-500">{onlineOffline(p.results.onlineBookings, p.results.bookings)}</span>}</span> },
    { key: 'revenue', header: 'Revenue', align: 'right', cell: (p) => formatPaise(p.results.revenuePaise) },
    { key: 'roas', header: 'Return', align: 'right', hideOnMobile: true, cell: (p) => (p.results.roas === null ? '—' : `${p.results.roas}×`) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
        <Can permission={[PERMISSIONS.CAMPAIGNS_EDIT, PERMISSIONS.CAMPAIGNS_DELETE]}>
          <Menu
            trigger={<IconButton label={`Actions for ${p.name}`}><MoreHorizontal className="h-4 w-4" /></IconButton>}
            items={[
              ...(canEdit ? [{ label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(p) }] : []),
              ...(can(PERMISSIONS.CAMPAIGNS_DELETE) ? [{ label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setDeleting(p) }] : []),
            ]}
          />
        </Can>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <IconButton label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft className="h-4 w-4" /></IconButton>
        <IconButton label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight className="h-4 w-4" /></IconButton>
        <h2 className="text-lg font-semibold text-slate-900">{format(month, 'MMMM yyyy')}</h2>
        <Button variant="secondary" size="sm" className={PILL_SECONDARY} onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button>
        <div className="ml-auto">
          <Can permission={PERMISSIONS.CAMPAIGNS_CREATE}><Button className={PILL_BUTTON} leftIcon={<Plus className="h-4 w-4" />} onClick={() => addOn()}>Add campaign</Button></Can>
        </div>
      </div>

      <MonthStrip month={month} plans={query.data ?? []} onOpen={canEdit ? setEditing : undefined} onPickDay={can(PERMISSIONS.CAMPAIGNS_CREATE) ? addOn : undefined} />

      <Card className="border-0 bg-transparent shadow-none">
        <div className={ROW_CARDS}>
          <DataTable
            columns={columns}
            rows={query.data}
            rowKey={(p) => p.id}
            loading={query.isLoading}
            error={query.error}
            onRetry={() => query.refetch()}
            empty={<EmptyState icon={<CalendarRange className="h-5 w-5" />} title="Nothing planned this month" description="Add a campaign with its dates and budget to compare spend with the bookings it brings." />}
          />
        </div>
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        Spent comes from the ad spend uploaded in Reports → Marketing. Enquiries and bookings are those from the campaign's links between its dates.
      </p>

      <PlanModal open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} plan={editing && editing !== 'new' ? editing : undefined} day={newDay} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'campaign'}?`}
        description="It is removed from the calendar. Spend, enquiries and bookings are not touched."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { toast.success('Campaign deleted'); setDeleting(null) },
          onError: (err) => toast.error(errorMessage(err)),
        })}
      />
    </>
  )
}
